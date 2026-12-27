// Model-space geometry for the course. Generated only AFTER the .ttf.
// C = 14 * moving coordinate system + material in the shared palette.
import { sculpture, top, front, right, left, add } from './sculpt.mjs'
import { encode } from './text.mjs'
export function circuit() {
  const { faces, tri, quad, shell } = sculpture()
  const craft = () => {
    const tip = [0, 0, 24],
      ridge = [0, -6, 3],
      topRear = [0, -4, -10],
      floor = [0, 3, -10]
    for (const s of [-1, 1]) {
      const v = (x, y, z) => [s * x, y, z]
      const side = v(1, -0.5, -0.7),
        up = v(0, -1, -0.5)
      const chin = v(5, 1, 4),
        back = v(6, 1, -10),
        canopy = v(4, -3, -2)
      const root = v(3, 0, 11),
        elbow = v(16, 0, -3),
        end = v(23, -2, -12)
      const trim = v(17, -1, -12),
        heel = v(7, 2, -10)
      tri(tip, ridge, chin, 0, up)
      tri(ridge, chin, canopy, 3, side)
      tri(ridge, canopy, topRear, 3, up)
      tri(canopy, topRear, back, 1, up)
      tri(canopy, back, chin, 0, side)
      tri(topRear, floor, back, 5, front)
      tri([0, -2, -11], [0, 1, -11], v(4, 0, -11), 2, front)
      tri(root, chin, elbow, 0, up)
      tri(chin, elbow, back, 0, up)
      tri(back, elbow, trim, 2, up)
      tri(heel, back, trim, 1, front)
      tri(elbow, trim, end, 2, top)
      tri(trim, end, v(22, -6, -12), 0, front)
      // Rear-facing nacelle and the four glowing faces of its plume.
      const loop = [v(7, -3, -10), v(11, 1, -10), v(7, 4, -10), v(4, 1, -10)]
      shell(loop, v(7, 1, 7), [4, 1, 1, 0], v(7, 1, -6))
      shell(loop, v(7, 1, -18), [3, 11, 3, 11], v(7, 1, -9))
      // Fins tilt outwards. The inward-facing side stays visible at roll.
      const tail = v(7, -2, -3),
        post = v(9, -1, -11),
        point = v(12, -11, -12)
      tri(tail, post, point, 2, v(-0.7, -0.3, -1))
      tri(tail, post, point, 1, v(0.7, 0.3, 1))
    }
  }
  const hoop = (g) => {
    const coord = (i, r, z = 0) => {
      const a = ((0.5 + i) * Math.PI) / 4
      return [Math.round(Math.sin(a) * r), -Math.round(Math.cos(a) * r), z]
    }
    const copper = g === 1,
      group = 14 * g
    for (let i = 0; i < 8; i++) {
      const a = coord(i, 28),
        b = coord(i + 1, 28),
        c = coord(i + 1, 23, 1),
        d = coord(i, 23, 1)
      const paint = copper ? [2, 9, 2, 9, 2, 9, 2, 9][i] : 3
      quad(a, b, c, d, group + paint, group + (copper ? 12 : 11), front)
      if (i % 2 === 1) {
        tri(
          coord(i + 0.25, 29, -1),
          coord(i + 0.75, 29, -1),
          coord(i + 0.5, 36, -1),
          group + (copper ? 12 : 11),
          front,
        )
      }
    }
  }
  const track = (g, lo, hi) => {
    const m = 14 * g
    for (const s of [-1, 1]) {
      const p = (x, z, y = 52) => [s * x, y, z]
      quad(p(0, lo), p(65, lo), p(65, hi), p(0, hi), m + 13, m + 13, top)
      quad(p(65, lo), p(68, lo), p(68, hi), p(65, hi), m + 3, m + 3, top)
      quad(p(68, lo), p(73, lo), p(73, hi), p(68, hi), m + 1, m + 1, top)
    }
  }
  const pylons = (g) => {
    const m = 14 * g
    for (const s of [-1, 1]) {
      const v = (x, y, z = 0) => [s * x, y, z]
      const a = v(81, 52),
        b = v(67, 52),
        c = v(86, -15),
        d = v(93, -20)
      quad(a, b, c, d, m + 1, m + 4, front)
      tri(c, b, v(72, 52, 6), m + 11, v(-1, -0.5, 0))
      tri(c, d, v(91, -25), m + 6, front)
    }
  }
  const marker = (g) => {
    const material = 14 * g
    quad([-65, 52, -1], [65, 52, -1], [65, 52, 1], [-65, 52, 1], material + 5, material + 5, top)
    for (const s of [-1, 1]) {
      const m = 14 * g
      quad([s * 49, 51, -11], [s * 53, 51, -11], [s * 53, 51, 11], [s * 49, 51, 11], m + 11, m + 3, top)
    }
  }
  track(6, -94, 94)
  track(5, -92, 92)
  for (let i = 7; i <= 9; i++) marker(i)
  pylons(4)
  hoop(2)
  pylons(3)
  hoop(1)
  craft()
  return encode(faces) + 'H'
}
