// 通知を表示する。Android の Chrome は new Notification() を許可していないため、
// Service Worker 経由を優先する。通知の失敗でアプリ本体を止めないよう、例外は外に出さない。
export const notify = async (title, options) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration?.active) {
      await registration.showNotification(title, options)
    } else {
      new Notification(title, options)
    }
  } catch (err) {
    console.warn('通知を表示できませんでした', err)
  }
}
