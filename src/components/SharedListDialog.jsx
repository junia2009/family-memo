import { useState } from 'react'
import './MemoForm.css'
import './MemoDetail.css'

// 他のアプリからリンクで届いた買い物リストの確認画面
export default function SharedListDialog({ list, target, loading, onSave, onCancel }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  const save = async (memo) => {
    setSaving(true)
    setError(false)
    try {
      await onSave(memo)
    } catch {
      setError(true)
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-handle" />
        <div className="modal-inner">
          <div className="modal-header">
            <span className="modal-header-icon">🛒</span>
            <h2>買い物リストに追加</h2>
          </div>
          {list.title && <h3 className="detail-title">{list.title}</h3>}
          <ul className="shared-items">
            {list.items.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
          {error && <p className="image-error">保存できませんでした。もう一度お試しください。</p>}
          {target && (
            <button
              type="button"
              className="checklist-add shared-new"
              disabled={saving}
              onClick={() => save(null)}
            >
              新しいリストを作って保存
            </button>
          )}
          <div className="form-actions">
            <button type="button" className="btn-cancel" onClick={onCancel} disabled={saving}>
              キャンセル
            </button>
            <button
              type="button"
              className="btn-save"
              disabled={saving || loading}
              onClick={() => save(target)}
            >
              {saving ? '💾 保存中...' : target ? '今のリストに追加' : '保存'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
