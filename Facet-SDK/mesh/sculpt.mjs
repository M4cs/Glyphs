// Pencil-and-paper modelling in a right-handed camera coordinate system.
// X right, Y down, +Z away from the eye. These helpers only make triangles.
import { normal, encode } from './text.mjs'
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
export const add = (a, b) => a.map((x, i) => x + b[i])
export const sub = (a, b) => a.map((x, i) => x - b[i])
export const mid = (a, b, p = 0.5) => a.map((x, i) => Math.round(x + (b[i] - x) * p))
const center = [0, 0, 0]
export const top = [0, -1, 0],
  bottom = [0, 1, 0],
  right = [1, 0, 0],
  left = [-1, 0, 0],
  front = [0, 0, -1],
  rear = [0, 0, 1]
export function sculpture() {
  const faces = []
  function tri(a, b, c, material = 0, towards = null) {
    const points = [a, b, c].map((v) => v.map(Math.round))
    let direction = normal(points)
    if (dot(direction, towards || a) < 0) {
      ;[points[1], points[2]] = [points[2], points[1]]
      direction = direction.map((x) => -x)
    }
    const face = { points, normal: direction, material }
    faces.push(face)
    return face
  }
  const quad = (a, b, c, d, m, n = m, dir = null) => {
    tri(a, b, c, m, dir)
    tri(c, d, a, n, dir)
  }
  function shell(poles, sides, material, inside = center) {
    for (let i = 0; i < poles.length; i++)
      tri(
        poles[i],
        poles[(i + 1) % poles.length],
        sides,
        Array.isArray(material) ? material[i] : material,
        sub(poles[i], inside),
      )
  }
  const oct = (o, [x, y, z], m) => {
    const loop = [
      [x, 0, 0],
      [0, 0, z],
      [-x, 0, 0],
      [0, 0, -z],
    ].map((v) => add(v, o))
    shell(loop, add(o, [0, -y, 0]), m, o)
    shell(loop, add(o, [0, y, 0]), m, o)
  }
  function both(a, b, c, m, bm = m) {
    const out = tri(a, b, c, m, top)
    tri(a, b, c, bm, bottom)
  }
  const save = (name, description, view, more = {}) => ({
    name,
    description,
    view,
    faces: faces.length,
    mesh: encode(faces),
    ...more,
  })
  return { faces, tri, quad, shell, oct, both, save }
}
// Palette material IDs: porcelain, cinder, saffron, lagoon, enamel,
// graphite, berry, violet, lime, brass, pearl, ice, ember and indigo.
export function kestrel() {
  const { tri, quad, shell, oct, both, save } = sculpture()
  const tip = [0, 4, -117],
    fore = [0, -9, -44],
    deck = [0, -13, 39],
    aft = [0, -7, 76]
  const b1 = [0, 11, -36],
    b2 = [0, 15, 39],
    b3 = [0, 8, 76]
  for (const s of [1, -1]) {
    const v = (x, y, z) => [x * s, y, z]
    const a = v(15, 1, -41),
      b = v(20, 0, 39),
      c = v(13, 0, 76)
    const above = v(0.2, -1, 0),
      below = v(0.2, 1, 0)
    tri(tip, a, fore, 0, above)
    tri(tip, b1, a, 1, below)
    quad(a, fore, deck, b, 0, 4, above)
    quad(a, b, b2, b1, 5, 4, below)
    quad(b, deck, aft, c, 0, 0, above)
    quad(b, b2, b3, c, 1, 5, below)
    tri(c, aft, b3, 1, rear) // rear cap
    // Polygon windscreen. These panes meet along a raised centre ridge.
    const toe = [0, -10, -48],
      peak = [0, -32, -7],
      roof = [0, -28, 11]
    const lip = v(15, -9, -22),
      ear = v(16, -11, 12)
    tri(toe, peak, lip, 3, v(0.6, -1, -0.65))
    tri(peak, lip, ear, 13, v(0.6, -1, 0))
    tri(peak, ear, roof, 3, v(0.6, -1, 0.25))
    tri(roof, ear, deck, 1, v(0.4, -1, 0.6))
    tri(lip, a, ear, 1, v(1, -0.2, 0))
    // Swept wing, contrasting leading edge, blade tip and trailing panel.
    const root = v(15, 1, -35),
      hinge = v(20, 0, 40)
    const knee = v(55, 2, 3),
      elbow = v(56, 2, 49)
    const flare = v(87, 4, 34),
      outer = v(88, 3, 57),
      corner = v(109, -1, 62)
    const saddle = v(37, -4, 20)
    tri(root, knee, saddle, 0, above)
    tri(saddle, knee, elbow, 0, above)
    tri(saddle, elbow, hinge, 4, above)
    tri(root, saddle, hinge, 0, above)
    quad(knee, flare, outer, elbow, 2, 2, top)
    tri(flare, corner, outer, 1, top)
    quad(root, knee, elbow, hinge, 4, 1, bottom)
    quad(knee, flare, outer, elbow, 2, 2, bottom)
    tri(flare, corner, outer, 1, bottom)
    // Twin exhaust nacelles. Four facets meet the intake.
    const ring = [v(28, -11, 63), v(42, -1, 64), v(29, 11, 64), v(17, 0, 64)]
    const nose = v(28, -1, -25)
    shell(ring, nose, [0, 4, 5, 1], v(28, 0, 29))
    const hot = v(29, -1, 70)
    shell(ring, hot, [3, 11, 3, 11], v(28, 0, 40))
    // Upright swept twin tails with tipped ends.
    const post = v(28, -6, 24),
      tail = v(28, -10, 64),
      notch = v(46, -41, 50),
      blade = v(50, -50, 72),
      cap = v(46, -41, 69)
    tri(post, tail, notch, 1, v(1, -0.25, 0))
    tri(post, tail, notch, 4, v(-1, 0.25, 0))
    tri(tail, notch, cap, 1, v(1, -0.25, 0))
    tri(tail, notch, cap, 4, v(-1, 0.25, 0))
    tri(cap, notch, blade, 2, v(1, -0.25, 0))
    tri(cap, notch, blade, 2, v(-1, 0.25, 0))
  }
  return save('Kestrel', 'Twin-engine interceptor', [-49, 24, -2, 214])
}

