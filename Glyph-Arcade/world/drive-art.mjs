import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { svg, seq, label, series, pathOf, dial } from './pack.mjs'
import { out } from './plates.mjs'
import { disk, random, shade } from './fx.mjs'
export const course = JSON.parse(fs.readFileSync(path.join(out, 'course.json')))
const ice = '#55faff',
  pink = '#ff326e',
  amber = '#ffe047',
  dark = '#060620'
const mono = (str, x, y, size = 11, c = '#fff', anchor = 'start', spacing = 1.1) =>
  label(str, x, y, size, c, anchor, spacing, true)
const fast = (str, x, y, size, c = '#fff', anchor = 'start', spacing = -1) =>
  `<g transform="translate(${x} ${y}) skewX(-12)">${label(str, 0, 0, size, c, anchor, spacing)}</g>`
const panel = `<path fill="${dark}" fill-opacity=".85" d="M0 0H167L155 58H0Z"/><path fill="${pink}" d="M0 0H4V58H0Z"/>`
// Shadow and red and gold road reflections derived from the actual meshes.
async function vehicle(src, kind) {
  const w = 488,
    h = 360,
    l = 216,
    mid = 244
  const raw = await sharp(src).ensureAlpha().raw().toBuffer()
  const data = Buffer.alloc(w * h * 4)
  const rand = random(8067)
  for (let y = 0; y < h; y++) {
    const f = (y - l) / 143
    const off = Math.round((rand() - 0.5) * (4 + f * f * 51))
    for (let x = 0; x < w; x++) {
      const i = (x + y * w) * 4,
        rx = (x - mid) / 185
      if (y >= l) {
        const u = x + 52 + off + Math.floor(rand() * f * 5)
        const sy = Math.round(261 - (y - l) * 0.885 - rand() * 2)
        if (u >= 0 && u < 592 && sy >= 0 && sy < 356) {
          const d = (u + sy * 592) * 4
          for (let j = 0; j < 3; j++) data[i + j] = Math.min(255, raw[d + j] * 1.25)
          const alpha = 0.52 * Math.pow(Math.max(0, 1 - f), 1.45) * (0.75 + rand() * 0.32)
          data[i + 3] = Math.round(alpha * raw[d + 3])
        }
      }
    }
  }
  const glint = disk('glint', [
    [0, '#ff1c3b', 0.89],
    [0.24, '#ff1c18', 0.37],
    [0.61, '#fd114e', 0.188],
    [1, '#ff3c30', 0],
  ])
  const umb = disk('deep', [
    [0, '#03020c', 1],
    [0.65, '#030410', 0.96],
    [0.78, '#090410', 0.74],
    [1, '#120612', 0],
  ])
  const ground = svg(
    w,
    h,
    `<defs>${glint}${umb}</defs>
 <ellipse cx="244" cy="201" rx="201" ry="61" fill="url(#deep)"/>
 <ellipse cx="244" cy="231" rx="168" ry="29" fill="url(#glint)"/>
 <ellipse cx="137" cy="268" rx="68" ry="83" fill="url(#glint)" opacity=".57"/>
 <ellipse cx="351" cy="268" rx="68" ry="83" fill="url(#glint)" opacity=".57"/>`,
  )
  const reflection = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .blur(2.84)
    .png()
    .toBuffer()
  const body = await sharp(src).extract({ left: 52, top: 47, width: w, height: 309 }).png().toBuffer()
  const lights = svg(
    w,
    h,
    `<defs>${glint}</defs>
 <ellipse rx="187" ry="32" cx="244" cy="143" fill="url(#glint)" opacity=".42"/>
 <ellipse rx="222" ry="5" cx="244" cy="138" fill="url(#glint)" opacity=".55"/>
 ${[-1, 1].map((sg) => `<ellipse rx="82" ry="38" cx="${244 + sg * 102}" cy="140" fill="url(#glint)" opacity=".41"/>`).join('')}`,
  )
  return await sharp(reflection)
    .composite([{ input: ground }, { input: body, top: 0, left: 0 }, { input: lights }])
    .png()
    .toBuffer()
}
function direction(n) {
  return svg(
    106,
    37,
    `<path fill="${dark}" fill-opacity=".77" d="M0 0H106L99 37H7Z"/>
 <g transform="translate(53 18) scale(${n === 0 ? -1 : 1} 1)">
 ${[-25, 0, 25].map((x, i) => `<path transform="translate(${x - 3} 0)" d="M-10-12H2L13 0L2 12H-10L1 0Z" fill="${amber}" opacity="${0.42 + i * 0.27}"/>`).join('')}</g>`,
  )
}
function position(n) {
  return svg(
    170,
    59,
    panel +
      `${fast(n + 1, 14, 46, 46)}${fast('/ 4', 45, 45, 21, ice)}${mono('PLACE', 54, 19, 10, '#b4c9fa', 'start', 1.5)}
 <path d="M92 45L101 9" stroke="white" stroke-width="1" opacity=".52"/>
 ${fast('Nº', 109, 23, 13, pink)}${fast('07', 108, 45, 26, '#fff')}`,
  )
}
function speed(k) {
  const n = k === 0 ? 0 : 78 + k * 16
  const gear = Math.min(7, Math.ceil(k / 2))
  return svg(
    177,
    81,
    `<path fill="${dark}" fill-opacity=".78" d="M15 18H177V81H0Z"/>
 ${fast(String(n).padStart(3, '0'), 105, 68, 54, '#ffffff', 'end', -2.1)}
 ${mono('KM/H', 114, 68, 11, ice)}
 <path d="M122 27H161L156 50H117Z" fill="${k > 8 ? ice : pink}"/>${fast('G' + gear, 140, 45, 17, k > 8 ? dark : '#fff', 'middle')}
 ${seq(20, (i) => `<path transform="translate(${18 + 8 * i},0)" d="M0 14L3 2H9L6 14Z" fill="${i < 1 + 1.5 * k ? (i > 14 ? pink : ice) : '#414565'}"/>`).join('')}`,
  )
}
function nitro(k) {
  return svg(
    175,
    56,
    `<path fill="${dark}" fill-opacity=".8" d="M0 0H175L163 56H0Z"/>
 <path fill="${k >= 10 ? ice : '#b9bddc'}" d="M14 10H40L35 32H9Z"/> ${fast('F', 25, 27, 17, dark, 'middle')}
 ${mono(k >= 10 ? 'NITRO READY' : 'RECHARGING', 49, 25, 12, k >= 10 ? ice : '#d3ccde', 'start', 1.25)}
 ${seq(10, (i) => `<path transform="translate(${11 + 14.4 * i} 0)" d="M0 47L2 37H14L12 47Z" fill="${i < k ? ice : '#494971'}"/>`).join('')}`,
  )
}
function velocity(i) {
  const r = random(38 + i)
  return svg(
    768,
    432,
    seq(124, (j) => {
      const a = r() * Math.PI * 2,
        d = 222 + 232 * r(),
        f = d + 25 + r() * 164
      const point = (l) => [384 + Math.cos(a) * l, 203 + Math.sin(a) * l * 0.67]
      return `<path d="${pathOf([point(d), point(f)])}" stroke="${j % 3 === 0 ? '#fff' : j % 2 ? '#12f4fe' : '#de4fff'}" stroke-width="${1 + r() * 0.7}" stroke-opacity="${0.095 + r() * 0.36}"/>`
    }).join(''),
  )
}
function jet(i) {
  const r = random(i * 18529 + 2),
    halo = disk('fire', [
      [0, 'white', 1],
      [0.096, '#fff', 0.941],
      [0.33, '#9effff', 0.852],
      [0.57, '#145fff', 0.515],
      [1, '#6233ff', 0],
    ])
  let art = ''
  for (const s of [-1, 1]) {
    let cx = 161 + 61 * s
    art += `<ellipse cx="${cx}" cy="60" rx="75" ry="66" fill="url(#fire)"/>`
    for (const dx of [-9, 10]) {
      const x = cx + dx
      art += `<path fill="#015bff" opacity=".95" d="M${x - 12} 39L${x + 10} 36L${x + 28 * s} ${106 + r() * 42}Z"/>
       <path fill="#13eaff" d="M${x - 10} 39L${x + 9} 36L${x + 22 * s} ${103 + r() * 13}Z"/>
       <path fill="#fff" d="M${x - 7} 39L${x + 7} 37L${x + 14 * s} ${78 + r() * 15}Z"/>
       <circle cx="${x}" cy="39" r="32" fill="url(#fire)"/>`
    }
    art += `<ellipse cx="${cx}" cy="39" rx="99" ry="12" fill="url(#fire)"/>`
  }
  return svg(322, 156, `<defs>${halo}</defs>${art}`)
}
function spray(i) {
  const r = random(43397 + i * 2223)
  let g = ''
  for (const sg of [-1, 1])
    for (let n = 0; n < 120; n++) {
      const x = 186 + sg * (98 + Math.round(r() * 62)),
        y = r() * 73,
        f = r() * 8
      g += `<path d="M${x} ${y + 14}l${sg * (f + 2.5)} ${7 + f * 1.529}" stroke="#dbf4ff" stroke-width="${0.6 + r() * 1.5}" opacity="${r() * 0.36}"/>`
    }
  return svg(372, 111, g)
}
function tracks() {
  const way = course.map((p) => [65 + (p.x - 3) * 0.51, 122 - p.y / 6])
  const v = pathOf(way)
  const m = svg(
    128,
    145,
    `<path d="M24 1H120V144H11L1 104Z" fill="${dark}" opacity=".59"/>
 <path d="${v}" stroke="#1d2950" stroke-width="10" fill="none"/>
 <path d="${v}" stroke="#cdf3ff" stroke-width="5.1" fill="none"/>
 <path d="${v}" stroke="#2f80ae" stroke-width="1.2" fill="none"/>
 <circle cx="${way[0][0]}" cy="122" r="3.5" fill="${amber}"/>
 ${seq(15, (i) => `<rect x="${54 + (i % 5) * 5}" y="${12 + Math.floor(i / 5) * 5}" width="5.1" height="5.1" fill="${i % 2 ? '#030615' : '#fff'}"/>`).join('')}`,
  )
  return m
}
export const gapRange = 29
export const distance = (gap) => 4.45 + gap * 1.66
export const carWidth = (gap) => Math.round((332 * 4.45) / distance(gap))
async function traffic(kit, n) {
  const src = await vehicle(series('cars/rival', 9)[[2, 3, 7][n]], n + 1)
  const frames = []
  for (let gap = 0; gap < gapRange; gap++) {
    const w = carWidth(gap),
      h = Math.round((w * 360) / 488),
      left = Math.round((338 - w) / 2),
      top = 162 - Math.round((h * 219) / 360)
    frames.push(
      await sharp(src)
        .resize(w, h)
        .extend({ top, left, right: 338 - left - w, bottom: 262 - top - h, background: '#00000000' })
        .png()
        .toBuffer(),
    )
  }
  await kit.layer('racer' + n, frames, { palette: 192 })
}
export async function build(kit) {
  kit.landscape('nightway', 'drive', course.length)
  const { layer } = kit
  const hero = []
  for (const src of series('cars/mako', 13)) {
    const plate = await vehicle(src, 0)
    hero.push(await sharp(plate).resize(348).png().toBuffer())
  }
  await layer('coupe', hero, { palette: 240 })
  for (let i = 0; i < 3; i++) await traffic(kit, i)
  await layer('slip', seq(6, spray), { palette: 48 })
  await layer('jets', seq(5, jet), { palette: 160 })
  await layer('streaks', seq(6, velocity), { align: true, palette: 64 })
  await layer('raceShade', shade('#040726'), { align: true, palette: 32 })
  await layer('turnCue', seq(2, direction), { palette: 0 })
  await layer('place', seq(4, position), { palette: 0 })
  await layer('pace', seq(14, speed), { palette: 0 })
  await layer('turbo', seq(11, nitro), { palette: 0 })
  await layer('profile', tracks(), { palette: 0 })
  await layer(
    'pin',
    svg(19, 19, `<circle cx="9.5" cy="9.5" r="8" fill="${pink}" stroke="#fff" stroke-width="2.5"/>`),
  )
  await layer(
    'checkpoint',
    seq(3, (i) =>
      svg(
        164,
        34,
        `<path d="M0 0H164L155 34H0Z" fill="${dark}" fill-opacity=".78"/>${mono('SECTOR', 12, 21, 11, ice, 'start', 1.6)}${fast('0' + (i + 1) + ' / 03', 82, 23, 17, '#fff', 'start', 0.4)}`,
      ),
    ),
    { palette: 0 },
  )
  await layer(
    'crash',
    svg(
      188,
      35,
      `<path d="M0 0H188L179 35H8Z" fill="${pink}"/>${mono('CONTACT', 94, 23, 13, '#fff', 'middle', 3.5)}`,
    ),
  )
  await layer(
    'result',
    seq(4, (i) =>
      svg(
        384,
        124,
        `<path d="M20 0H384L364 124H0Z" fill="${dark}" opacity=".93"/>
 ${mono('AFTERBURN   /   FINAL', 192, 27, 13, ice, 'middle', 2)}
 ${fast(['FIRST PLACE', 'SECOND PLACE', 'THIRD PLACE', 'FOURTH PLACE'][i], 192, 73, 38, i ? pink : amber, 'middle')}
 ${mono('F  /  RACE AGAIN', 192, 105, 12, '#fff', 'middle', 1.7)}`,
      ),
    ),
  )
}
