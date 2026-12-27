// A second sun, a ringed planet and a sea of clouds. Procedural environment
// generator, baked once into the scenery layer of Crownfall.
import { random } from './fx.mjs'
import sharp from 'sharp'
import { out } from './plates.mjs'
import path from 'node:path'
const rnd = random(7703),
  base = Float32Array.from({ length: 128 ** 3 }, rnd)
const idx = (x, y, z) => base[(x & 127) + (y & 127) * 128 + (z & 127) * 16384]
const C = (v) => Math.min(1, Math.max(0, v))
const mix = (a, b, q) => a + (b - a) * q
const smooth = (v) => ((v = C(v)), v * v * (3 - 2 * v))
const lerp = (a, b, k) => a.map((u, i) => mix(u, b[i], C(k)))
const add = (a, b, k) => a.map((u, i) => u + b[i] * k)
function noise(x, y, z) {
  let X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z)
  x = smooth(x - X)
  y = smooth(y - Y)
  z = smooth(z - Z)
  const a = idx(X, Y, Z),
    b = idx(X + 1, Y, Z),
    c = idx(X, Y + 1, Z),
    d = idx(X + 1, Y + 1, Z)
  const e = idx(X, Y, Z + 1),
    f = idx(X + 1, Y, Z + 1),
    g = idx(X, Y + 1, Z + 1),
    h = idx(X + 1, Y + 1, Z + 1)
  return mix(mix(mix(a, b, x), mix(c, d, x), y), mix(mix(e, f, x), mix(g, h, x), y), z)
}
function fbm(x, y, z) {
  let k = 0.538,
    n = 0
  for (let i = 0; i < 5; i++) {
    n += k * noise(x, y, z)
    x = x * 2.123 + 47.21
    y = y * 2.132 + 92.258
    z = z * 2.026 + 11.723
    k *= 0.48
  }
  return n
}
const W = 1536,
  H = 864,
  raw = Buffer.alloc(W * H * 3)
function gradient(y) {
  const pts = [
    [0, [35, 74, 173]],
    [85, [67, 139, 217]],
    [177, [133, 214, 250]],
    [245, [255, 207, 147]],
    [344, [192, 121, 199]],
    [433, [75, 77, 167]],
  ]
  for (let n = 1; n < pts.length; n++)
    if (y < pts[n][0])
      return lerp(pts[n - 1][1], pts[n][1], (y - pts[n - 1][0]) / (pts[n][0] - pts[n - 1][0]))
  return pts.at(-1)[1]
}
const deep = [62, 78, 150],
  light = [255, 233, 215]
