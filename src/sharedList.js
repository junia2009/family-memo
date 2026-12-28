// 他のアプリ（わが家の料理帖）から、リンクで買い物リストを受け取る。
//   https://…/#shopping=<encodeURIComponent(JSON.stringify({ v: 1, title, items: ['玉ねぎ 2個'] }))>
// リンクは誰でも作れるため、内容は入力画面に入れるだけにし、自動では保存しない。
const STORAGE_KEY = 'memo_shared_list'
const PREFIX = '#shopping='
const MAX_ITEMS = 100
const MAX_TEXT = 100

const cleanText = (value) =>
  typeof value === 'string'
    ? value.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, MAX_TEXT)
    : ''

export const parseSharedList = (hash) => {
  if (!hash.startsWith(PREFIX)) return null
  try {
    const data = JSON.parse(decodeURIComponent(hash.slice(PREFIX.length)))
    if (data?.v !== 1 || !Array.isArray(data.items)) return null
    const items = data.items.slice(0, MAX_ITEMS).map(cleanText).filter(Boolean)
    return items.length > 0 ? { title: cleanText(data.title), items } : null
  } catch {
    return null
  }
}

// URL から取り出して控える。ログインを挟んでも消えないよう、タブを閉じるまで保持する
export const captureSharedList = () => {
  if (!window.location.hash.startsWith(PREFIX)) return
  const list = parseSharedList(window.location.hash)
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  if (list) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export const loadSharedList = () => JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null')

export const clearSharedList = () => sessionStorage.removeItem(STORAGE_KEY)
