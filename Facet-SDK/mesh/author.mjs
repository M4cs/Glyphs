// Parser-free, local authoring API. Inputs are data. This module never
// evaluates source text supplied by a page or file.
import { compileMesh, camera, palettes } from './engine.mjs'
import { compileFlight } from './flight.mjs'
import { course, race, frames } from './course.mjs'
import { path } from './route.mjs'
import { Program } from '../glyph/logic.mjs'
import { invariant } from '../glyph/binary.mjs'

const lights = [
  [-0.48, -0.65, -0.59],
  [0.87, -0.24, -0.42],
  [0.05, 0.8, -0.59],
  [-0.55, -0.58, 0.6],
]
function tint(hex, id) {
  if (!id) return hex
  let [r, g, b] = [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16))
  const v = 0.3 * r + 0.58 * g + 0.12 * b
  const triplet = id === 1 ? [g, b, r] : id === 2 ? [b, r, g] : [v * 0.66, v * 1.09, v * 1.12]
  return '#' + triplet.map((n) => Math.min(255, Math.round(n)).toString(16).padStart(2, '0')).join('')
}
function cameraFont({ name, focal, light, theme }) {
  invariant(Number.isInteger(focal) && focal >= 134 && focal <= 254, 'Focal length out of range.')
  invariant(
    Number.isInteger(light) && lights[light] && Number.isInteger(theme) && theme >= 0 && theme <= 3,
    'Unknown look.',
  )
  return compileMesh(
    { ...camera, title: name, focal, light: lights[light] },
    palettes.map((row) => row.map((c) => tint(c, theme))),
  )
}
function flightFont({ name, route }) {
  invariant(
    Array.isArray(route) &&
      route.length === 12 &&
      route.every(
        (row) =>
          Array.isArray(row) &&
          row.length === 2 &&
          row.every((n, k) => Number.isInteger(n) && Math.abs(n) <= (k ? 8 : 17)),
      ),
    'Use 12 gate positions inside the marked grid.',
  )
  const before = course.slice()
  course.splice(0, course.length, ...route)
  try {
    const code = race.code
      .replace(/lineX = \[[^\]]+\]/, 'lineX = [' + course.map((v) => v[0]) + ']')
      .replace(/lineY = \[[^\]]+\]/, 'lineY = [' + course.map((v) => v[1]) + ']')
    const solution = path(
      route.map(([x, y]) => [Math.max(-16, Math.min(16, x)), y]),
      frames,
    )
    const program = new Program({ ...race, code })
    const result = program.play(solution)
    invariant(
      result[program.ids.get('score')] === 60 && result[program.ids.get('status')] === 1,
      'The new course could not be solved cleanly.',
    )
    return { ...compileFlight({ title: name, code }), solution }
  } finally {
    course.splice(0, course.length, ...before)
  }
}
export function buildCustom(config) {
  invariant(
    typeof config.name === 'string' && /^[A-Za-z][A-Za-z0-9 -]{0,30}$/.test(config.name),
    'Start with a letter. Use at most 31 letters, numbers, spaces or hyphens.',
  )
  invariant(['lab', 'fly'].includes(config.mode), 'Unknown font type.')
  return config.mode === 'lab' ? cameraFont(config) : flightFont(config)
}
