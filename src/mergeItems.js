// 買い物リストの同じ材料を、表示上1行にまとめる。保存データはレシピごとのまま残す。

// 表記ゆれをそろえる（わが家の料理帖の normalize と同じ規則）
const normalize = (name) =>
  name
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
    .replace(/玉ねぎ|玉葱/g, 'たまねぎ')
    .replace(/じゃが芋/g, 'じゃがいも')

// 「玉ねぎ 2個」「みりん 大さじ1/2」を名前・数・単位に分ける。
// 数がないものや「1〜2個」のような幅のあるものは、合計できないので null
const parse = (text) => {
  const match = /^(.+)[ \u3000]([大小]さじ)?(\d{1,7})(?:\.(\d{1,4})|\/(\d{1,6}))?([^\d./〜～~ー―–-][^\d]*)?$/.exec(
    text.trim()
  )
  if (!match) return null
  const [, name, spoon = '', whole, decimal = '', denominator, unit = ''] = match
  const bottom = denominator ? Number(denominator) : 10 ** decimal.length
  if (bottom === 0) return null
  return { name: name.trim(), spoon, unit, top: Number(whole + decimal), bottom }
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a)

const formatNumber = (top, bottom) => {
  const divisor = gcd(top, bottom) || 1
  const n = top / divisor
  const d = bottom / divisor
  // 小数で書き切れるなら小数、1/3 などは分数のまま
  return Number.isInteger((n * 10000) / d) ? String(n / d) : `${n}/${d}`
}

// 名前と単位が同じ項目を合計する。買った分と残りは混ぜない。
// 返す行の items をまとめてチェックする。
export const mergeItems = (items) => {
  const rows = new Map()
  for (const item of items) {
    const parsed = parse(item.text)
    const id = parsed
      ? [normalize(parsed.name), parsed.spoon, normalize(parsed.unit)]
      : [normalize(item.text)]
    const key = JSON.stringify([item.done, ...id])
    const row = rows.get(key)
    if (!row) {
      rows.set(key, { key, done: item.done, text: item.text, items: [item], parsed })
      continue
    }
    row.items.push(item)
    if (parsed) {
      const { top, bottom } = row.parsed
      const sum = {
        top: top * parsed.bottom + parsed.top * bottom,
        bottom: bottom * parsed.bottom,
      }
      const divisor = gcd(sum.top, sum.bottom) || 1
      row.parsed = { ...row.parsed, top: sum.top / divisor, bottom: sum.bottom / divisor }
      const { name, spoon, unit } = row.parsed
      row.text = `${name} ${spoon}${formatNumber(row.parsed.top, row.parsed.bottom)}${unit}`
    }
  }
  return [...rows.values()].map(({ key, done, text, items: merged }) => ({
    key,
    done,
    text,
    items: merged,
    from: [...new Set(merged.map((item) => item.from).filter(Boolean))].join('・'),
  }))
}
