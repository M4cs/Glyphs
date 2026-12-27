// Portable text codec for the mesh interchange format, shared by the
// scene authoring tools and the editor. No transforms or projection.
const invariant = (ok, msg) => {
  if (!ok) throw new Error(msg)
}
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const round = (n) => (n < 0 ? -Math.round(-n) : Math.round(n))
export const turn = (n) => (((Math.round(n) % 256) + 384) % 256) - 128
export function controls([yaw, pitch, roll, depth]) {
  function axis(value, commands, step = 8) {
    const a = Math.abs(value),
      side = +(value >= 0)
    return commands[side].repeat(Math.floor(a / step)) + commands[side + 2].repeat(a % step)
  }
  return (
    'x' +
    axis(turn(yaw), 'adjl') +
    axis(turn(pitch), 'wsik') +
    axis(turn(roll), 'qeuo') +
    axis(clamp(round(depth), 180, 380) - 240, 'rfgh', 10)
  )
}

export function encode(faces) {
  const xyz = (v, t) =>
    v
      .map((n, i) => {
        invariant(Number.isInteger(n) && n >= -128 && n <= 127, 'Vertex coordinate outside -128 to 127')
        return t[i] + String(n + 128).padStart(3, '0')
      })
      .join('')
  return faces
    .map(
      (t) =>
        'T' +
        t.points.map((v) => xyz(v, 'XYZ')).join('') +
        xyz(t.normal, 'IJK') +
        'C' +
        String(t.material || 0).padStart(3, '0'),
    )
    .join('')
}
export function normal([a, b, c]) {
  const [i, j, k] = b.map((v, i) => v - a[i])
  const [p, q, r] = c.map((v, i) => v - a[i])
  const n = [j * r - k * q, k * p - i * r, i * q - j * p],
    m = Math.hypot(...n)
  invariant(m > 0, 'Degenerate triangle')
  return n.map((x) => round((x * 90) / m))
}
