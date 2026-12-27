// Orbit. A second 3D backend designed for very short text runs.
// Each live point is split into two independent 3D components. GPOS
// accumulates their contributions on the same sphere as text is shaped.
import { Typeface } from '../glyph/ttf.mjs'
import { Bytes, range, invariant } from '../glyph/binary.mjs'
import { Layout } from '../glyph/layout.mjs'
import { makeClock } from '../glyph/playhead.mjs'
import { letters } from '../glyph/pictures.mjs'
import { indexed, round, clamp } from './ops.mjs'
import { inkSet, withPalettes } from './crystal.mjs'
const tau = 2 * Math.PI
const sin = (t) => Math.sin((t * tau) / 256)
const cos = (t) => Math.cos((t * tau) / 256)
const ease = (t) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
const frames = 256,
  charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?+-#'
const sizes = [20, 19, 15, 11, 9, 7, 6, 5]
const count = sizes.length
const width = 384,
  height = 216
const fold = (t) => ease((64 - 64 * cos(t) - 23) / 70)
function clock(f, l, glyphs, slot) {
  const head = f.allocate()
  l.run(l.multiple(new Map(glyphs.map((g) => [g, [slot, head, g]]))))
  const clk = makeClock(f, l, head, frames)
  const phase = range(frames).map(() => f.allocate())
  l.run(l.single(new Map(clk.live.slice(1).map((g, i) => [g, phase[i + 1]]))))
  l.run(clk.reset())
  l.run(l.single(new Map([[head, phase[0]]])))
  ;[l.clock.start, ...l.clock.bits].forEach((id, i) =>
    l.styles.push(['ss' + String(3 + i).padStart(2, '0'), [id]]),
  )
  return phase
}
function typeset(f, l, phase, slot, glyphs) {
  const positions = range(count, 1).map((n) => range(n).map(() => f.allocate()))
  l.run(
    l.add(
      6,
      range(count, 1)
        .reverse()
        .map((n) =>
          l.rule(
            [slot],
            [[0, l.single(new Map([[slot, positions[n - 1][0]]]))]],
            [],
            [
              phase,
              glyphs,
              ...Array(n - 1)
                .fill([slot, phase, glyphs])
                .flat(),
            ],
          ),
        ),
    ),
  )
  const first = positions.map((a) => a[0])
  l.run(
    l.add(
      6,
      positions.flatMap((line) =>
        line
          .slice(1)
          .map((g, i) =>
            l.rule(
              [first],
              [[0, l.single(new Map(first.map((id) => [id, g])))]],
              [line[i], phase, glyphs],
            ),
          ),
      ),
    ),
  )
  return positions
}
function fontCells(ch) {
  const voxels = []
  for (const z of [1, 0, -1])
    letters[ch].forEach((row, y) => {
      for (let x = 0; x < 5; x++) if (row & (16 >> x)) voxels.push([x - 2, y - 3, z])
    })
  return voxels
}
function components(f, l, positions, glyphs, phase) {
  const leftValues = [],
    rightValues = [],
    indexL = new Map(),
    indexR = new Map(),
    anchor = f.allocate()
  const base = range(charset.length).map((i) => fontCells(charset[i]))
  const placed = [],
    contracts = []
  const assign = (a, m, value) => {
    const key = '' + value
    if (!m.has(key)) {
      m.set(key, a.length)
      a.push(value)
    }
    return m.get(key)
  }
  // The pair u + v gives the original point. A shear followed by its
  // inverse decorrelates the particles once the principal axis is bent.
  positions.forEach((line, j) =>
    line.forEach((owner, i) => {
      const size = sizes[j],
        dx = (i * 2 - j) * 3 * size
      const map = new Map()
      for (const [k, g] of glyphs.entries()) {
        const id = f.allocate()
        map.set(g, id)
        const cells = base[k].map(([col, row, layer]) => {
          const y = row * size,
            z = round(layer * size * 0.68)
          const shear = round(0.58 * y + 1.47 * z)
          const a = assign(leftValues, indexL, dx + col * size + shear)
          const b = assign(rightValues, indexR, [-shear, y, z, 3 * j + layer + 1])
          return [a, b]
        })
        placed.push([id, cells])
      }
      contracts.push(l.rule([glyphs], [[0, l.single(map)]], [owner, phase]))
    }),
  )
  l.run(l.add(6, contracts))
  const spacer = f.allocate(),
    nil = f.allocate()
  l.run(l.single(new Map(positions.flatMap((row) => row.map((g, i) => [g, i ? nil : f.end])))))
  l.run(l.multiple(new Map(phase.map((t) => [t, [t, spacer]]))))
  const xs = leftValues.map(() => f.allocate()),
    ys = rightValues.map(() => f.allocate())
  const records = placed.map(([id, cells]) => [id, cells.flatMap(([x, y]) => [xs[x], anchor, ys[y]])])
  const cuts = []
  for (let i = 0; i < records.length; i += 142)
    cuts.push(...l.items[l.multiple(new Map(records.slice(i, i + 142)))].parts)
  l.run(l.add(2, cuts))
  // A single pulse per source letter distributes a camera state to its
  // points. No arithmetic is necessary here.
  const spreads = phase.map((t) => l.single(new Map([[anchor, t]])))
  const spread = l.add(5, [indexed(l, phase[0], spreads, 3)])
  l.run(l.chain([phase], [[0, spread]]))
  return { xs, ys, leftValues, rightValues, base }
}
function dots(f, l, phase, part) {
  const raw = inkSet(f)
  const sheets = new Map(f.images)
  const groups = sizes.length * 3
  // Every time class uses aliases to the same set of circular outlines.
  const dot = range(frames * groups).map((i) => {
    const t = Math.floor(i / groups),
      slot = i % groups,
      layer = slot % 3
    const size = sizes[Math.floor(slot / 3)]
    const u = fold(t)
    const r = clamp(round(0.602 * ((1 - u) * size + u * Math.min(6, size))), 1, 16)
    const light = clamp(round(1 + layer * 2 + 2 * sin(t * 2 - layer * 12)), 0, 8)
    const ink = raw[(layer * 9 + light) * 16 + r - 1]
    const g = f.allocate(f.glyphs[ink].rects)
    f.images.push([g, sheets.get(ink)])
    return g
  })
  l.run(
    l.add(
      6,
      range(groups).map((j) => {
        const id = l.single(new Map(phase.map((v, k) => [v, dot[k * groups + j]])))
        const accept = part.ys.filter((g, i) => part.rightValues[i][3] === j)
        return l.rule([phase], [[0, id]], [part.xs], [accept])
      }),
    ),
  )
  return { dot, groups }
}
// The only nonlinear deformation is a one-dimensional bend, parameterized
// by the principal axis u. The unbent path is an orthographic projection.
// The second component participates in the same camera matrix.
function component(t, input, left, mode = 0) {
  const plain = mode === 1
  let u = plain ? 0 : fold(t)
  let x = left ? input : input[0],
    y = left ? 0 : input[1],
    z = left ? 0 : input[2]
  if (left) {
    let a, b, c
    if (mode === 2) {
      const theta = x * 97.79 + t * 2,
        lat = clamp(x / 142, -1, 1)
      const radius = 76 * Math.sqrt(1 - lat * lat)
      a = radius * cos(theta)
      b = 76 * lat
      c = radius * sin(theta)
    } else if (mode === 3) {
      const theta = x * 2.8 - t * 3
      a = 0.82 * x
      b = 43 * cos(theta)
      c = 43 * sin(theta)
    } else {
      const theta = round(1.06 * x) + t
      const rad = 58 + 22 * cos(3 * theta)
      a = rad * cos(2 * theta)
      b = rad * sin(2 * theta)
      c = 31 * sin(3 * theta)
    }
    x += (a - x) * u
    y += b * u
    z += c * u
  } else {
    const a = 1 - (mode === 2 ? 0.86 : 0.8) * u
    x *= a
    y *= a
    z *= a
  }
  const yaw = plain ? t + 10 : 10 * cos(t) + 20 * sin(t) + u * (mode === 3 ? 7 : 16) * sin(t * 2)
  const pitch = plain ? -5 + 5 * sin(t) : -12 * cos(2 * t) - u * (mode === 3 ? 2 : 38)
  const roll = plain ? -2 + 2 * cos(t) : -3 + 5 * sin(t) + u * (mode === 3 ? 3 : 32) * cos(t)
  const x1 = x * cos(yaw) + z * sin(yaw),
    z1 = z * cos(yaw) - x * sin(yaw)
  const y1 = y * cos(pitch) - z1 * sin(pitch)
  const magnify = plain ? 1.12 : 1.205 - 0.066 * u
  return [
    round(magnify * (x1 * cos(roll) - y1 * sin(roll)) * 5),
    round(magnify * (x1 * sin(roll) + y1 * cos(roll)) * 5),
  ]
}

