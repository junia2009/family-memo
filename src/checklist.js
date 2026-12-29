// チェックリストは items: { [id]: { text, done, order, from? } } の形で保存する。
// from は買い物リストの項目がどのレシピの材料かを表す。
// 配列にすると同時にチェックしたとき片方が消えるため、項目ごとに更新できるマップを使う。
import { deleteField } from 'firebase/firestore'
import { mergeItems } from './mergeItems'

export const newItem = (text = '') => ({ id: crypto.randomUUID(), text, done: false })

// 表示用の配列にする（相手が削除した直後の、text のない断片は除く）
export const getItems = (memo) =>
  Object.entries(memo?.items || {})
    .filter(([, item]) => item?.text)
    .map(([id, item]) => ({
      id,
      text: item.text,
      done: !!item.done,
      order: item.order ?? 0,
      from: item.from || '',
    }))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

// 画面に出す行。買い物リストは同じ材料をまとめる
export const getRows = (memo) =>
  memo.shopping
    ? mergeItems(getItems(memo))
    : getItems(memo).map((item) => ({ ...item, key: item.id, items: [item], from: '' }))

export const cleanItems = (items) =>
  items.map((item) => ({ ...item, text: item.text.trim() })).filter((item) => item.text)

// 新規作成用
export const toItemsMap = (items) =>
  Object.fromEntries(items.map(({ id, text, done }, order) => [id, { text, done, order }]))

// 編集用: 変わった項目だけの更新内容を作る。
// 既存項目の done は触らず、編集中に相手が付けたチェックを残す。
export const itemUpdates = (memo, items) => {
  const updates = {}
  const before = new Map(getItems(memo).map((item) => [item.id, item]))
  items.forEach(({ id, text }, order) => {
    const old = before.get(id)
    if (!old) {
      updates[`items.${id}`] = { text, done: false, order }
      return
    }
    before.delete(id)
    if (old.text !== text) updates[`items.${id}.text`] = text
    if (old.order !== order) updates[`items.${id}.order`] = order
  })
  before.forEach((_, id) => {
    updates[`items.${id}`] = deleteField()
  })
  return updates
}

// 手書きのメモも、題名が買い物なら買い物リストとして扱う
const isShopping = (memo) =>
  !!memo.shopping || /買い?物|買いもの|買う(物|もの)|かいもの/.test(memo.title || '')

// 進行中の買い物リスト（買い残しがあるもの）のうち、いちばん新しいもの。
// memos は新しい順に並んでいる前提。料理帖も同じ条件で追加先を選ぶ。
export const findOpenShopping = (memos) =>
  memos.find((memo) => isShopping(memo) && getItems(memo).some((item) => !item.done))

// 届いた買い物リストの項目を、既存の項目の後ろに続ける
export const sharedItemsMap = (shared, memo) => {
  const start = Math.max(-1, ...getItems(memo).map((item) => item.order)) + 1
  const from = shared.title.replace(/の買い物$/, '')
  return Object.fromEntries(
    shared.items.map((text, i) => [
      crypto.randomUUID(),
      { text, done: false, order: start + i, from },
    ])
  )
}
