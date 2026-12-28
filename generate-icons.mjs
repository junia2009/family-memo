// アイコンを public/ に書き出す。絵を変えたら vite.config.js と index.html の ?v= も上げる
// （端末に残っている古いアイコンを更新させるため）。
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'

// ふたりのメモが重なった絵（100×100 の座標）
const art = `
  <g transform="rotate(-9 40 46)">
    <rect x="19" y="22" width="41" height="46" rx="7" fill="#e79a86"/>
    <path d="M27 33H48M27 43H38" stroke="#fff4ec" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g transform="rotate(7 60 56)">
    <rect x="40" y="34" width="42" height="47" rx="7" fill="#b9533a"/>
    <path transform="translate(61 58) scale(1.25)" fill="#fffaf3"
      d="M0 9C-13 0-10-9-5-9-2.5-9-.7-7.5 0-5.5.7-7.5 2.5-9 5-9 10-9 13 0 0 9Z"/>
  </g>`

// radius: 背景の角丸 / scale: 絵の大きさ
const svg = ({ radius = 0, scale = 1 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fffaf3"/>
      <stop offset="1" stop-color="#fbe6d8"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" rx="${radius}" fill="url(#bg)"/>
  <g transform="translate(50 50) scale(${scale}) translate(-50.5 -51.5)">${art}
  </g>
</svg>
`

const rounded = svg({ radius: 22.5 })
const square = svg() // iPhone は OS が角を丸めるため、四隅まで塗る
const maskable = svg({ scale: 0.86 }) // Android に丸く切り抜かれても欠けない大きさ

const png = (source, size, name) =>
  sharp(Buffer.from(source), { density: (72 * size) / 100 }).resize(size).png().toFile(`public/${name}.png`)

await Promise.all([
  writeFile('public/icon.svg', rounded),
  png(rounded, 192, 'icon-192'),
  png(rounded, 512, 'icon-512'),
  png(maskable, 192, 'icon-192-maskable'),
  png(maskable, 512, 'icon-512-maskable'),
  png(square, 180, 'apple-touch-icon'),
])
