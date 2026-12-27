import { label } from '../glyph/pictures.mjs'
import { Kernel, seq } from './ops.mjs'
import { course } from './course.mjs'
const night = '#081326',
  glass = '#132141',
  muted = '#7e9cbf',
  pale = '#eef7ff',
  teal = '#66ffe2',
  gold = '#ffda6a',
  pink = '#ff4861'
function paper() {
  const r = []
  const bar = (x, y, w, h, c) => r.push([Math.round(x), Math.round(y), Math.round(w), Math.round(h), c])
  const text = (x, y, s, c = pale, size = 1) => {
    for (const [a, b, w, h, col] of label(s, c, size)) bar(a + x, b + y, w, h, col)
  }
  const center = (y, s, c, size = 1) => text((384 - (s.length * 6 - 1) * size) / 2, y, s, c, size)
  return { r, bar, text, center }
}
function blend(a, b, p) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) => {
        const from = parseInt(a.slice(i, i + 2), 16),
          to = parseInt(b.slice(i, i + 2), 16)
        return Math.round(from + (to - from) * p)
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}
// Static sky and instrument typography are ordinary color outline glyphs.
// The entire track, both hoops, pylons and craft use the 3D vertex stage.
function sky() {
  const { bar, r } = paper()
  const stops = [
    [0, '#070e24'],
    [30, '#171d47'],
    [65, '#373075'],
    [86, '#814890'],
    [105, '#fe7971'],
    [109, '#a067a3'],
    [118, '#382354'],
    [160, '#1a1b3c'],
    [216, '#080e24'],
  ]
  for (let j = 0; j + 1 < stops.length; j++) {
    const [a, c] = stops[j],
      [b, d] = stops[j + 1]
    for (let i = a; i < b; i += 2) bar(0, i, 384, Math.min(2, b - i), blend(c, d, (i - a) / (b - a)))
  }
  let seed = 407
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 160; i++) {
    const x = 2 + Math.floor(random() * 380),
      y = 3 + Math.floor(random() * 79)
    if (i % 22 === 0) {
      bar(x - 1, y, 3, 1, '#7fa5ea')
      bar(x, y - 1, 1, 3, '#7fa5ea')
    }
    bar(x, y, 1, 1, ['#4b5b9a', '#7488c2', '#bfdbff', '#ece9ff'][i % 4])
  }
  // The solar disk is a single outline, split into stripes near its base.
  const radius = 42,
    cx = 192,
    cy = 91
  for (let i = -radius + 1; i < 20; i++) {
    const w = Math.round(Math.sqrt(radius * radius - i * i))
    if ((i > 1 && i % 5 === 0) || (i > -15 && i % 7 === 0)) continue
    bar(cx - w, cy + i, w * 2, 1, blend('#ffe99b', '#ff4959', (i + radius) / 62))
  }
  for (let j = 0; j < 3; j++) {
    const peaks = [
      [-8, 69],
      [12, 84],
      [41, 62],
      [66, 81],
      [78, 72],
      [111, 91],
      [137, 78],
      [158, 95],
      [182, 102],
      [205, 105],
      [240, 86],
      [254, 93],
      [275, 78],
      [292, 83],
      [327, 53],
      [355, 82],
      [385, 64],
    ]
    const row = peaks.map(([x, y], i) => [
      x + Math.round(random() * 12 - 6),
      Math.round(y + j * 12 + (random() - 0.5) * 16),
    ])
    const col = ['#582f68', '#302653', '#1b203e'][j]
    for (let i = 0; i + 1 < row.length; i++) {
      const [ax, ay] = row[i],
        [bx, by] = row[i + 1]
      for (let x = Math.max(0, ax); x < Math.min(384, bx); x++) {
        const y = Math.round(ay + ((by - ay) * (x - ax)) / (bx - ax))
        bar(x, y, 1, Math.max(0, 117 + 7 * j - y), col)
      }
    }
  }
  bar(0, 109, 384, 1, '#71518e')
  for (const y of [111, 114, 119, 128, 145, 170, 203]) bar(0, y, 384, 1, '#393262')
  return r
}
function radar() {
  const { r, bar, text } = paper()
  bar(10, 9, 99, 23, night)
  bar(10, 9, 3, 23, teal)
  bar(10, 34, 75, 13, night)
  text(18, 12, 'GATE', muted)
  text(62, 12, 'SCORE', muted)
  text(18, 37, 'HULL', muted)
  bar(314, 8, 61, 46, night)
  bar(317, 11, 55, 40, glass)
  bar(319, 30, 51, 1, '#273a60')
  bar(344, 12, 1, 38, '#273a60')
  for (const d of [-1, 1]) {
    bar(344 + d * 24, 30, 1, 2, muted)
    bar(344, 30 + d * 18, 1, 1, muted)
  }
  return r
}
export function installHUD(c, { d, vm, row, char, fields }) {
  const { f, l } = d
  const anchor = f.allocate(),
    skyId = f.picture(sky())
  const plate = f.picture(radar()),
    layers = []
  const layer = (name, draw) => {
    const ids = vm.env.domains[vm.env.ids.get(name)]
    const map = ids.map((n) => {
      const p = paper()
      draw(p, n)
      const glyph = p.r.length ? f.picture(p.r) : f.allocate()
      // Give the final glyph an end-of-course signal in type metrics.
      // The host can pause input without running any collision logic.
      if (name === 'status') f.glyphs[glyph].advance = n * 6 * f.scale
      return [n, glyph]
    })
    layers.push({ name, map })
  }
  layer('gate', ({ text, bar }, n) => {
    const [x, y] = course[n]
    text(18, 22, String(n + 1).padStart(2, '0') + '/12')
    const a = 344 + x,
      b = 30 + y
    bar(a - 5, b - 5, 11, 1, gold)
    bar(a - 5, b + 5, 11, 1, gold)
    bar(a - 5, b - 4, 1, 9, gold)
    bar(a + 5, b - 4, 1, 9, gold)
    for (let i = 0; i < course.length; i++)
      bar(115 + 13 * i, 204, 10, 2, i < n ? teal : i === n ? gold : muted)
  })
  layer('px', ({ bar }, n) => {
    bar(344 + n, 15, 1, 31, teal)
  })
  layer('py', ({ bar }, n) => {
    bar(320, 30 + n, 49, 1, teal)
  })
  layer('hp', ({ bar }, n) => {
    for (let i = 0; i < 3; i++) bar(48 + i * 11, 38, 8, 5, i < n ? pink : glass)
  })
  layer('score', ({ text }, n) => text(62, 22, String(n * 100).padStart(4, '0'), gold))
  layer('flash', ({ bar, center }, n) => {
    if (!n) return
    const col = n < 0 ? pink : n > 8 ? gold : teal
    const msg = n < 0 ? 'MISSED  -1' : n > 8 ? 'PERFECT  +500' : 'CLEAR  +300'
    bar(142, 17, 100, 16, night)
    bar(142, 17, 2, 16, col)
    bar(240, 17, 2, 16, col)
    center(22, msg, col)
    if (n < 0) {
      bar(0, 0, 3, 216, pink)
      bar(381, 0, 3, 216, pink)
    }
  })
  layer('status', ({ bar, center }, n) => {
    if (!n) return
    const col = n === 1 ? teal : pink
    bar(74, 79, 236, 57, night)
    bar(74, 79, 236, 2, col)
    bar(74, 133, 236, 3, col)
    center(91, n === 1 ? 'COURSE CLEAR' : 'HULL LOST', col, 3)
    center(118, n === 1 ? '12 GATES  /  FINISH' : 'RETRY  /  PRESS R', pale)
  })
  const sentinel = char('H')
  // Broadcast the last row's registers to an instrument cluster at the
  // end of the text, so the HUD is painted after every sorted surface.
  const suffix = [anchor, plate, ...layers.flatMap(() => [anchor, d.g(0)])]
  l.run(l.multiple(new Map([[sentinel, suffix]])))
  const k = new Kernel(d, [...row, ...suffix])
  layers.forEach(({ name, map }, i) => {
    const dest = row.length + 3 + 2 * i
    k.add(1 + fields.indexOf(name), dest)
    k.run(dest, l.single(new Map(map.map(([n, id]) => [d.g(n), id]))))
  })
  k.finish()
  c.hud = { anchor, sky: skyId, plate, layers }
}
