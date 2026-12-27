import { svg, seq, dial, label, pathOf } from './pack.mjs'
export function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 0) / 4294967296
}
export const disk = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([n, c, a]) => `<stop offset="${n}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
export function blast(k, kind = 0) {
  const r = random(206),
    n = kind ? 216 : 344,
    h = n * 0.75,
    t = k / 10
  const gl = kind ? '#2eeafa' : '#ff580b'
  const halo = disk('flare', [
    [0, '#ffffff', 1],
    [0.18, '#feffdf', 1],
    [0.37, kind ? '#8bffff' : '#fff373', 0.91],
    [0.5, gl, 0.7],
    [0.7, gl, 0.28],
    [1, gl, 0],
  ])
  const core = disk('hot', [
    [0, '#ffffff', 1],
    [0.4, kind ? '#c8ffff' : '#fff169', 0.98],
    [0.64, kind ? '#27cfff' : '#ff620a', 0.72],
    [1, gl, 0],
  ])
  let art = ''
  const point = (a, d, y = 0) => [Math.cos(a) * d, Math.sin(a) * d * 0.74 + y]
  // Heated fragments on ballistic paths.
  for (let i = 0; i < 73; i++) {
    const a = r() * Math.PI * 2,
      start = 0.02 + r() * 0.099,
      v = r() * 0.4 + 0.04
    const d = n * (start + (1.22 * t - t * t * 0.29) * v),
      f = 7 + r() * 13
    const p = point(a, d, (i % 4 ? 60 : 136) * t * t)
    const q = point(a, d + n * 0.024, (i % 4 ? 60 : 136) * t * t)
    const c = ['#391a32', '#ff902e', '#fb4611', '#fff8a2', '#ecae85', '#242235'][i % 6]
    const u = (1 - t) * (f + 4) * (0.5 + r() * 0.74)
    const points = [
      [-u * 0.61, -u * 0.12],
      [u * 0.57, -u * 0.3],
      [u * 0.12, u * 0.45],
      [-u * 0.49, u * 0.28],
    ]
    art += `<path fill="${c}" d="${pathOf(points, true)}" transform="translate(${p}) rotate(${a * 55 + t * 270})" opacity="${1 - t * t}"/>`
    if (i % 2)
      art += `<path d="${pathOf([p, q])}" stroke="#ffec77" stroke-width="${1 + r()}" opacity="${1 - t * t}"/>`
  }
  for (let i = 0; i < 17; i++) {
    const a = r() * Math.PI * 2,
      v = r() * 0.24 + 0.06,
      lift = r(),
      fade = 0.47 + r() * 0.51
    const [x, y] = point(a, t * v * n, -64 * t * t * lift)
    const z = n * (0.07 + r() * 0.16) * (0.54 + t * 0.67)
    if (t > 0.2)
      art += `<circle cx="${x}" cy="${y}" r="${z * 0.62}" fill="${i % 2 ? '#2f263b' : '#7c3a32'}" opacity="${0.62 * t * (1 - t) * 1.8}"/>`
    art += `<circle cx="${x}" cy="${y}" r="${z}" fill="url(#hot)" opacity="${Math.max(0, 1 - t / fade)}"/>`
  }
  const wave = t * n * 0.68 + n * 0.066
  if (k < 6)
    art += `<ellipse rx="${wave}" ry="${wave * 0.63}" fill="none" stroke="#ffedba" stroke-width="${3 * (1 - t)}" opacity="${1 - 0.16 * k}"/>`
  const g = 1 - t
  art += `<ellipse rx="${0.52 * n * g}" ry="${0.44 * h * g}" fill="url(#flare)" opacity="${g * g}"/><ellipse rx="${0.53 * n * g}" ry="${0.044 * h * g}" fill="url(#flare)" opacity="${g * g}"/>`
  return svg(n, h, `<defs>${halo}${core}</defs><g transform="translate(${n / 2} ${h / 2})">${art}</g>`)
}
export function impact(k) {
  const n = 184,
    v = 1 - k / 4,
    r = random(401)
  const light = disk('hot', [
    [0, '#ffffff', 1],
    [0.076, '#fcffff', 1],
    [0.27, '#61f9ff', 0.94],
    [0.69, '#069df8', 0.23],
    [1, '#179aff', 0],
  ])
  return svg(
    n,
    n,
    `<defs>${light}</defs><g transform="translate(92 92)">
 <circle r="${90 * v}" fill="url(#hot)"/><ellipse rx="92" ry="8" fill="url(#hot)" opacity="${v}"/>
 ${seq(28, (i) => {
   const a = 360 * r(),
     l = (26 + r() * 62) * (0.39 + 0.24 * k),
     w = (3 + r() * 9) * v,
     u = (18 + r() * 24) * v
   return `<path transform="rotate(${a})" d="M${l} 0l${-u} ${w / 2}l${u * 0.5} ${-w}Z" fill="${i % 3 ? '#abedff' : '#ffffff'}" opacity="${v * 0.95}"/>`
 }).join('')}</g>`,
  )
}
export const shade = (tint = '#020920') =>
  svg(
    768,
    432,
    `<defs>${disk('v', [
      [0, tint, 0],
      [0.39, tint, 0],
      [0.67, tint, 0.11],
      [1, tint, 0.53],
    ])}</defs><rect x="-145" y="-76" width="1058" height="584" fill="url(#v)"/>`,
  )
export function borderFx(health = false) {
  const c = health ? '#ff2b16' : '#3ae7ff'
  let edge = ''
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 12; j++) {
      const x = 10 + 50 * i + (j % 2) * 25,
        y = -12 + 44 * j
      if (Math.hypot((x - 384) / 380, (y - 216) / 221) < 0.86) continue
      const p = pathOf(
        seq(6, (b) => [x + Math.sin((b * Math.PI) / 3) * 27.7, y + Math.cos((b * Math.PI) / 3) * 27.7]),
        true,
      )
      edge += `<path d="${p}" fill="none" opacity=".31" stroke="${c}" stroke-width="1.6"/>`
    }
  return svg(
    768,
    432,
    `<defs>${disk('v', [
      [0, c, 0],
      [0.4, c, 0],
      [0.63, c, 0.12],
      [0.81, c, 0.42],
      [1, c, 0.96],
    ])}</defs><rect x="-52" y="-24" width="872" height="480" fill="url(#v)"/>${health ? '' : edge}`,
  )
}