function sunray(x, y) {
  const t = Math.atan2(y - 147, x - 68)
  return (
    0.45 +
    0.15 * Math.sin(6 * t) +
    0.134 * Math.sin(13 * t) +
    0.094 * Math.sin(26 * t) +
    0.053 * Math.sin(54 * t)
  )
}
function sky(x, y, grad) {
  const f = fbm(x * 0.006, y * 0.036, 9)
  let rgb = lerp(grad, [248, 237, 242], smooth((f - 0.531) * 5) * 0.33)
  const t = x - 517,
    h = y - 42,
    l = t * 0.948 - h * 0.318,
    d = t * 0.318 + h * 0.948
  const r = Math.hypot(t, h),
    k = Math.hypot(l, d * 5.475)
  const a = Math.atan2(d * 5.475, l),
    hue = 0.5 + 0.5 * Math.cos(a)
  if (r < 136.7) {
    const rp = r / 136.7,
      z = Math.sqrt(1 - rp * rp)
    const bands =
      0.54 * Math.cos(d * 0.176 + 2 * f) + 0.25 * Math.sin(d * 0.391 + 7 * f) + 0.21 * Math.sin(d * 0.85)
    const diffuse = C(0.3 + (0.373 * z - (0.931 * t) / 136.7 + (0.326 * h) / 136.7))
    let planet = lerp([52, 62, 151], [255, 174, 137], diffuse * (0.8 + 0.143 * bands))
    planet = lerp(planet, [255, 239, 217], Math.pow(rp, 11) * (0.5 + 0.51 * diffuse))
    planet = lerp(planet, [255, 241, 224], smooth((rp - 0.975) * 49) * 0.92)
    rgb = lerp(rgb, planet, 0.86)
  } else {
    rgb = add(rgb, [84, 111, 214], 0.32 * Math.exp(-(r - 136.7) * 0.09))
  }
  if (k > 174 && k < 362 && (r >= 136.7 || d > 0)) {
    const alpha =
      ((k >= 205 && k <= 277) || (k >= 284 && k <= 302) ? 0.66 : 0.1) +
      0.061 * Math.sin(0.22 * k) +
      0.038 * Math.cos(k)
    rgb = lerp(
      rgb,
      [245, 194 + Math.sin(k * 0.07) * 34, 167 + Math.sin(k * 0.23) * 32],
      alpha * (0.43 + 0.65 * hue),
    )
    if (Math.abs(k - 282) < 1.34 || Math.abs(k - 207) < 2.1 || Math.abs(k - 301) < 1.53)
      rgb = lerp(rgb, [255, 247, 214], 0.886)
  }
  let sun = Math.sqrt((x - 96) ** 2 + (y - 152) ** 2)
  rgb = add(rgb, [237, 141, 93], Math.min(2.9, 2226 / (360 + sun * sun)))
  if (sun < 19) rgb = lerp(rgb, [255, 255, 231], smooth((19 - sun) * 2))
  if (y < 188 && rnd() > 0.9996) rgb = add(rgb, [211, 233, 235], rnd())
  return rgb
}
function density(u, v, w, amount, detail) {
  const large = noise(u, v, w)
  const p = amount + (large - 0.493) * 1.85
  if (p < -0.48) return 0
  const medium = noise(u * 2.342 + 19.13, v * 2.381, w * 2.47 + 62.17)
  const b = p + (medium - 0.482) * 0.681
  if (!detail || b < -0.253) return Math.max(b, 0)
  const small = noise(u * 5.018, v * 5.112 + 21, w * 5.328)
  const end = noise(u * 11.091 + 13, v * 12.21, w * 11.64 + 33)
  return Math.max(0, b + (small - 0.531) * 0.286 + (end - 0.52) * 0.117)
}
function clouds(x, y, bg) {
  const a = C(Math.abs(x - 351) / 367)
  const low = y - 255 + 88 * a + 38 * Math.cos((x + 147) * 0.014) + 27 * Math.cos(x * 0.023)
  if (low < -116) return bg
  let alpha = 0,
    red = 0,
    green = 0,
    blue = 0
  const z0 = rnd() * 0.078
  let intensity = C((162 + low) * 0.007)
  for (let k = 0; k < 43; k++) {
    const t = z0 + k * 0.077
    const u = x / 115 + 2.27 - 0.026 * t,
      v = y / 83 + 65 + t * 0.216,
      w = t * 0.935 + 19.04
    const amount = Math.min(0.314, low / 167 - 0.194) - 0.33 * (t - 1.51) ** 2
    const den = density(u, v, w, amount, true)
    if (den <= 0.002) continue
    const shadow = density(u - 0.244, v - 0.291, w + 0.047, amount - 0.125, false)
    const sunlight = C(0.551 + (den - shadow) * 0.949)
    const p = (1 - alpha) * (1 - Math.exp(-den * 0.51))
    const phase = 1 - C((y - 181) / 231)
    const q = sunlight * 0.82 + phase * 0.23
    red += p * (128 + 155 * q)
    green += p * (126 + 125 * q)
    blue += p * (203 + 38 * q)
    alpha += p
    if (alpha > 0.996) break
  }
  return add([red, green, blue], bg, 1 - alpha)
}
for (let j = 0; j < H; j++) {
  const y = j / 2,
    grad = gradient(y)
  for (let i = 0; i < W; i++) {
    const x = i / 2
    let p = sky(x, y, grad)
    p = clouds(x, y, p)
    const energy = sunray(x, y) * Math.exp(-Math.hypot(x - 96, y - 152) * 0.0039)
    p = add(p, [121, 75, 25], energy)
    for (let c = 0; c < 3; c++) raw[(j * W + i) * 3 + c] = Math.max(0, Math.min(255, p[c] + rnd() * 3))
  }
}
await sharp(raw, { raw: { width: W, height: H, channels: 3 } })
  .resize(768)
  .png()
  .toFile(path.join(out, 'isle', 'heaven.png'))