export function vixen() {
  const { tri, quad, save } = sculpture()
  const north = [0, -48, -21],
    brow = [0, -27, -52],
    bridge = [0, 3, -59],
    nose = [0, 27, -80]
  const chin = [0, 63, -26],
    neck = [0, 44, 27],
    back = [0, -3, 65],
    nape = [0, -43, 28]
  for (const s of [-1, 1]) {
    const v = (x, y, z) => [x * s, y, z],
      face = v(0.3, 0, -1),
      side = v(1, 0, -0.5)
    const inner = v(16, -41, -19),
      base = v(58, -20, -19),
      tip = v(71, -92, 10)
    const flank = v(61, -15, 14),
      peak = v(48, -38, 28)
    const corner = v(36, -33, -27),
      point = v(89, 9, 3),
      point2 = v(70, 32, 7)
    const earA = v(52, -29, -21),
      earB = v(28, -41, -25),
      earC = v(65, -76, 0),
      earD = v(53, -55, -13)
    // Two folded ears, dark interior and ivory inner fur.
    quad(tip, inner, earB, earC, 2, 2, face)
    quad(tip, base, earA, earC, 2, 2, face)
    quad(earB, inner, base, earA, 2, 2, face)
    tri(tip, base, flank, 1, side)
    tri(tip, inner, peak, 2, rear)
    tri(tip, peak, flank, 6, rear)
    tri(earC, earB, earD, 5, face)
    tri(earC, earA, earD, 5, face)
    tri(earB, earA, earD, 10, face)
    const eyeOuter = v(45, -8, -41),
      eyeInner = v(18, 5, -54),
      temple = v(27, -18, -47)
    const h = v(33, -8, -49),
      j = v(32, 7, -47),
      shine = v(30, -4, -50),
      shineL = v(27, 1, -52),
      shineR = v(33, 1, -49)
    const nw = v(12, 29, -75),
      nt = [0, 38, -84],
      under = [0, 46, -65]
    const muzzle = v(20, 31, -46),
      lip = v(11, 46, -62),
      jaw = v(41, 43, -20)
    const patch = v(47, 18, -32),
      fur = v(74, -3, -14),
      tongue = v(63, 19, -20)
    // Forehead planes down to the nose bridge.
    tri(north, brow, temple, 2, face)
    tri(brow, bridge, temple, 2, face)
    tri(temple, eyeInner, bridge, 2, face)
    tri(temple, eyeOuter, h, 2, face)
    tri(temple, h, eyeInner, 2, face)
    tri(temple, corner, north, 2, face)
    tri(base, corner, temple, 2, face)
    tri(base, eyeOuter, temple, 2, face)
    tri(base, eyeOuter, fur, 2, face)
    tri(eyeOuter, j, patch, 2, face)
    tri(eyeInner, j, patch, 2, face)
    tri(bridge, eyeInner, muzzle, 2, face)
    tri(bridge, muzzle, nw, 2, face)
    tri(bridge, nw, nose, 2, face)
    tri(eyeInner, muzzle, patch, 0, face)
    tri(fur, eyeOuter, patch, 0, face)
    tri(fur, point, patch, 0, face)
    tri(point, patch, tongue, 0, face)
    quad(tongue, patch, jaw, point2, 0, 10, face)
    tri(jaw, patch, muzzle, 0, face)
    tri(muzzle, jaw, chin, 0, face)
    tri(lip, chin, muzzle, 0, face)
    tri(nw, muzzle, lip, 0, face)
    tri(lip, chin, under, 10, face)
    // The eye and glint share every edge with the surrounding cheeks.
    tri(eyeInner, h, shine, 5, face)
    tri(eyeOuter, h, shine, 5, face)
    tri(eyeOuter, shine, shineR, 5, face)
    tri(eyeInner, shine, shineL, 5, face)
    tri(shine, shineL, shineR, 11, face)
    tri(eyeInner, shineL, j, 5, face)
    tri(shineL, shineR, j, 5, face)
    tri(eyeOuter, shineR, j, 5, face)
    tri(nw, nose, nt, 5, face)
    tri(nw, nt, under, 5, face)
    tri(nw, lip, under, 1, face)
    // Back of head.
    tri(north, corner, peak, 2, top)
    tri(north, nape, peak, 2, top)
    tri(peak, nape, back, 2, rear)
    tri(corner, base, flank, 2, side)
    tri(peak, corner, flank, 6, v(1, -0.6, 0.5))
    tri(peak, flank, back, 2, rear)
    tri(flank, point, back, 2, rear)
    tri(fur, base, flank, 2, side)
    tri(fur, flank, point, 2, side)
    tri(point, tongue, jaw, 0, v(0.4, 1, 0.4))
    tri(point, jaw, back, 2, rear)
    tri(jaw, point2, tongue, 0, rear)
    tri(jaw, neck, back, 10, rear)
    tri(jaw, chin, neck, 0, bottom)
  }
  return save('Russet', 'Low-poly fox', [10, 6, -2, 223])
}
export function orrery() {
  const { tri, quad, oct, shell, save } = sculpture()
  const tau = Math.PI * 2
  const pole = (az, h, r) => [r * Math.cos(az * tau), h, r * Math.sin(az * tau)].map(Math.round)
  const upper = Array.from({ length: 5 }, (_, i) => pole(i / 5, -23, 46))
  const lower = Array.from({ length: 5 }, (_, i) => pole((i + 0.5) / 5, 23, 46))
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5
    tri(upper[i], upper[j], lower[i], 3)
    tri(upper[j], lower[i], lower[j], 13)
  }
  shell(upper, [0, -54, 0], [3, 3, 13, 3, 3])
  shell(lower, [0, 54, 0], [7, 3, 7, 3, 7])
  const tilt = ([x, y, z]) => [Math.round(0.948 * x + 0.316 * y), Math.round(-0.316 * x + 0.948 * y), z]
  const a = Array.from({ length: 16 }, (_, i) => tilt(pole(i / 16, 0, 80)))
  const b = Array.from({ length: 16 }, (_, i) => tilt(pole(i / 16, 0, 95)))
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16
    quad(a[i], a[j], b[j], b[i], i % 4 ? 9 : 12, 9, top)
    quad(a[i], a[j], b[j], b[i], 2, 9, bottom)
  }
  for (let n of [1, 6, 10]) oct(b[n], [9, 16, 9], n === 1 ? 6 : 11)
  return save('Orrery', 'Orbital sculpture', [16, 14, -5, 209])
}
