// Build reusable point primitives in font units. All layers are outlines.
// Three materials, nine levels of distance haze and 16 projected radii.
import { range, Bytes, sfnt } from '../glyph/binary.mjs'
const pigments = [
  ['173145', '115b84', '0d9eca', '32dceb', '8affee', 'defef0', 'fffce8'],
  ['191c5c', '352890', '6842e3', 'a970fb', 'd2adff', 'f2dfff', 'fff1ff'],
  ['461443', '7b174a', 'ca3242', 'ff6c30', 'ffb44a', 'ffec8b', 'fff8cc'],
]
const themes = [
  pigments,
  [
    ['5b1a26', '98312b', 'cd551e', 'fe822a', 'ffbe50', 'ffe397', 'ffffd6'],
    ['44132a', '751835', 'ad1933', 'e5323c', 'ff6f4c', 'ffb67f', 'ffefa4'],
    ['2d0e32', '621940', '9a1852', 'd52b65', 'fc6a92', 'ffadb1', 'ffe2cf'],
  ],
  [
    ['383547', '685c7b', 'ab9fae', 'd1c4b2', 'faeacc', 'fff5d8', 'fffefa'],
    ['182e46', '2d4781', '5270cc', '759ef5', 'aad9ff', 'c9eefe', 'ffffff'],
    ['162231', '213c50', '2b576a', '5d8696', '84bcc5', 'c9eefe', 'f0ffff'],
  ],
  [
    ['392154', '721c70', 'a7329f', 'eb5ac5', 'ff9acb', 'ffd5dc', 'ffefdb'],
    ['051f3d', '153983', '323cbc', '6a68e9', '878bfe', 'bebdff', 'f1e7fe'],
    ['203c3f', '46715c', '67a944', 'aeef5b', 'd4ff91', 'e6ffcc', 'feffe8'],
  ],
]
export function withPalettes(f, raw) {
  const b = new Bytes(),
    n = f.palette.size,
    k = themes.length
  b.words([0, n, k, n * k])
    .u32(12 + k * 2)
    .words(range(k).map((i) => i * n))
  for (let j = 0; j < k; j++)
    for (const color of f.orbitColors) {
      const hex = color[j] || color[0]
      const v = parseInt(hex.slice(1, 7), 16)
      b.u8(v)
        .u8(v >>> 8)
        .u8(v >>> 16)
        .u8(parseInt(hex.slice(7), 16))
    }
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  const tables = {}
  for (let j = 0; j < v.getUint16(4); j++) {
    const p = 12 + j * 16,
      off = v.getUint32(p + 8),
      len = v.getUint32(p + 12)
    const tag = String.fromCharCode(...raw.slice(p, p + 4))
    tables[tag] = raw.slice(off, off + len)
  }
  tables.head.fill(0, 8, 12)
  tables.CPAL = b.finish()
  f.sizes.CPAL = b.length
  return sfnt(tables)
}
function shade(hex, brightness, alpha = 255) {
  return (
    '#' +
    hex
      .match(/../g)
      .map((s) =>
        Math.min(255, Math.round(parseInt(s, 16) * brightness))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('') +
    alpha.toString(16).padStart(2, '0')
  )
}
export function inkSet(f) {
  f.orbitColors = [['#00000001']]
  const cache = new Map()
  function disc(size, x = 0, y = 0) {
    const r = Math.max(1, Math.round(size * 5)),
      cx = Math.round(x * 5),
      cy = Math.round(y * 5),
      key = [r, cx, cy].join('/')
    if (cache.has(key)) return cache.get(key)
    const rects = []
    for (let j = -r; j < r; j++) {
      const half = Math.round(Math.sqrt(r * r - (j + 0.5) ** 2))
      const last = rects.at(-1)
      if (last && last[2] === half * 2) last[3]++
      else rects.push([cx - half, cy + j, 2 * half, 1])
    }
    const g = f.allocate(rects.map((r) => r.map((v) => v / 5)))
    cache.set(key, g)
    return g
  }
  function ball(radius, hue, depth) {
    const light = 1.05 - 0.046 * depth
    const colors = pigments[hue],
      layers = []
    function add(hex, r, x = 0, y = 0, a = 255) {
      const col = shade(colors[hex], light, a)
      if (!f.palette.has(col)) {
        f.palette.set(col, f.palette.size)
        f.orbitColors.push(themes.map((theme) => shade(theme[hue][hex], light, a)))
      }
      layers.push([disc(r * radius, x * radius, y * radius), f.palette.get(col)])
    }
    add(3, 1.52, 0, 0, 18)
    add(0, 1)
    add(1, 0.95, 0, -0.04)
    add(2, 0.87, -0.055, -0.105)
    add(3, 0.76, -0.13, -0.18)
    add(4, 0.61, -0.2, -0.29)
    add(5, 0.39, -0.27, -0.4)
    add(6, 0.17, -0.32, -0.5)
    add(5, 0.07, 0.12, -0.47)
    const g = f.allocate([[-radius, -radius, radius * 2, radius * 2]])
    f.images.push([g, layers])
    return g
  }
  return range(27 * 16).map((i) => ball(1 + (i % 16), Math.floor(i / 144), Math.floor(i / 16) % 9))
}