// OpenType PairPos Format 2. The first set adjusts the right-hand glyph,
// the second set adjusts the left. Both add to the same physical position.
function pair(part, dots, left, mode = 0) {
  const { dot, groups } = dots,
    base = dot[0]
  const markers = left ? part.xs : part.ys
  const values = left ? part.leftValues : part.rightValues
  const stride = left ? frames : markers.length
  const rows = left ? markers.length : frames
  const pieces = [],
    size = Math.floor(14600 / (stride + 1))
  function stateClass(b, start, n) {
    b.words([2, n])
    for (let i = 0; i < n; i++) {
      const g = base + (start + i) * groups
      b.words([g, g + groups - 1, i + 1])
    }
  }
  for (let start = 0; start < rows; start += size) {
    const n = Math.min(size, rows - start)
    const b = new Bytes()
    b.u16(2)
    const cov = b.ref16()
    b.words(left ? [0, 3] : [3, 0])
    const a = b.ref16(),
      d = b.ref16()
    b.words([n + 1, stride + 1]).zero((stride + 1) * 4)
    for (let i = 0; i < n; i++) {
      b.zero(4)
      for (let j = 0; j < stride; j++) {
        const t = left ? j : i + start,
          source = values[left ? i + start : j]
        const [x, y] = component(t, source, left)
        if (mode) {
          const [x1, y1] = component(t, source, left, mode)
          b.words([x1 - x, y - y1])
        } else b.words([x - (left ? width * 2.5 : 0), -y - (left ? height * 2.5 : 0)])
      }
    }
    b.set16(a, b.length)
    if (left) b.words([1, markers[start], n, ...range(n, 1)])
    else stateClass(b, start, n)
    b.set16(d, b.length)
    if (left) stateClass(b, 0, frames)
    else b.words([1, markers[0], markers.length, ...range(markers.length, 1)])
    const g = left ? markers[start] : base + start * groups,
      w = left ? n : n * groups
    b.set16(cov, b.length).words([2, 1, g, g + w - 1, 0])
    invariant(b.length < 65536, 'GPOS chunk')
    pieces.push(b.finish())
  }
  return pieces
}
function position(part, dots) {
  const gp = new Layout()
  for (const side of [true, false]) gp.run(gp.add(2, pair(part, dots, side)))
  for (const [k, tag] of ['ss01', 'ss02', 'ss12'].entries())
    gp.styles.push([tag, [true, false].map((side) => gp.add(2, pair(part, dots, side, k + 1)))])
  return gp.build('kern', true)
}
export function compileOrbit() {
  const f = new Typeface('Orbit', width, height),
    l = new Layout(),
    slot = f.allocate()
  const glyphs = [...charset].map((ch) => {
    const id = f.allocate()
    for (const k of [ch, ch.toLowerCase()]) f.chars.set(k.charCodeAt(0), id)
    return id
  })
  const phase = clock(f, l, glyphs, slot)
  const positions = typeset(f, l, phase, slot, glyphs)
  const part = components(f, l, positions, glyphs, phase)
  const { dot, groups } = dots(f, l, phase, part)
  const gp = position(part, { dot, groups })
  const bytes = withPalettes(f, f.write(l.build(), gp))
  const stats = {
    bytes: bytes.length,
    ops: l.items.length,
    tables: f.sizes,
    passes: l.main.length,
    glyphs: f.glyphs.length,
  }
  const meta = {
    dots: dot,
    cells: Object.fromEntries([...charset].map((ch, i) => [ch, part.base[i]])),
    first: part.xs[0],
    last: part.ys[0],
    L: part.leftValues,
    R: part.rightValues,
    groups,
  }
  return { bytes, stats, meta }
}
