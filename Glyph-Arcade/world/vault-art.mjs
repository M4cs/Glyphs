import sharp from 'sharp'
import { svg, label, seq, series, table, dial, pathOf } from './pack.mjs'
import { blast, borderFx, impact, shade, random, disk } from './fx.mjs'
const ice = '#6efffb',
  sun = '#ffda68',
  dark = '#061626'
const mono = (t, x, y, s = 10, c = '#fff', anchor = 'start', spacing = 1) =>
  label(t, x, y, s, c, anchor, spacing, true)
function plate(dest = 0) {
  const gold = `<path fill="${sun}" d="M0 0H3V42H0Z"/><path fill="${dark}" fill-opacity=".85" d="M3 0 H187L177 42H3Z"/>`
  const msg = ['BREAK THE LOCKS', 'BREAK THE LOCKS', 'BREAK THE LOCKS', 'REACH THE GATE'][dest]
  return svg(
    188,
    43,
    gold +
      label('SUN VAULT', 13, 18, 16, '#fff', 'start', -0.28) +
      mono(msg, 13, 33, 10.3, sun, 'start', 0.88) +
      seq(
        3,
        (i) =>
          `<path d="M${133 + i * 16} 7l6 6l-6 6l-6 -6Z" fill="${i < dest ? sun : '#1a2535'}" stroke="${sun}" stroke-width="1.45"/>`,
      ).join(''),
  )
}
function radar() {
  return svg(
    94,
    98,
    `
 <g transform="translate(47 50)">
 <circle r="43" fill="${dark}" opacity=".80"/>
 <circle r="41" stroke="#a2f6f9" stroke-opacity=".35" stroke-width=".8" fill="none"/>
 <circle r="31" stroke="#d3e6ff" stroke-opacity=".22" stroke-width=".8" fill="none"/>
 ${dial(44, 36, 9, 7, 2, 0.95, '#e4f1fa')}
 <path d="M0 27V11H-15V-9H15V11H0 M0-9V-25" fill="none" stroke="#6a809b" stroke-width="5"/>
 <path d="M0 27V11H-15V-9H15V11H0 M0-9V-25" fill="none" stroke="#c4d5e8" stroke-width="1.4"/>
 <path fill="${sun}" d="M0-30l4 5l-4 5l-4-5z"/>
 <path fill="${ice}" d="M-31 33h-9v-9h3v6h6z M31 -33h9v9h-3v-6h-6z"/>
 </g>`,
  )
}
function suit(life) {
  const g = life > 1 ? ice : '#ff8362'
  return svg(
    188,
    46,
    `<path d="M0 0H114L122 13H188L177 46H0Z" fill="${dark}" fill-opacity=".9"/>
 <path d="M8 12l10-4 10 4v8q0 8-10 14q-10-6-10-14z" stroke="${g}" stroke-width="2" fill="none"/>
 <path d="M18 12l6 2v6q0 5-6 10z" fill="${g}"/>
 ${mono('AEGIS', 37, 13, 10, g, 'start', 2)}${label(String(20 * life).padStart(3, '0'), 37, 38, 27, '#fff', 'start', -0.7)}
 ${seq(5, (i) => `<path d="M${93 + i * 17} 20h14l-5 18h-14z" fill="${i < life ? g : '#3c4e63'}"/>`).join('')}`,
  )
}
function ammo(heat) {
  return svg(
    168,
    46,
    `<path d="M0 13H31L39 0H168V46H9Z" fill="${dark}" fill-opacity=".89"/>
 ${mono('K-7    /    PULSE', 46, 13, 10, sun, 'start', 1.13)}
 <path d="M19 20h8l-4 6h5l-11 14l3-10h-5z" fill="${sun}"/>
 ${seq(8, (i) => `<path d="M${36 + i * 15} 21h12l-4 16h-12z" fill="${i * 2 < heat ? '#825454' : sun}"/>`).join('')}`,
  )
}
function cross(hit) {
  const strokes = seq(
    4,
    (j) => `<g transform="rotate(${j * 90})">
 <path d="M0 -7V-16" stroke="#0c0a0e" stroke-opacity=".6" stroke-width="4"/>
 <path d="M0 -7V-16" stroke="white" stroke-width="1.8"/>
 ${hit ? '<path d="M10 10l8 8" stroke="#f7ff98" stroke-width="3"/>' : ''}</g>`,
  ).join('')
  return svg(
    44,
    44,
    `<g transform="translate(22 22)">${strokes}<circle r="2.6" stroke="#110c18" stroke-width=".9" fill="#fffeb5"/></g>`,
  )
}
function flash(k) {
  const g = disk('bolt', [
    [0, '#fff', 1],
    [0.19, '#fff', 1],
    [0.37, ice, 0.98],
    [0.65, '#2d88ff', 0.52],
    [1, ice, 0],
  ])
  return svg(
    192,
    166,
    `<defs>${g}</defs><g opacity="${1 - 0.36 * k}">
 <path d="M109 132L54 48L145 111Z" fill="#1aaaff" opacity=".67"/>
 <path d="M111 131L56 51L127 126Z" fill="#c3ffff"/>
 <path d="M115 129L56 51L125 125Z" fill="#ffffff"/>
 <ellipse rx="74" ry="53" cx="112" cy="103" fill="url(#bolt)" />
 <ellipse rx="91" ry="9" cx="96" cy="102" fill="url(#bolt)"/>
 ${seq(14, (i) => `<path d="M108 102l${-50 - Math.sin(6.1 * i) * 33} ${Math.cos(i) * 37}l27 5z" transform="rotate(${i * 25.5} 108 102)" fill="${i % 2 ? ice : '#fff'}" opacity=".72"/>`).join('')}</g>`,
  )
}
function targetHp(hp) {
  return svg(
    91,
    13,
    `<path d="M0 1H90L85 12H5Z" fill="#190d19" fill-opacity=".93"/>${seq(3, (i) => `<rect x="${7 + i * 26}" y="4" width="24" height="5" fill="${i < hp ? '#ff4425' : '#6a3749'}"/>`).join('')}`,
  )
}
function warning(k) {
  return svg(
    159,
    25,
    `<path d="M0 0H159L150 25H9Z" fill="#831b1c" opacity=".91"/>
 ${mono('INCOMING', 79, 13, 11.5, '#fff', 'middle', 2)}
 <path d="M${15 + k * 5} 19H${144 - k * 5}" stroke="#ffdf97" stroke-width="3"/>`,
  )
}
function debris(k) {
  const r = random(1217)
  return svg(
    768,
    432,
    seq(44, (i) => {
      const x = (r() * 768 + (i % 2 ? -1 : 1) * k * 8 + 768) % 768,
        y = (r() * 432 + k * 5) % 432,
        c = i % 3 ? '#ff9341' : '#fffaa3'
      const scale = 0.3 + r() * 1.14
      return `<path d="M0 0l5 -1l-1 2l-3 1z" fill="${c}" opacity=".85" transform="translate(${x} ${y}) rotate(${i * 109 + k * 13}) scale(${scale})"/>`
    }).join(''),
  )
}
export const sizes = [98, 114, 132, 152, 178, 208, 242, 282, 328, 382, 444, 516]
export async function gear(kit) {
  const { layer } = kit
  kit.landscape('courtyard', 'ruin', 112, true)
  await layer('rifle', series('cockpit/gun', 4))
  const poses = series('cockpit/iris', 10),
    frames = []
  // The same centre and rotation pivot at all distances.
  for (const w of sizes)
    for (const pose of poses) {
      const h = Math.round((392 * w) / 540)
      const left = Math.floor((516 - w) / 2),
        top = Math.round(190 - (197 * w) / 540)
      const buf = await sharp(pose)
        .resize(w, h)
        .extend({ left, right: 516 - left - w, top, bottom: 380 - h - top, background: '#00000000' })
        .png()
        .toBuffer()
      frames.push(buf)
    }
  await layer('guardian', frames, { palette: 144 })
  await layer('shadow', shade(), { palette: 44, align: true })
  await layer('barrier', borderFx(), { palette: 56, align: true })
  await layer('breach', borderFx(true), { palette: 48, align: true })
  await layer(
    'flare',
    seq(10, (i) => blast(i)),
    { palette: 160 },
  )
  await layer(
    'hitSpark',
    seq(4, (i) => impact(i)),
  )
  await layer('beam', seq(2, flash))
  await layer('sparks', seq(12, debris), { align: true })
  await layer('mission', seq(4, plate), { palette: 0 })
  await layer('scanner', radar(), { palette: 0 })
  await layer(
    'bearing',
    seq(32, (i) =>
      svg(
        26,
        26,
        `<path transform="translate(13 13) rotate(${i * 11.25})" d="M0-10L6 6L0 3L-6 6Z" fill="${ice}" stroke="#0a1522" stroke-width="1.55"/>`,
      ),
    ),
    { palette: 0 },
  )
  await layer('integrity', seq(6, suit), { palette: 0 })
  await layer('charge', seq(16, ammo), { palette: 0 })
  await layer('aiming', seq(2, cross), { palette: 0 })
  await layer('target', seq(4, targetHp), { palette: 0 })
  await layer('incoming', seq(13, warning), { palette: 0 })
  await layer(
    'defeat',
    svg(
      376,
      116,
      `<path d="M16 0H376L360 116H0Z" fill="${dark}" fill-opacity=".9"/>${label('SIGNAL LOST', 188, 56, 38, '#ffd080', 'middle', -1)}${mono('PRESS  F  TO RESTART', 188, 86, 15, '#fff', 'middle', 2)}`,
    ),
  )
}

