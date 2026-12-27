// The cut is a second target for Slipstream. Its input is exactly the
// same playable text. The build never loads the flight, mesh or command tape.
import fs from 'node:fs'
import { Program } from '../glyph/logic.mjs'
import { Typeface } from '../glyph/ttf.mjs'
import { label } from '../glyph/pictures.mjs'
import { Machine } from '../glyph/machine.mjs'
import { makeClock } from '../glyph/playhead.mjs'
import { range } from '../glyph/binary.mjs'
import { Device, Kernel, seq, clamp } from './ops.mjs'
import { race } from './course.mjs'
import { renderFlight } from './flight.mjs'

const reveal = 396,
  last = 512,
  rows = 9,
  cols = 53,
  visible = rows * cols,
  cut = 459
const paper = '#fff2cf',
  ink = '#101329',
  dim = '#646887',
  line = '#2b3053',
  orange = '#ff6038',
  cyan = '#6ff7e5',
  gold = '#ffcb52',
  blue = '#99afff'
const move = (a, x, y) => a.map(([xx, yy, ...rest]) => [x + xx, y + yy, ...rest])
const text = (x, y, t, color = paper, q = 1) => move(label(t, color, q), x, y)
const center = (y, t, col = paper, q = 1) =>
  text(Math.round((384 - (t.length * 6 - 1) * q) / 2), y, t, col, q)
