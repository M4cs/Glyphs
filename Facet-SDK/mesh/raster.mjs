import { painter, stripDepth } from './order.mjs'
import { pack, Kernel, round, seq, shorten, condition, clamp } from './ops.mjs'
import { range, invariant } from '../glyph/binary.mjs'
import { positionTables } from '../glyph/layout.mjs'
import { finish } from './project.mjs'

const sub = (k, a, b, dest) => k.add(b, dest).neg(dest).add(a, dest)
const set = (k, i, v) =>
  k.run(
    i,
    k.d.fn('set' + v, () => v),
  )
function append(d, record, length) {
  const end = d.f.allocate()
  d.l.run(d.l.multiple(new Map([[record.end, [...Array(length).fill(d.g(0)), end]]])))
  return end
}
const cond = (k, guards, fn) => {
  const other = new Kernel(k.d, k.pattern)
  fn(other)
  condition(k, new Map(guards), other.ops)
}
function sortVertices(c, record) {
  const { d, f, l } = c
  const end = append(d, record, 27)
  const k = d.rows(record.start, 36, [end])
  // Three pairwise comparisons determine the stable permutation by Y.
  sub(k, 2, 4, 10)
  sub(k, 2, 6, 11)
  sub(k, 4, 6, 12)
  const nonpositive = d.r.slice(0, 1 - d.min),
    positive = d.r.slice(1 - d.min)
  for (const [odd, orders] of [
    [
      0,
      [
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1],
      ],
    ],
    [
      1,
      [
        [0, 2, 1],
        [1, 0, 2],
        [2, 1, 0],
      ],
    ],
  ]) {
    for (const order of orders) {
      const guards = [
        [0, 1],
        [0, 2],
        [1, 2],
      ].map(([a, b], i) => [i + 10, order.indexOf(a) < order.indexOf(b) ? nonpositive : positive])
      cond(k, guards, (t) => {
        order.forEach((n, i) => t.add(n * 2 + 2, i * 2 + 13).add(n * 2 + 1, i * 2 + 14))
        if (odd) set(t, 19, 1)
      })
    }
  }
  // The screen-space cross product can be tested without large products.
  // Find where AC meets the height of B. Only the sign is needed.
  const percent = d.arithmetic('ratio', 1, 480, (n, i) => clamp(round((128 * i) / n), 0, 128), 0, 480)
  sub(k, 17, 13, 20)
  sub(k, 15, 13, 21)
  sub(k, 18, 14, 22)
  k.op(percent, 20, 21).mul(21, 22).add(14, 22)
  sub(k, 16, 22, 23)
  const keep = (t) => {
    for (let j = 0; j < 7; j++) t.add(13 + j, 27 + j)
    t.add(7, 34).add(8, 35).add(9, 36)
  }
  cond(
    k,
    [
      [19, d.g(0)],
      [23, d.r.slice(0, -d.min)],
    ],
    keep,
  )
  cond(
    k,
    [
      [19, d.g(1)],
      [23, d.r.slice(1 - d.min)],
    ],
    keep,
  )
  const start = shorten(k, 26, f.allocate())
  // Convert a dead record to a single empty marker, then consume that
  // marker with the preceding terminator before the sorting passes.
  const dead = f.allocate()
  l.run(pack(l, start, [...Array(10).fill(d.g(0)), end], dead))
  for (const term of [f.end, end]) {
    l.run(l.chain([term], [[0, l.consume(term, [dead])]], [], [dead]))
  }
  return { start, end, length: 10 }
}

