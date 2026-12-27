import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import { svg, seq, label, series, table, pathOf, dial } from './pack.mjs'
import { out } from './plates.mjs'
import { disk, random, blast, impact } from './fx.mjs'
const ice = '#56ffff',
  gold = '#ffdd68',
  rose = '#ff5138',
  ink = '#100f30',
  cream = '#fff5d3'
const mono = (s, x, y, k = 10, c = cream, a = 'start', sp = 1) => label(s, x, y, k, c, a, sp, true)
export const locations = seq(12, (n) => {
  const i = n % 4,
    j = n >> 2
  return [351 + (i - j) * 66, 172 + (i + j) * 30]
})
export const depthOrder = seq(12).sort((a, b) => locations[a][1] - locations[b][1])
export const battleSpot = locations.map(([x, y]) => [
  Math.round(384 + (x - 384) * 0.81818),
  Math.round(y * 0.81818 + 91),
])
export const file = (n) => path.join(out, 'isle', n + '.png')
export async function landscape() {
  const parts = []
  for (const [n, left, top, w, alpha] of [
    [0, 665, 95, 107, 0.77],
    [1, -30, 149, 123, 0.78],
    [2, 122, 139, 49, 0.52],
    [0, 556, 124, 64, 0.41],
  ]) {
    let { data, info } = await sharp(file('skerry' + n))
      .resize(w)
      .blur(0.56)
      .modulate({ saturation: 0.84, brightness: 1.08 })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    for (let i = 0; i < data.length; i += 4) {
      const a = Math.max(0, Math.min(1, (1 - i / data.length) * 2.64))
      data[i + 3] = Math.round(data[i + 3] * alpha * a)
    }
    parts.push({
      input: await sharp(data, { raw: { width: w, height: info.height, channels: 4 } })
        .png()
        .toBuffer(),
      left,
      top,
    })
  }
  return await sharp(file('heaven')).composite(parts).png().toBuffer()
}
export async function leviathan(j, width = 548, box = 548) {
  const i = j > 30 ? j % 20 : j
  const file = path.join(out, 'wyrm', 'beast' + i + '.png')
  const height = Math.round((504 * width) / 972)
  const left = Math.floor((box - width) / 2),
    top = Math.floor((284 - height) / 2)
  return await sharp(file)
    .resize(width, height)
    .extend({ top, left, right: box - width - left, bottom: 284 - height - top, background: '#00000000' })
    .png()
    .toBuffer()
}
function diamond(w, h, y = 0) {
  return pathOf(
    [
      [w, y],
      [0, h + y],
      [-w, y],
      [0, y - h],
    ],
    true,
  )
}
function foot() {
  return svg(
    176,
    104,
    `<defs>${disk('g', [
      [0, '#092412', 0.72],
      [0.5, '#092412', 0.44],
      [1, '#171130', 0],
    ])}</defs>
 <ellipse rx="80" ry="35" cx="96" cy="46" fill="url(#g)"/>
 <path d="${diamond(60, 27, 0)}" transform="translate(88 52)" fill="#172420" opacity=".57"/>`,
  )
}
export async function building(kind, n = 0) {
  if (!kind) return svg(186, 186, '')
  const index = kind === 1 || kind === 5 ? 0 : n % 10
  return await sharp(svg(186, 186, ''))
    .composite([{ input: foot(), left: 5, top: 90 }, { input: file('tile' + kind + '-' + index) }])
    .png()
    .toBuffer()
}
export async function stagePreview() {
  for (let n = 0; n < 3; n++) {
    const ground = await landscape()
    const row = []
    if (n) row.push({ input: await leviathan(n === 1 ? 9 : 22, 498), left: 134, top: -45 })
    row.push({
      input: n ? await sharp(file('base')).resize(628).png().toBuffer() : file('base'),
      left: n ? 70 : 0,
      top: n ? 91 : 9,
    })
    const group = [
      [1, 2, 3, 1, 2, 1, 3, 2, 1, 3, 4, 1],
      [4, 1, 3, 4, 1, 2, 1, 3, 2, 4, 1, 3],
      [2, 1, 3, 4, 1, 5, 3, 3, 1, 4, 1, 2],
    ][n]
    for (const i of depthOrder) {
      const [x, y] = n ? battleSpot[i] : locations[i]
      const u = await building(group[i], i % 10)
      row.push({
        input: n ? await sharp(u).resize(152).png().toBuffer() : u,
        left: x - (n ? 76 : 93),
        top: y - (n ? 119 : 136),
      })
    }
    await sharp(ground)
      .composite(row)
      .png()
      .toFile('world/look' + n + '.png')
  }
}
if (process.argv[1]?.endsWith('isle-art.mjs')) await stagePreview()