const lower = {
  x: [0, 0, 17, 10, 4, 10, 17],
  a: [0, 0, 14, 1, 15, 17, 15],
  d: [1, 1, 15, 17, 17, 17, 15],
  w: [0, 0, 17, 17, 21, 21, 10],
  s: [0, 0, 15, 16, 14, 1, 30],
  q: [0, 0, 14, 17, 17, 15, 1],
  e: [0, 0, 14, 17, 31, 16, 15],
  z: [0, 0, 31, 2, 4, 8, 31],
  c: [0, 0, 15, 16, 16, 16, 15],
  b: [16, 16, 30, 17, 17, 17, 30],
}
function letter(char, y) {
  if (!lower[char])
    return text(0, y, char, /[0-9]/.test(char) ? paper : 'XYZ'.includes(char) ? cyan : gold)
  const ink = char === 'x' ? orange : char === 'b' ? blue : cyan
  return lower[char].flatMap((row, i) =>
    range(5)
      .filter((j) => row & (16 >> j))
      .map((j) => [j, y + i, 1, 1, ink]),
  )
}
function graphics(f) {
  const plate = f.picture([
    [0, 0, 384, 216, ink],
    [0, 0, 384, 2, orange],
    [15, 31, 354, 1, line],
    [15, 177, 354, 1, line],
    [17, 14, 7, 7, orange],
    ...text(32, 14, 'SLIPSTREAM.TXT'),
    ...text(285, 14, '8018 CHARS', paper),
    ...text(353, 14, '01', orange),
    ...text(17, 192, 'ONE LINE OF TEXT', paper),
    ...text(278, 192, 'TRUETYPE', dim),
    [336, 189, 32, 13, cyan],
    ...text(341, 192, '.TTF', '#10132a'),
  ])
  const labels = ['PILOT INPUT', '3D GEOMETRY'].map((t) =>
    f.picture([
      ...center(14, t, cyan),
      ...range(rows).flatMap((i) => text(16, 49 + 13 * i, String(i + 1).padStart(2, '0'), dim)),
      ...range(rows).map((i) => [356, 52 + 13 * i, 5, 1, line]),
    ]),
  )
  const caret = f.picture([[32, 48, 1, 9, orange]])
  const tab = f.picture([
    [33, 45, 321, 1, orange],
    [33, 43, 1, 5, orange],
    [353, 43, 1, 5, orange],
  ])
  const clean = f.picture([
    [0, 0, 384, 216, ink],
    [0, 0, 384, 2, orange],
    [17, 14, 7, 7, orange],
    ...text(32, 14, 'SLIPSTREAMCUT.TTF'),
    ...text(312, 14, '16 FPS', dim),
    ...text(353, 14, '02', orange),
    [15, 31, 354, 1, line],
    [15, 177, 354, 1, line],
    ...center(190, 'GLYPHS.MAXBRIDGLAND.COM', paper, 2),
  ])
  const a = f.picture(center(55, 'IT WAS ALL', paper, 4))
  const b = [...'ONE FONT.'].map((s, i) =>
    s === ' ' ? null : f.picture(text(33 + 36 * i, 101, s, orange, 6)),
  )
  const block = range(b.length).map((i) => f.picture([[33 + 36 * i, 101, 29, 42, cyan]]))
  const shader = range(6).map((i) =>
    f.picture([[0, 0, 384, 216, [ink, '#242953', '#5b6088', '#9493af', '#d9cdbe', paper][i]]]),
  )
  const stripes = range(rows).map((i) => f.picture([[33, 48 + i * 13, 319, 9, orange]]))
  return (n) => {
    if (n < cut) {
      const res = [plate, labels[n < 427 ? 0 : 1]]
      if (n < 398) res.push(...stripes.slice((n - reveal) * 4))
      if (n >= 398 && n <= 413 && n % 12 < 7) res.push(caret)
      if (n >= 440) res.push(tab)
      return res
    }
    if (n < cut + 6) return [shader[[5, 4, 2, 1, 0, 0][n - cut]]]
    const res = [clean]
    if (n >= 466) res.push(a)
    if (n >= 471) {
      const count = Math.min(9, n - 471)
      res.push(...b.slice(0, count).filter(Boolean))
      if (count < 9) res.push(block[count])
    }
    return res
  }
}
// Divert the raw, original tape *before* a movement or triangle can be
// consumed. Only the output glyphs differ. The input stays a single run.
function credits(c, live) {
  const { vm, f, l, d, env } = c
  const chars = [...('x' + Object.keys(race.keys).join('') + 'TXYZIJKC0123456789H')]
  const ids = chars.map((ch) => {
    const code = ch.charCodeAt(0)
    if (!f.chars.has(code)) f.chars.set(code, f.allocate())
    return f.chars.get(code)
  })
  const tokens = chars.map(() => f.allocate())
  const pen = f.allocate([], f.advance),
    blank = f.allocate()
  const gates = new Map(),
    titles = new Map(),
    dispatch = []
  const draw = graphics(f)
  for (const n of seq(reveal, last)) {
    const u = clamp((n - 413) / 27, 0, 1)
    const scroll = n >= cut ? null : -Math.round(385 * u * u * (3 - 2 * u))
    if (!gates.has(scroll)) gates.set(scroll, f.allocate())
    const key = live[n]
    const redirect = l.single(new Map([[f.end, gates.get(scroll)]]))
    dispatch.push(l.rule([key, ...vm.numbersToGlyphs(env.initial), f.end], [[vm.n + 1, redirect]]))
    titles.set(key, draw(n))
  }
  l.run(l.add(6, dispatch))
  l.run(l.multiple(titles))
  // A start marker propagates to the right through the actual character
  // stream. The unselected tail remains as invisible token glyphs.
  const tag = l.single(new Map(ids.map((g, i) => [g, tokens[i]])))
  l.run(l.chain([ids], [[0, tag]], [[...gates.values(), ...tokens]]))
  l.run(l.multiple(new Map(tokens.map((t) => [t, [blank, t]]))))
  l.run(
    l.multiple(
      new Map(
        [...gates].map(([offset, g]) => [g, offset === null ? [pen] : [pen, d.g(offset), tokens[0]]]),
      ),
    ),
  )
  const possible = d.r.slice(0, visible - 1 - d.min)
  const k = new Kernel(d, [possible, tokens, blank])
  k.run(2, l.single(new Map([[blank, d.g(1)]]))).add(0, 2)
  l.run(l.chain([possible], [[0, k.finish(false)]]))
  const anchors = (c.revealAnchors = range(cols).map((i) => [f.allocate(), 34 + 6 * i]))
  const locate = l.single(new Map(range(visible).map((i) => [d.g(i), anchors[i % cols][0]])))
  c.raw = []
  l.run(
    l.add(
      6,
      range(rows).map((i) => {
        const codes = new Map(chars.map((ch, j) => [tokens[j], f.picture(letter(ch, 49 + i * 13))]))
        c.raw.push(Object.fromEntries(chars.map((ch, j) => [codes.get(tokens[j]), ch])))
        const type = l.single(codes)
        return l.rule(
          [range(cols, i * cols).map((v) => d.g(v)), tokens],
          [
            [1, type],
            [0, locate],
          ],
        )
      }),
    ),
  )
}
// Same tick loop as the regular virtual machine, with the optional
// typography pass inserted between the input clock and the first tick.
function compile() {
  const p = { ...race, title: 'Slipstream Cut', playhead: last + 1 }
  const env = new Program(p),
    f = new Typeface(p.title, p.width, p.height)
  const vm = new Machine(env, f),
    l = vm.layout
  const init = [vm.head, ...vm.numbersToGlyphs(env.initial), f.end]
  l.run(l.multiple(new Map([[vm.seed, init]])))
  const clock = makeClock(f, l, vm.head, p.playhead)
  const d = new Device(f, l),
    c = { vm, f, d, l, env, project: p }
  credits(c, clock.live)
  const file = [clock.live, ...env.vars.map(() => vm.all), f.end, vm.keys]
  const ops = vm.statements(env.tick)
  vm.depth = 2 + Math.max(1, ...ops.map((o) => o.depth))
  const apply = ops.map((o) => [o.index + 1, o.id])
  const consume = l.consume(f.end, vm.keys)
  apply.push([0, clock.decrement], [vm.n + 1, consume])
  const tick = l.chain(file, apply)
  l.run(l.chain([clock.live], [[0, tick]], [], file.slice(1)))
  l.run(clock.reset())
  l.run(l.chain([f.end], [[0, consume]], [], [vm.keys]))
  const out = renderFlight(c)
  out.meta.raw = c.raw
  return out
}
const { bytes, meta, stats } = compile()
fs.mkdirSync('mesh/out', { recursive: true })
fs.writeFileSync('mesh/out/SlipstreamCut.ttf', bytes)
fs.writeFileSync('mesh/out/SlipstreamCut.json', JSON.stringify({ meta, stats }))
console.log(stats)