// Each triangle is sorted by Y and broken into monotone halves. Both
// adjacent faces always use their exact common edge, even at a split.
// An edge has a base X, signed delta X, length and first scan index.
function edges(c, record, palette) {
  const { d, l, f } = c
  const { r } = d
  l.run(l.multiple(new Map([[record.end, Array(32).fill(d.g(0))]])))
  const k = d.rows(record.start, 41)
  const light = d.arithmetic(
    'slope',
    -100,
    100,
    (v, m) => palette[Math.min(m, palette.length - 1)][clamp(v, -90, 90) + 90],
    0,
    255,
  )
  // Sorted row [ay ax by bx cy cx permutation light material].
  sub(k, 5, 1, 10)
  k.op(light, 8, 9)
  sub(k, 3, 1, 14)
  sub(k, 5, 3, 15)
  sub(k, 4, 2, 16)
  sub(k, 6, 4, 17)
  sub(k, 6, 2, 18)
  // Clip before expanding faces into scanlines. Offscreen rows never
  // need to enter the text buffer. Start each edge at its clipped cursor.
  const H = f.h / 2
  const skip = d.fn('skip', (y) => Math.max(0, -H - y))
  const bounded = d.fn('viewport', (y) => clamp(y, -H, H))
  const visible = d.arithmetic(
    'visible',
    -240,
    240,
    (y, h) => clamp(h + y, -H, H) - clamp(y, -H, H),
    0,
    480,
  )
  k.add(1, 11).run(11, skip).add(3, 12).run(12, skip)
  // Output two runs of 11 numbers. 30 will be the second row's label.
  // [shade, hLeft, hRight, iLeft, iRight, xLeft, xRight, dxLeft, dxRight, Y, count]
  const emit = (t, off, segment, leftShort) => {
    const h = segment ? 15 : 14,
      x = segment ? 4 : 2,
      y = segment ? 3 : 1,
      dx = segment ? 17 : 16
    const L = leftShort ? 1 : 2,
      R = 3 - L
    t.add(9, off)
      .add(h, off + L)
      .add(10, off + R)
    if (segment) t.add(14, off + R + 2)
    t.add(x, off + L + 4)
      .add(2, off + R + 4)
      .add(dx, off + L + 6)
      .add(18, off + R + 6)
    t.add(segment ? 12 : 11, off + 3).add(segment ? 12 : 11, off + 4)
    t.add(y, off + 9).add(h, off + 10)
    t.op(visible, off + 9, off + 10).run(off + 9, bounded)
  }
  const front = (odd) => {
    cond(k, [[7, d.g(odd)]], (t) => {
      emit(t, 19, false, !odd)
      emit(t, 31, true, !odd)
    })
  }
  front(0)
  front(1)
  const start = f.allocate(),
    count = range(481).map(() => f.allocate())
  const marker = l.single(new Map([[d.g(0), start]]))
  const num = l.single(new Map(count.map((id, i) => [d.g(i), id])))
  k.run(29, num).run(30, marker).run(41, num)
  shorten(k, 18, start)
  return { start, count }
}

// Adaptive subdivision makes exactly one row per scanline. Each split
// advances the right child's Y coordinate and both edge cursors.
function scanRows(c, { start, count }) {
  const { d, l, f } = c
  const others = range(241).map(() => f.allocate())
  const split = new Map(),
    restore = new Map(others.map((g, i) => [g, count[i]]))
  for (let h = 2; h <= 480; h++) {
    const n = h >> 1
    split.set(count[h], [
      others[n],
      start,
      ...[0, 0, 0, n, n, 0, 0, 0, 0, n].map((x) => d.g(x)),
      count[h - n],
    ])
  }
  const each = l.multiple(split)
  const restoreCounts = l.single(restore)
  const k = new Kernel(d, [start, ...Array(10).fill(d.r), others, start, ...Array(10).fill(d.r), count])
  for (let j = 1; j <= 10; j++) k.add(j, j + 12)
  k.run(11, restoreCounts)
  const clone = k.finish(false)
  for (let n = 1; n < 480; n *= 2) {
    for (const id of [each, clone]) {
      const { type, parts } = l.items[id]
      l.run(l.add(type, parts))
    }
  }
  return { start, count }
}

