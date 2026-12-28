// アプリを閉じていても届く通知（Web Push）。送信は supabase/functions/push が行う。
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { DEVICE_ID } from './device'

const PUSH_URL = import.meta.env.VITE_PUSH_URL
const deviceDoc = () => doc(db, 'pushSubscriptions', DEVICE_ID)

let active = false
export const isPushActive = () => active

// 通知に対応した端末で、送信役も動いているときだけ公開鍵を返す
export const loadPushKey = async () => {
  if (!PUSH_URL || !('serviceWorker' in navigator)) return null
  if (!('PushManager' in window) || !('Notification' in window)) return null
  try {
    const res = await fetch(PUSH_URL)
    return res.ok ? (await res.json()).publicKey : null
  } catch {
    return null
  }
}

const toBytes = (key) =>
  Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

// この端末を通知先として登録する。許可の確認はタップの直後に呼ぶこと（iPhone の制約）
export const enablePush = async (publicKey, userName) => {
  if ((await Notification.requestPermission()) !== 'granted') return false
  const { pushManager } = await navigator.serviceWorker.ready
  const key = toBytes(publicKey)
  let subscription = await pushManager.getSubscription()
  const current = subscription?.options.applicationServerKey
  if (current && new Uint8Array(current).join() !== key.join()) {
    await subscription.unsubscribe() // 送信役の鍵が変わった
    subscription = null
  }
  subscription ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  const { endpoint, keys } = subscription.toJSON()
  await setDoc(deviceDoc(), {
    author: userName,
    endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    updatedAt: serverTimestamp(),
  })
  active = true
  return true
}

// ログアウトした端末には届かないようにする。通信できなくてもログアウトは止めない
export const disablePush = async () => {
  if (!active) return
  active = false
  const remove = async () => {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    await Promise.all([subscription?.unsubscribe(), deleteDoc(deviceDoc())])
  }
  await Promise.race([
    remove().catch((err) => console.warn('通知の登録を解除できませんでした', err)),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ])
}

// 相手の端末に知らせる。kind: 'created'（新しいメモ） | 'added'（買い物リストに追加）
export const notifyPartner = async (memoId, kind, userName) => {
  if (!PUSH_URL) return
  try {
    const token = await auth.currentUser.getIdToken()
    await fetch(PUSH_URL, {
      method: 'POST',
      keepalive: true,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ memo: memoId, kind, from: userName }),
    })
  } catch (err) {
    console.warn('相手に通知できませんでした', err)
  }
}
