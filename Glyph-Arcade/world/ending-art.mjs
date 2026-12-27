// The portal is an animated foreground layer. The final dolly uses nested
// copies of the room. The tiny village is still chosen by the plot registers.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { out, pad } from './plates.mjs'
import { seq, table, svg } from './pack.mjs'
import { random, disk } from './fx.mjs'
import { landscape, building, battleSpot, depthOrder, file } from './isle-art.mjs'
const R = Math.round,
  clamp = (x) => Math.max(0, Math.min(1, x))
const lens = JSON.parse(fs.readFileSync(path.join(out, 'desk', 'aperture.json')))
const archive = (i) => path.join(out, 'desk', pad(i) + '.jpg')
function portal(i) {
  if (i === 0 || i === 25) return svg(768, 432, '')

  const u = i / 25,
    s = 1 - Math.abs(1 - u * 2),
    v = Math.min(1, 1.54 * s)
  const rand = random(1213)
  const line = ['#77fff6', '#39b6fe', '#ffc33a', '#f7faff', '#db72ff']
  const glare = disk('p', [
    [0, '#ffffff', 1],
    [0.13, '#fffcec', 1],
    [0.32, '#aefff8', 0.93],
    [0.66, '#239cda', 0.47],
    [1, '#394cff', 0],
  ])
  const flash = disk('f', [
    [0, '#fff', 1],
    [0.12, '#faffef', 1],
    [0.45, '#9dfffe', 0.81],
    [1, '#43ffff', 0],
  ])
  const x0 = 384,
    y0 = 216
  let g = `<defs>${glare}${flash}</defs><rect width="768" height="432" fill="#030923" opacity="${s * s}"/>`
  g += `<g transform="translate(384 216)" opacity="${v}">`
  for (let j = 0; j < 126; j++) {
    const a = rand() * 6.28319,
      d = rand(),
      r = 13 + Math.pow((d + u * 0.92) % 1, 2) * 497
    const dr = r * (1.19 + rand() * 0.55),
      w = rand() * 2 + 0.38
    g += `<path d="M${Math.sin(a) * r} ${Math.cos(a) * r}L${Math.sin(a) * dr} ${Math.cos(a) * dr}" stroke="${line[j % 5]}" stroke-width="${w}" opacity="${0.12 + rand() * 0.77}"/>`
  }
  for (let j = 0; j < 5; j++) {
    const k = (u + j / 5) % 1,
      t = (1 - k) * 1.86 + 0.41,
      L = 44 + Math.pow(k, 2.62) * 501,
      h = L * 0.5625
    const col = line[j % 5]
    g += `<g transform="rotate(${k * k * 46 - 9})" opacity="${Math.min(1, k * 3)}">
    <rect x="${-L}" y="${-h}" width="${2 * L}" height="${2 * h}" rx="${3 + k * 18}" fill="none" stroke="${col}" stroke-width="${2 + 5 * k}" opacity=".38"/>
    <rect x="${-L}" y="${-h}" width="${2 * L}" height="${2 * h}" rx="${3 + k * 18}" fill="none" stroke="white" stroke-width="${0.6 + 1.92 * k}"/>
    <path d="M${-L} ${-h + 32}v-32h51 M${L} ${h - 32}v32h-51" fill="none" stroke="${col}" stroke-width="${6 * k}"/>
    </g>`
  }
  const width = 42 + Math.pow(s, 4.34) * 1007
  g += `<circle r="${width}" fill="url(#p)"/><ellipse rx="${Math.min(561, width * 4)}" ry="${4 + 25 * s}" fill="url(#f)"/></g>
 <rect width="768" height="432" fill="#f5ffff" opacity="${clamp((s - 0.8) * 6.42)}"/>`
  return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="768" height="432">' + g + '</svg>')
}
const depth = [
  { name: 'fullSize', start: 0, end: 24 },
  { name: 'levelOne', start: 24, end: 36 },
  { name: 'levelTwo', start: 36, end: 44 },
  { name: 'levelThree', start: 44, end: 48 },
]
function projection(frame) {
  let box = 768
  const rects = []
  for (const layer of depth) {
    if (frame < layer.start) break
    const i = R(24 * clamp((frame - layer.start) / (layer.end - layer.start)))
    const width = R((box * lens[i]) / 768)
    rects.push({ i, outer: box, w: width, h: R((width * 9) / 16) })
    box = width
  }
  return rects
}
const positions = seq(49, (i) => projection(i).at(-1))
async function roomFrames(kit) {
  const sky = await landscape()
  const island = await sharp(file('base')).resize(628).png().toBuffer()
  const screen = await sharp(sky)
    .composite([{ input: island, left: 70, top: 91 }])
    .png()
    .toBuffer()
  let view = `fn recess(clock) {\n`
  for (const [d, { name, start, end }] of depth.entries()) {
    const frames = []
    for (let t = start; t <= end; t++) {
      const { w, h, outer, i } = projection(t)[d],
        oh = R((outer * 9) / 16)
      const crt = await sharp(screen).resize(w, h, { fit: 'fill' }).png().toBuffer()
      const image = await sharp(archive(i))
        .resize(outer, oh, { fit: 'fill' })
        .composite([{ input: crt, left: Math.floor((outer - w) / 2), top: Math.floor((oh - h) / 2) }])
        .removeAlpha()
        .png()
        .toBuffer()
      frames.push(image)
    }
    const a = projection(start)[d].outer,
      L = Math.floor((768 - a) / 2),
      T = Math.floor((432 - R((a * 9) / 16)) / 2)
    // Store the largest photographic plates as JPEG.
    if (d === 0) {
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 4; x++) {
          const names = await Promise.all(
            frames.map(async (v, i) => {
              const jpg = await sharp(v)
                .extract({
                  left: 192 * x,
                  top: 144 * y,
                  width: x === 3 ? 192 : 194,
                  height: y === 2 ? 144 : 146,
                })
                .jpeg({ quality: 86, mozjpeg: true })
                .toBuffer()
              return kit.add('withdraw' + x + '_' + y + '_' + i, jpg)
            }),
          )
          const id = kit.bank('withdraw' + x + '_' + y, names)
          view += `   anim(${id},min(clock,24),${192 * x},${144 * y})\n`
        }
    } else {
      await kit.layer(name, frames, { bleed: 2, palette: 232 })
      view += `   if (clock >= ${start}) { ${name}(min(clock-${start},${end - start}), ${L}, ${T}) }\n`
    }
  }
  // Six building states at every display size. Origin remains at the
  // bottom of each structure, including the miniature views.
  const tower = []
  for (let state = 0; state < 6; state++) {
    const src = await building(state, (state * 2) % 10)
    for (const { w } of positions) {
      const extent = Math.max(2, R((152 * w) / 768))
      const left = 76 - Math.floor(extent / 2),
        top = 119 - R((119 * w) / 768)
      tower.push(
        await sharp(src)
          .resize(extent, extent)
          .extend({
            left,
            top,
            right: 152 - left - extent,
            bottom: 152 - top - extent,
            background: '#00000000',
          })
          .png()
          .toBuffer(),
      )
    }
  }
  await kit.layer('miniature', tower)
  let arrays = ''
  for (const i of depthOrder) {
    const [x, y] = battleSpot[i]
    arrays += table(
      'microX' + i,
      positions.map(({ w }) => 308 + R(((x - 384) * w) / 768)),
    )
    arrays += table(
      'microY' + i,
      positions.map(({ w }) => 97 + R(((y - 216) * w) / 768)),
    )
    view += `   miniature(plot${i}*49+clock,microX${i}[clock],microY${i}[clock])\n`
  }
  kit.defs.push(arrays + view + '}')
}
export async function build(kit) {
  await kit.layer('portal', seq(26, portal), { align: true, palette: 120 })
  await roomFrames(kit)
  kit.defs.push(`
fn finishRank(n,x,y) { result(n,x,y) }
fn transit(n) { portal(n,0,0) }
fn recurse(){ recess(min(timer,48)) }
`)
}