function pixels(c, records, palette, colors) {
  const { d, f, l } = c
  const { start, count } = records
  const ratio = d.arithmetic(
    'pixel',
    1,
    480,
    (height, i) => clamp(round((128 * i + 64) / height), 0, 128),
    0,
    479,
  )
  const ids = []
  const edge = 1 / f.scale
  const bars = range(481).map((w) => (w ? [[-edge, -edge, w + 2 * edge, 1 + 2 * edge]] : []))
  const shapes = bars.map((geometry) => f.allocate(geometry))
  const strips = colors.map((color) => {
    if (!f.palette.has(color)) f.palette.set(color, f.palette.size)
    const index = f.palette.get(color)
    return bars.map((rects, w) => {
      if (!w) return d.toDrop
      const g = f.allocate(rects)
      f.images.push([g, [[shapes[w], index]]])
      ids.push(g)
      return g
    })
  })
  const brush = d.operator(
    'brush',
    0,
    colors.length - 1,
    (i) => new Map(strips[i].map((id, w) => [d.g(w), id])),
  )
  const xs = seq(-240, 240).map(() => f.allocate()),
    ys = seq(-240, 240).map(() => f.allocate())
  const coord = (v) => l.single(new Map(v.map((g, i) => [d.g(i - 240), g])))
  const k = d.rows(start, 10, [count])
  k.op(ratio, 2, 4).op(ratio, 3, 5).mul(4, 8).mul(5, 9).add(6, 8).add(7, 9)
  k.neg(8).add(8, 9).neg(8)
  cond(k, [[11, count[0]]], (t) => t.clear(9))
  k.run(
    9,
    d.fn('width', (v) => clamp(v, 0, 480)),
  )
  k.op(brush, 1, 9).run(8, coord(xs)).run(10, coord(ys))
  const saved = f.allocate()
  shorten(k, 7, saved)
  const px = (ids, n, sign) => new Map(ids.map((id, i) => [id, (i - 240 + n) * f.scale * sign]))
  // Two optional inspection views use stylistic sets. Leave all the
  // arithmetic, depth sorting and GPOS untouched.
  const modes = []
  if (c.project.diagnostics) {
    for (const [mode, paint] of [
      [
        'ss01',
        (w) => [
          [0, 0, 1, 1, '#63f8e8'],
          [w - 1, 0, 1, 1, '#63f8e8'],
        ],
      ],
      [
        'ss02',
        (w) => [
          [0, 0, w, 1, '#1a887d'],
          [0, 0, 1, 1, '#fff48b'],
          [w - 1, 0, 1, 1, '#fff48b'],
        ],
      ],
    ]) {
      const outputs = range(480, 1).map((w) => f.picture(paint(w)))
      modes.push(outputs)
      const changes = []
      for (let i = 0; i < ids.length; i += 15000)
        changes.push(
          l.single(new Map(ids.slice(i, i + 15000).map((g, j) => [g, outputs[(i + j) % 480]]))),
        )
      l.styles.push([mode, changes])
    }
  }
  if (c.revealAnchors)
    l.run(l.single(new Map(c.revealAnchors.map(([g, x]) => [g, xs[x - f.w / 2 + 240]]))))
  // Optional zero-advance HUD glyphs use the same GPOS X marker as a strip.
  if (c.hud) {
    l.run(l.single(new Map([[c.hud.anchor, xs[240 - f.w / 2]]])))
    l.run(l.multiple(new Map([[f.end, [c.hud.sky, f.end]]])))
  }
  const gpos = positionTables([...ids, ...modes.flat()], px(xs, -f.w / 2, 1), px(ys, f.h / 2, -1))
  return finish(c, gpos, {
    ...(c.hud ? { hud: c.hud } : {}),
    xs: xs[0],
    ys: ys[0],
    start: saved,
    length: 4,
    ink: strips[0][1],
    count: count[0],
    empty: d.toDrop,
    colors,
    modes,
  })
}
export function lightTable(ramps) {
  const colors = []
  const palette = ramps.map((row) =>
    seq(-90, 90).map((z) => {
      const color = row[Math.min(row.length - 1, Math.floor(((z + 90) * row.length) / 181))]
      if (!colors.includes(color)) colors.push(color)
      return colors.indexOf(color)
    }),
  )
  return { palette, colors }
}
export function raster(c, record, ramps, stop = 'full') {
  const { palette, colors } = lightTable(ramps)
  const visible = sortVertices(c, record)
  const z = painter(c, visible, c.project.depthSort || 0)
  if (stop === 'z') return finish(c, null, z)
  const a = stripDepth(c, z)
  if (stop === 'order') return finish(c, null, a)
  const b = edges(c, a, palette)
  if (stop === 'edges') return finish(c, null, { ...b, length: 11 })
  const rows = scanRows(c, b)
  if (stop === 'scan') return finish(c, null, { ...b, length: 11 })
  return pixels(c, rows, palette, colors)
}