function pane(w, h, art, stripe = gold) {
  const path = `M8 1H${w - 9}L${w - 1} 9V${h - 9}L${w - 9} ${h - 1}H9L1 ${h - 9}V9Z`
  return `<path d="${path}" stroke="#1d163d" stroke-width="2" fill="${ink}" fill-opacity=".91"/>
 <path transform="translate(3 3) scale(${(w - 6) / w} ${(h - 6) / h})" d="${path}" stroke="${stripe}" stroke-opacity=".74" stroke-width="1" fill="none"/>
 ${art}`
}
function control(str, symbol, tint, width) {
  return svg(
    width,
    38,
    pane(
      width,
      38,
      `<rect x="10" y="8" width="21" height="22" rx="4" fill="${tint}"/>${mono(symbol, 20.5, 24, 14, ink, 'middle', 0)}
 ${label(str, 38, 23, 13, cream, 'start', -0.2)}`,
      tint,
    ),
  )
}
function statusBar(kind) {
  const [title, sub] = [
    ['CROWNFALL', 'BUILD A FORTRESS'],
    ['CROWNFALL', 'GET READY'],
    ['CROWNFALL', 'DEFEND THE ISLE'],
    ['CROWNFALL', 'VICTORY'],
    ['CROWNFALL', 'ISLAND LOST'],
  ][kind]
  return svg(
    180,
    55,
    pane(
      180,
      55,
      `<path fill="${gold}" d="M13 17L21 24L27 13L34 24L42 17L39 35H16Z M16 37H39V40H16Z"/>
 ${label(title, 50, 25, 16, cream, 'start', -0.32)}
 ${mono(sub, 50, 40, 9.6, gold, 'start', 0.7)}`,
    ),
  )
}
function goldBox(n) {
  return svg(
    121,
    44,
    pane(
      121,
      44,
      `<circle cx="24" cy="22" r="11" fill="${gold}" stroke="#ff9200" stroke-width="2"/>
 <path fill="#f48e16" d="M24 14L30 21L24 30L18 21Z"/>
 ${label(String(n).padStart(2, '0'), 44, 30, 24, cream, 'start', -0.5)}${mono('GOLD', 79, 26, 10, gold, 'start', 0.64)}`,
    ),
  )
}
function statBar(n, attack) {
  const color = attack ? ice : gold
  return svg(
    90,
    33,
    pane(
      90,
      33,
      `${mono(attack ? 'ATK' : 'YIELD', 11, 20, 10, color, 'start', 0.36)}
 ${label(String(n).padStart(2, '0'), 78, 22, 16, cream, 'end', -0.3)}`,
      color,
    ),
  )
}
function lifeCount(n) {
  return svg(
    134,
    42,
    pane(
      134,
      42,
      seq(
        4,
        (i) =>
          `<path transform="translate(${25 + i * 28} 23) scale(.78)" d="M0 11L-12 0Q-17 -8 -10 -13Q-4 -16 0 -9Q5 -16 11 -13Q18 -8 13 0Z" fill="${i < n ? rose : '#433860'}" stroke="${i < n ? '#ffbaa7' : '#645575'}" stroke-width="1.5"/>`,
      ).join(''),
      rose,
    ),
  )
}
function bossHP(n) {
  return svg(
    188,
    52,
    pane(
      188,
      52,
      `${label('HELIOTROPE', 14, 22, 13.5, cream, 'start', 0.5)}
 ${mono('LV.99', 171, 22, 11, rose, 'end', 1)}
 <rect x="14" y="29" width="160" height="10" rx="2" fill="#422443"/>
 <rect x="14" y="29" width="${n * 2}" height="10" rx="2" fill="${rose}"/>
 <rect x="14" y="30" width="${n * 2}" height="2" fill="#ffaa68"/>
 ${seq(7, (i) => `<rect x="${33 + i * 20}" y="29" width="2" height="10" fill="${ink}"/>`).join('')}`,
      rose,
    ),
  )
}
function cursorFrame(i) {
  const a = (i * Math.PI) / 6,
    v = 7 + 4 * Math.sin(a),
    s = 1 + 0.038 * Math.cos(a),
    c = gold
  return svg(
    180,
    118,
    `<defs><linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ffffcc" stop-opacity="0"/><stop offset="1" stop-color="${gold}" stop-opacity=".73"/></linearGradient></defs>
 <g transform="translate(90 68) scale(${s})">
 <path d="${diamond(66, 30)}" stroke="${ink}" stroke-opacity=".58" stroke-width="6" fill="none"/>
 <path d="${diamond(66, 30)}" stroke="#ffeb75" stroke-width="3.25" fill="#fff59a" fill-opacity=".38"/>
 <path d="M-64 -37L0 -66L64 -37V0L0 30L-64 0Z" fill="url(#s)" opacity=".55"/>
 <path d="M-71 -3L-54 -11M-71 -3L-52 6M71 -3L54 -11M71 -3L52 6M-17 26L0 34L17 26" stroke="#ffffda" stroke-width="4" fill="none"/>
 <path transform="translate(0 ${-v})" d="M0 -8L13 -25H-13Z" fill="${c}" stroke="${ink}" stroke-width="2"/>
 </g>`,
  )
}
function marked(i, block = false) {
  const k = i / 10,
    v = block ? ice : rose
  return svg(
    164,
    164,
    `<defs>${disk('v', [
      [0, v, 0.11],
      [0.58, v, 0.16],
      [0.89, v, 0.36],
      [1, v, 0.65],
    ])}</defs>
 <g transform="translate(82 81)">
 <circle r="66" fill="url(#v)" stroke="${v}" stroke-width="3"/>
 <g transform="rotate(${i * 9})">${dial(75, 32, 4, 17, 7, 3, v)}</g>
 <circle r="${44 + 14 * k}" fill="none" stroke="white" stroke-width="2"/>
 ${block ? '<path d="M0-36L27-24V1Q27 25 0 39Q-27 25 -27 1V-24Z" stroke="#fff" stroke-width="4" fill="#48dbff" fill-opacity=".42"/>' : `<path d="M0-37L32 19H-32Z" fill="${rose}" stroke="#fffbd2" stroke-width="2"/><path d="M0-19V0M0 5V12" stroke="#fff" stroke-width="5"/>`}
 </g>`,
  )
}
function pop(i) {
  const r = random(1723),
    k = i / 10
  let g = `<ellipse cx="94" cy="110" rx="${37 + 56 * k}" ry="${17 + 26 * k}" fill="none" stroke="#fff2a5" stroke-width="${6 * (1 - k)}"/>`
  for (let j = 0; j < 25; j++) {
    const a = r() * Math.PI * 2,
      d = 29 + 52 * k,
      U = r(),
      p = [94 + Math.sin(a) * d, 106 + Math.cos(a) * d * 0.44 - U * k * 92],
      sz = (10 + r() * 13) * (1 - k * 0.8)
    g += `<circle cx="${p[0]}" cy="${p[1]}" r="${sz}" fill="${j % 3 ? '#ffe4a8' : '#ffffff'}" opacity="${0.84 * (1 - k)}"/>`
    if (j % 2 === 0)
      g += `<path d="M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z" fill="#fffacc" transform="translate(${p[0]} ${p[1] - sz * 1.5}) scale(${1 - k * 0.75})"/>`
  }
  return svg(188, 173, g)
}
// Sky lightning extends from the individual turret locations to the wyrm.
// Both endpoints are on the same plane, so there is no host-side overlay.
function ray(n, i, flame) {
  const [x, y] = battleSpot[n]
  const a = flame ? [367, 105] : [x, y - 67]
  const b = flame ? [x, y - 29] : [359, 87]
  const x0 = Math.min(a[0], b[0]) - 32,
    y0 = Math.min(a[1], b[1]) - 26,
    w = Math.abs(a[0] - b[0]) + 64,
    h = Math.abs(a[1] - b[1]) + 52
  const col = flame ? '#ff3d12' : '#22efff',
    c = flame ? '#ffbd1e' : '#b9ffff'
  const r = random(13981 * n + 453 * i + 12)
  const line = seq(14, (j) => {
    const t = j / 13,
      v = j && j < 13 ? 1 : 0
    return [
      a[0] + (b[0] - a[0]) * t + (r() - 0.5) * v * 15,
      a[1] + (b[1] - a[1]) * t + (r() - 0.5) * v * 7,
    ]
  })
  const d = pathOf(line)
  const arrow = flame
    ? `<path d="${pathOf([a, [x - 21, y - 24], [x + 24, y - 24]], true)}" fill="url(#flame)" opacity=".72"/>`
    : ''
  const body = `<defs>${disk('flame', [
    [0, '#fff667', 1],
    [0.63, col, 0.469],
    [1, col, 0],
  ])}</defs>
 <g transform="translate(${-x0} ${-y0})" opacity="${1 - i * 0.039}">
 ${arrow}
 ${[
   [flame ? 33 : 22, col, 0.2],
   [flame ? 21 : 11, col, 0.49],
   [flame ? 12 : 4, c, 0.92],
   [flame ? 4 : 2, '#fff', 1],
 ]
   .map(
     ([w, k, z]) =>
       `<path d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w}" stroke="${k}" opacity="${z}"/>`,
   )
   .join('')}
 ${line.map(([p, q], j) => `<circle cx="${p + (r() - 0.5) * 29}" cy="${q + (r() - 0.5) * 17}" r="${(flame ? 2 : 1) + r() * (flame ? 8 : 3)}" fill="${j % 3 ? c : col}"/>`).join('')}
 <circle cx="${b[0]}" cy="${b[1]}" r="25" fill="url(#flame)"/>
 </g>`
  return { buf: svg(w, h, body), x: x0, y: y0 }
}
function diamondDust(i) {
  const r = random(9320)
  let a = ''
  for (let j = 0; j < 58; j++) {
    const u = r() * 768,
      v = r() * 432,
      f = r() * 0.5 + 0.5
    a += `<path transform="translate(${u + 6 * Math.sin(i * 0.524 + 5 * f)} ${v + 8 * Math.cos(i * 0.524 + 2 * f)}) scale(${0.1 + r() * 0.85})" opacity="${0.33 + Math.abs(Math.sin(i * 0.524 + v)) * 0.55}" d="M0-5L1-1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z" fill="#ffffa7"/>`
  }
  return svg(768, 432, a)
}
function foam(i) {
  const r = random(561)
  return svg(
    69,
    178,
    seq(27, (j) => {
      const x = 12 + r() * 45,
        y = (r() * 158 + i * 13.167) % 158
      return `<path d="M${x} ${y}v${3 + r() * 16}" stroke="#e9ffff" stroke-width="${r() * 2 + 0.34}" opacity="${0.31 + r() * 0.57}"/>`
    }).join(''),
  )
}
function card(top, heading, foot, color) {
  return svg(
    372,
    101,
    pane(
      372,
      101,
      `${mono(top, 186, 24, 11, color, 'middle', 2.5)}
     ${label(heading, 186, 61, 34, cream, 'middle', -1.3)}
     ${mono(foot, 186, 83, 11.4, color, 'middle', 1.54)}`,
      color,
    ),
  )
}

export async function build(kit) {
  const { layer } = kit
  const bg = await landscape()
  const eclipse = svg(
    768,
    432,
    `<defs><linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#110c39" stop-opacity=".73"/><stop offset=".5" stop-color="#7f2047" stop-opacity=".24"/><stop offset="1" stop-color="#382059" stop-opacity=".65"/></linearGradient></defs><rect width="768" height="432" fill="url(#top)"/>`,
  )
  const evening = await sharp(bg)
    .modulate({ hue: 37, brightness: 0.81 })
    .composite([{ input: eclipse }])
    .png()
    .toBuffer()
  await layer('heavens', [bg, evening], { align: true, palette: 220, bleed: 2 })
  const base = fs.readFileSync(file('base'))
  await layer('land', base, { align: true, palette: 232 })
  await layer('landFar', await sharp(base).resize(628).png().toBuffer(), { palette: 220 })
  await layer('balloon', await sharp(file('balloon')).resize(74).png().toBuffer())
  const big = [],
    small = []
  for (let kind = 0; kind < 6; kind++)
    for (let k = 0; k < 10; k++) {
      const src = await building(kind, k)
      big.push(src)
      small.push(await sharp(src).resize(152).png().toBuffer())
    }
  await layer('nearTile', big)
  await layer('farTile', small)
  await layer('selectPlot', seq(12, cursorFrame))
  await layer('construction', seq(10, pop))
  await layer('dust', seq(12, diamondDust), { palette: 48, align: true })
  await layer('water', seq(12, foam), { palette: 40 })
  await layer(
    'targetSite',
    seq(10, (i) => marked(i)),
  )
  await layer(
    'warded',
    seq(10, (i) => marked(i, true)),
  )
  await layer(
    'smash',
    seq(10, (i) => blast(i, 1)),
    { palette: 164 },
  )
  await layer(
    'smoke',
    seq(10, (i) => blast(i)),
    { palette: 164 },
  )
  await layer('nova', seq(4, impact))
  const wing = []
  for (let i = 0; i < 31; i++) wing.push(await leviathan(i, 498))
  await layer('wyrm', wing, { palette: 204 })
  const entrance = []
  for (let i = 0; i < 16; i++)
    entrance.push(await leviathan(i, Math.round(40 + 458 * (1 - (1 - i / 15) ** 2))))
  await layer('dive', entrance, { palette: 172 })
  const spell = []
  for (const flame of [false, true]) {
    for (let i = 0; i < 12; i++) {
      const { x, y } = ray(i, 0, flame)
      const tag = flame ? 'breath' + i : 'shock' + i
      const test = flame ? 'mark == ' + i : 'inside(plot' + i + ',3,4)'
      await layer(
        tag,
        seq(4, (j) => ray(i, j, flame).buf),
        { palette: 128 },
      )
      spell.push(`   if (${test}) { ${tag}(frame,${x},${y}) }`)
    }
    kit.defs.push(`fn ${flame ? 'scorch' : 'volley'}(frame){\n${spell.join('\n')}\n}`)
    spell.length = 0
  }
  await layer('townStatus', seq(5, statusBar), { palette: 0 })
  await layer('purse', seq(100, goldBox), { palette: 0 })
  await layer(
    'yieldBox',
    seq(26, (i) => statBar(i, false)),
    { palette: 0 },
  )
  await layer(
    'powBox',
    seq(37, (i) => statBar(i, true)),
    { palette: 0 },
  )
  await layer('hearts', seq(5, lifeCount), { palette: 0 })
  await layer('bar', seq(81, bossHP), { palette: 0 })
  await layer('houseKey', control('House 3  /  Mill 5', 'E', gold, 151), { palette: 0 })
  await layer('towerKey', control('Tower 6  /  Keep 8', 'F', ice, 162), { palette: 0 })
  await layer('startKey', control('Call dragon', 'R', '#ff895d', 130), { palette: 0 })
  await layer('blastKey', control('Volley', 'F', ice, 104), { palette: 0 })
  await layer('shieldKey', control('Shield 3', 'R', gold, 111), { palette: 0 })
  await layer('won', card('CROWNFALL', 'THE SKY IS YOURS', 'E   /   LOOK BEYOND', gold))
  await layer('down', card('CROWNFALL', 'THE ISLE FELL', 'F   /   REBUILD', rose))
  await layer('rebuild', card('CROWNFALL', 'THE SKY IS YOURS', 'F   /   BUILD AGAIN', gold))
  await layer(
    'eclipse',
    svg(301, 46, pane(301, 46, label('HELIOTROPE AWAKENS', 150, 30, 19, cream, 'middle', 0.1), rose)),
  )
}
