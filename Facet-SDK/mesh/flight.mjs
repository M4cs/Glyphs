// A tiny vertex and material stage built with the same GSUB operations
// as the generic camera. All decisions here compile to font lookups.
import { Kernel, condition, seq } from './ops.mjs'
import { course, race } from './course.mjs'
import { core, project } from './project.mjs'
import { raster } from './raster.mjs'
import { palettes } from './engine.mjs'
import { installHUD } from './sky.mjs'

export const streams = [
  'phase',
  'phase',
  'tilt',
  'tilt',
  'bank',
  'bank',
  'phase',
  'px',
  'py',
  'gate',
  'gate',
  'gate',
  'hp',
  'score',
  'status',
  'flash',
]
const guard = (k, idx, values, fn) => {
  const b = new Kernel(k.d, k.pattern)
  fn(b)
  condition(k, new Map([[idx, values.map((v) => k.d.g(v))]]), b.ops)
}
function transform(k, mat) {
  const d = k.d
  const set = (t, i, v) =>
    t.run(
      i,
      d.fn('fixed' + v, () => v),
    )
  const zero = (t, first, last) => {
    for (let i = first; i <= last; i++) t.clear(i)
  }
  // A material number encodes one of the moving coordinate systems.
  // 0 = aircraft, 1/2 = gates, 3/4 = pylons, 5/6 = track, 7–9 = lane markers.
  for (let group = 0; group <= 9; group++)
    guard(k, mat, seq(group * 14, group * 14 + 13), (t) => {
      const shader = (i, label, fn) =>
        t.run(
          i,
          d.fn(
            'object' + group + '-' + label,
            fn,
            i === mat ? group * 14 : 0,
            i === mat ? group * 14 + 13 : 31,
          ),
        )
      const next = group === 2
      const hoop = group === 1 || next
      if (group === 0) {
        // Fuel plume vertices oscillate in model space with the game clock.
        const thrust = d.arithmetic(
          'engine',
          0,
          31,
          (phase, z) => (z === -18 ? z - 5 - ((phase * 7) % 6) : z),
          -18,
          -18,
        )
        for (let v = 0; v < 3; v++) t.op(thrust, 1, streams.length + 3 + 9 * v)
        zero(t, 1, 2)
        for (const i of [3, 4])
          t.run(
            i,
            d.fn('chase', (v) => 14 + v, -8, 8),
          )
        for (const i of [5, 6])
          t.run(
            i,
            d.fn('bank', (v) => (v + 256) % 256, -20, 20),
          )
        set(t, 7, 96)
        t.clear(10)
        set(t, 11, 19)
      } else {
        zero(t, 3, 6)
        if (hoop) {
          // Identical spin phase as a distant hoop becomes the near one.
          const rotor = d.fn('rotor', (n) => (n * 2) % 64, 0, 31)
          t.run(1, rotor).add(1, 5).add(1, 6)
          const target = (axis) => (n) =>
            3 * course[Math.min(course.length - 1, Math.max(0, n + (next ? 1 : 0)))][axis] + 19 * axis
          shader(10, 'gateX', target(0))
          shader(11, 'gateY', target(1))
          if (next) {
            guard(t, 12, [course.length - 1], (u) => {
              for (let a = 0; a < 3; a++) zero(u, streams.length + 1 + 9 * a, streams.length + 3 + 9 * a)
            })
          }
        } else zero(t, 10, 11)
        zero(t, 1, 2)
        t.run(
          8,
          d.fn('follow', (x) => -2 * x, -23, 23),
        ).run(
          9,
          d.fn('follow', (x) => -2 * x, -23, 23),
        )
        if (group <= 4) shader(7, 'z', (p) => (group % 2 === 0 ? 426 : 234) - 6 * p)
        else if (group <= 6) set(t, 7, group === 5 ? 160 : 346)
        else shader(7, 'z', (p) => 242 - 6 * ((p + 8 * (group - 7) + 8) % 32))
        shader(mat, 'color', (v) => v - group * 14)
        if (group === 1) {
          const pulse = d.arithmetic(
            'feedback',
            -8,
            17,
            (flash, color) => (flash === 0 ? color : flash < 0 ? 6 : flash === 17 ? 8 : 3),
            0,
            13,
          )
          t.op(pulse, 16, mat)
        }
      }
      set(t, 12, group)
      t.add(8, 10).add(9, 11)
      const twice = d.fn('translate', (v) => v * 2, -152, 152)
      t.run(10, twice).run(11, twice)
    })
}
function layer(k, mat) {
  // The ground and painted lane markers underlie all flying objects.
  // Reserve the last 3 depth bins for these coplanar triangle strips.
  const depth = k.d.arithmetic('layer', 5, 9, (g, z) => (g === 6 ? 510 : g === 5 ? 509 : 508), 0, 511)
  k.op(depth, 12, mat + 9)
}
export function compileFlight(config = {}) {
  return renderFlight(core({ ...race, ...config }))
}
export function renderFlight(c) {
  const rec = project(c, {
    fields: streams,
    translate: true,
    layer,
    setup: transform,
    after: (s) => installHUD(c, s),
  })
  const colors = palettes.map((row, i) => (i === 13 ? ['#1d2350'] : row))
  return raster(c, rec, colors, race.debug)
}
