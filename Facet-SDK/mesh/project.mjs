import { sceneRows } from './format.mjs'
import { Device, round, shorten, clamp } from './ops.mjs'
import { range } from '../glyph/binary.mjs'
import { Program } from '../glyph/logic.mjs'
import { Typeface } from '../glyph/ttf.mjs'
import { Machine } from '../glyph/machine.mjs'

const trig = (v) => (v * 2 * Math.PI) / 256
const sine = (v) => round(128 * Math.sin(trig(v)))
const cosine = (v) => round(128 * Math.cos(trig(v)))
export { normal } from './text.mjs'
function trigs(k) {
  const d = k.d
  for (const [i, fn] of [cosine, sine].entries()) {
    const id = d.fn('trig' + i, fn, 0, 255)
    for (const x of [1, 3, 5]) k.run(x + i, id)
  }
}
function rotate(k, i) {
  // x,z,y and six temporary values. Rotate about Y, X and Z in turn.
  const [x, y, z, z1, x1, z2, y2, x3, y3] = range(9, i)
  k.add(x, z1).add(z, x1)
  k.group(2, [
    [k.d.mul, z1],
    [k.d.mul, x1],
  ])
  k.group(1, [
    [k.d.mul, x],
    [k.d.mul, z],
  ])
  k.neg(x1).add(x, x1).add(z, z1)
  k.add(y, z2).add(z1, y2)
  k.group(4, [
    [k.d.mul, z2],
    [k.d.mul, y2],
  ])
  k.group(3, [
    [k.d.mul, y],
    [k.d.mul, z1],
  ])
  k.neg(y2).add(y, y2).add(z1, z2)
  k.add(x1, y3).add(y2, x3)
  k.group(6, [
    [k.d.mul, x3],
    [k.d.mul, y3],
  ])
  k.group(5, [
    [k.d.mul, x1],
    [k.d.mul, y2],
  ])
  k.neg(x3).add(x1, x3).add(y2, y3)
  return [x3, y3, z2]
}
export function core(p) {
  const env = new Program(p),
    f = new Typeface(p.title, p.width, p.height)
  const vm = new Machine(env, f)
  vm.emit()
  const d = new Device(f, vm.layout)
  return { env, vm, d, f, l: d.l, project: p }
}
export function project(c, stage = {}) {
  const { f, l, d, vm, project: p } = c
  const fields = stage.fields || ['yaw', 'yaw', 'pitch', 'pitch', 'roll', 'roll', 'depth']
  const end = f.allocate()
  const mark = sceneRows(d, vm, fields, end, stage.after)
  const mat = fields.length + 37
  const k = d.rows(mark, mat + 9, [end])
  if (stage.setup) stage.setup(k, mat)
  trigs(k)
  const units = p.precision || 1
  const scale = d.fn('double', (v) => v * units, -128, 127)
  const halve = d.fn('halve', (v) => round(v / units))
  const limit = stage.translate ? 511 : 305
  const divide = d.arithmetic(
    'project',
    32,
    511,
    (z, x) => clamp(round((p.focal * x) / (z * units)), -240, 240),
    -limit,
    limit,
  )
  for (let j = 0; j < 4; j++) {
    const base = 1 + fields.length + j * 9
    if (j < 3 && units !== 1)
      k.run(base, scale)
        .run(base + 1, scale)
        .run(base + 2, scale)
    const [x, y, z] = rotate(k, base)
    if (j < 3) {
      if (units !== 1) k.run(z, halve)
      if (stage.translate) k.add(10, x).add(11, y)
      k.add(z, mat + 9)
      k.add(7, z).group(z, [
        [divide, x],
        [divide, y],
      ])
      k.add(x, mat + 1 + j * 2).add(y, mat + 2 + j * 2)
    } else {
      // View-space normal and directional light.
      const [lx, ly, lz] = p.light || [-0.48, -0.65, -0.59]
      k.run(
        x,
        d.fn('lamp-x', (v) => round(v * lx)),
      )
      k.run(
        y,
        d.fn('lamp-y', (v) => round(v * ly)),
      )
      k.run(
        z,
        d.fn('lamp-z', (v) => round(v * lz)),
      )
      k.add(x, mat + 7)
        .add(y, mat + 7)
        .add(z, mat + 7)
        .add(mat, mat + 8)
    }
  }
  k.run(
    mat + 9,
    d.fn('depth', (z) => round(z / 3)),
  )
  if (stage.translate) k.add(7, mat + 9)
  if (stage.layer) stage.layer(k, mat)
  const next = shorten(k, mat, f.allocate())
  return { start: next, end, length: 9 }
}
export function finish(c, gpos, meta = {}) {
  // Alternative playhead for text engines that reinitialize the font for
  // each new variation. ss03 enables the counter, ss04 onward set its bits.
  const clock = c.l.clock
  if (clock)
    [clock.start, ...clock.bits].forEach((id, i) =>
      c.l.styles.push(['ss' + String(3 + i).padStart(2, '0'), [id]]),
    )
  const gsub = c.l.build(),
    bytes = c.f.write(gsub, gpos)
  const { f, d, vm, l } = c
  return {
    bytes,
    stats: {
      bytes: bytes.length,
      ops: l.items.length,
      tables: f.sizes,
      passes: l.main.length,
      glyphs: f.glyphs.length,
    },
    meta: {
      seed: vm.head,
      screen: f.end,
      advance: f.advance,
      scale: f.scale,
      num: Object.fromEntries([...vm.num].map(([n, g]) => [g, n])),
      base: d.g(0),
      regs: vm.env.vars.map((v) => v.name),
      ...meta,
    },
  }
}
