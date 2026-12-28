import { useState, useRef } from 'react'
import { getMemoImages } from '../imageUtils'
import { cleanItems, getItems, newItem } from '../checklist'
import './MemoForm.css'

const COLOR_OPTIONS = [
  { value: null,      label: 'なし',     bg: '#e9ecef' },
  { value: '#ffb3c6', label: 'ピンク',   bg: '#ffb3c6' },
  { value: '#ff6b6b', label: 'レッド',   bg: '#ff6b6b' },
  { value: '#ffa94d', label: 'オレンジ', bg: '#ffa94d' },
  { value: '#69db7c', label: 'グリーン', bg: '#69db7c' },
  { value: '#74c0fc', label: 'ブルー',   bg: '#74c0fc' },
]

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const MAX_DIMENSION = 1280 // 最大幅・高さ (px)
const JPEG_QUALITY = 0.75 // 圧縮品質

const compressImage = (file) =>
  new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let { width, height } = img
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width > height) {
          height = Math.round((height * MAX_DIMENSION) / width)
          width = MAX_DIMENSION
        } else {
          width = Math.round((width * MAX_DIMENSION) / height)
          height = MAX_DIMENSION
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      canvas.getContext('2d').drawImage(img, 0, 0, width, height)
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', JPEG_QUALITY)
    }
    img.src = url
  })

export default function MemoForm({ memo, shared, onSave, onCancel }) {
  const [title, setTitle] = useState(memo?.title || shared?.title || '')
  const [content, setContent] = useState(memo?.content || '')
  const [items, setItems] = useState(() =>
    shared ? shared.items.map((text) => newItem(text)) : getItems(memo)
  )
  const [focusId, setFocusId] = useState(null) // 追加した直後の項目にカーソルを移す
  const [pinned, setPinned] = useState(memo?.pinned || false)
  const [color, setColor] = useState(memo?.color || null)
  // 既存の（保存済み）画像URL一覧。ここから削除すると保存時にStorageからも消える
  const [existingUrls, setExistingUrls] = useState(() => getMemoImages(memo))
  // 新規追加した画像（圧縮済みBlob + プレビューURL）
  const [newImages, setNewImages] = useState([])
  const [imageError, setImageError] = useState('')
  const [compressing, setCompressing] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef(null)

  const handleImageChange = async (e) => {
    const files = Array.from(e.target.files || [])
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (files.length === 0) return
    setImageError('')
    setCompressing(true)
    try {
      const added = []
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          setImageError('画像ファイルを選択してください')
          continue
        }
        if (file.size > MAX_FILE_SIZE) {
          setImageError('5MB以下の画像を選択してください')
          continue
        }
        const compressed = await compressImage(file)
        added.push({ file: compressed, preview: URL.createObjectURL(compressed) })
      }
      if (added.length > 0) setNewImages((prev) => [...prev, ...added])
    } finally {
      setCompressing(false)
    }
  }

  const handleRemoveExisting = (url) => {
    setExistingUrls((prev) => prev.filter((u) => u !== url))
  }

  const handleRemoveNew = (index) => {
    setNewImages((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  // index の位置に空の項目を追加
  const addItem = (index) => {
    const item = newItem()
    setItems((prev) => [...prev.slice(0, index), item, ...prev.slice(index)])
    setFocusId(item.id)
  }

  const handleItemKeyDown = (e, index) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault() // フォームの送信を防ぎ、次の項目へ
    if (items[index].text.trim()) addItem(index + 1)
  }

  const isEmpty = !title.trim() && !content.trim() && cleanItems(items).length === 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isEmpty) return
    setSaving(true)
    try {
      await onSave({
        title: title.trim(),
        content: content.trim(),
        items: cleanItems(items),
        pinned,
        color,
        existingUrls,
        newFiles: newImages.map((n) => n.file),
      })
    } finally {
      setSaving(false)
    }
  }

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onCancel()
  }

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div
        className="modal-card"
      >
        <div className="modal-handle" />
        <div className="modal-inner">
          <div className="modal-header">
            <span className="modal-header-icon">{memo ? '✏️' : shared ? '🛒' : '📝'}</span>
            <h2>{memo ? 'メモを編集' : shared ? '買い物リストを追加' : '新しいメモ'}</h2>
          </div>
          {shared && <p className="shared-note">届いた内容を確認して、保存してください。</p>}
          <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="タイトル（任意）"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="form-input"
          />
          <textarea
            placeholder="内容を入力..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="form-textarea"
            rows={6}
            autoFocus={!memo && !shared}
          />

          <div className="checklist-editor">
            {items.map((item, i) => (
              <div className="checklist-edit-row" key={item.id}>
                <input
                  type="text"
                  value={item.text}
                  placeholder="項目を入力"
                  aria-label={`項目 ${i + 1}`}
                  autoFocus={item.id === focusId}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((p) => (p.id === item.id ? { ...p, text: e.target.value } : p))
                    )
                  }
                  onKeyDown={(e) => handleItemKeyDown(e, i)}
                />
                <button
                  type="button"
                  aria-label={`${item.text || '空の項目'}を削除`}
                  onClick={() => setItems((prev) => prev.filter((p) => p.id !== item.id))}
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" className="checklist-add" onClick={() => addItem(items.length)}>
              ☑️ チェック項目を追加
            </button>
          </div>
          <label className="pin-label">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
            />
            📌 ピン留めする
          </label>
          <div className="color-picker">
            <span className="color-picker-label">🎨 カラー</span>
            <div className="color-swatches">
              {COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value ?? 'none'}
                  type="button"
                  className={`color-swatch${color === opt.value ? ' selected' : ''}`}
                  style={{ background: opt.bg }}
                  onClick={() => setColor(opt.value)}
                  title={opt.label}
                />
              ))}
            </div>
          </div>

          {/* 画像添付（複数可） */}
          <div className="image-picker">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              id="image-upload"
              className="image-input-hidden"
              onChange={handleImageChange}
            />
            {(existingUrls.length > 0 || newImages.length > 0) && (
              <div className="image-preview-grid">
                {existingUrls.map((url) => (
                  <div className="image-preview-wrap" key={url}>
                    <img src={url} alt="プレビュー" className="image-preview" />
                    <button type="button" className="image-remove-btn" onClick={() => handleRemoveExisting(url)} title="画像を削除">
                      ✕
                    </button>
                  </div>
                ))}
                {newImages.map((img, i) => (
                  <div className="image-preview-wrap" key={img.preview}>
                    <img src={img.preview} alt="プレビュー" className="image-preview" />
                    <button type="button" className="image-remove-btn" onClick={() => handleRemoveNew(i)} title="画像を削除">
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label htmlFor="image-upload" className={`image-upload-btn${compressing ? ' compressing' : ''}`}>
              {compressing ? (
                <><span className="spinner-dark" /> 圧縮中...</>
              ) : (
                <><span>📷</span><span>写真を追加</span></>
              )}
            </label>
            {imageError && <p className="image-error">{imageError}</p>}
          </div>
          <div className="form-actions">
            <button type="button" onClick={onCancel} className="btn-cancel">
              キャンセル
            </button>
            <button
              type="submit"
              className="btn-save"
              disabled={saving || compressing || isEmpty}
            >
              {saving ? '💾 保存中...' : compressing ? '🗜️ 圧縮中...' : '💕 保存'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  )
}
