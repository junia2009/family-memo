import { useEffect, useState } from 'react'
import { enablePush, loadPushKey } from '../push'

const DISMISSED_KEY = 'memo_push_dismissed'

export default function PushBanner({ userName }) {
  const [publicKey, setPublicKey] = useState(null) // null の間は表示しない
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let stale = false
    const prepare = async () => {
      const key = await loadPushKey()
      if (!key || stale || Notification.permission === 'denied') return
      if (Notification.permission === 'granted') {
        // 許可済みなら自動で登録し直す（登録先は変わることがある）
        const done = await enablePush(key, userName).catch(() => false)
        if (done || stale) return
      }
      if (!localStorage.getItem(DISMISSED_KEY)) setPublicKey(key)
    }
    prepare()
    return () => {
      stale = true
    }
  }, [userName])

  if (!publicKey) return null

  const handleEnable = async () => {
    setBusy(true)
    setError('')
    try {
      if (await enablePush(publicKey, userName)) setPublicKey(null)
      else setError('端末の設定で、通知を許可してください')
    } catch {
      setError('設定できませんでした。もう一度お試しください')
    }
    setBusy(false)
  }

  return (
    <div className="push-banner">
      <p>
        🔔 アプリを閉じていても、相手の追加をお知らせします
        {error && <span role="alert">{error}</span>}
      </p>
      <button type="button" className="push-enable" onClick={handleEnable} disabled={busy}>
        {busy ? '設定中' : 'オンにする'}
      </button>
      <button
        type="button"
        className="push-dismiss"
        aria-label="通知の案内を閉じる"
        onClick={() => {
          localStorage.setItem(DISMISSED_KEY, '1')
          setPublicKey(null)
        }}
      >
        ✕
      </button>
    </div>
  )
}