export async function extras(kit) {
  await kit.layer(
    'routeMark',
    ['PICK A SIDE', 'TURN LEFT', 'TURN RIGHT'].map((str, k) =>
      svg(
        176,
        29,
        `<path d="M7 1H176L169 28H0Z" fill="${dark}" opacity=".76"/>
 ${k === 2 ? '' : '<path d="M24 8L17 14L24 20M30 8L23 14L30 20" stroke="#ffd75b" stroke-width="2" fill="none"/>'}
 ${k === 1 ? '' : '<path d="M152 8L159 14L152 20M146 8L153 14L146 20" stroke="#ffd75b" stroke-width="2" fill="none"/>'}
 ${mono(str, 88, 19, 12, '#ffffff', 'middle', 1.1)}`,
      ),
    ),
    { palette: 0 },
  )
  await kit.layer(
    'unlocked',
    svg(
      384,
      112,
      `<path d="M18 0H384L366 112H0Z" fill="${dark}" fill-opacity=".91"/>
 <path d="M19 0H384L383 4H18Z" fill="${sun}"/>
 ${label('VAULT OPEN', 192, 52, 37, sun, 'middle', -1)}
 ${mono('ALL LOCKS BROKEN', 192, 73, 13, '#fff', 'middle', 2)}
 ${mono('F   /   REPLAY', 192, 97, 11, ice, 'middle', 1.4)}`,
    ),
  )
}
