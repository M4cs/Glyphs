import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Resvg } from '@resvg/resvg-js'
import { tileset, out, pad } from './plates.mjs'

export const seq = (n, fn = (i) => i) => Array.from({ length: n }, (_, i) => fn(i))
export const series = (name, n) => seq(n, (i) => fs.readFileSync(path.join(out, name + i + '.png')))
export const label = (str, x, y, size, color = '#ffffff', anchor = 'start', spacing = 0, mono = false) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-family="' +
  (mono ? 'IBM Plex Mono SemiBold' : 'Space Grotesk Light') +
  '" text-anchor="' +
  anchor +
  '" font-size="' +
  size +
  '" letter-spacing="' +
  spacing +
  '" fill="' +
  color +
  '">' +
  str +
  '</text>'
export const svg = (w, h, g) =>
  Buffer.from(
    new Resvg(
      '<svg xmlns="http://www.w3.org/2000/svg" height="' + h + '" width="' + w + '">' + g + '</svg>',
      {
        font: {
          loadSystemFonts: false,
          fontFiles: ['space.ttf', 'mono.ttf'].map((f) => path.join(out, 'type', f)),
          defaultFontFamily: 'Space Grotesk Light',
        },
      },
    )
      .render()
      .asPng(),
  )
export const table = (name, values) => 'table ' + name + ' = [' + values.join(', ') + ']\n'
export const dial = (r, count, majorEvery = 3, major = 8, minor = 4, width = 1, color = '#fff') =>
  seq(count, (i) => {
    const a = (i * 2 * Math.PI) / count,
      d = r - (i % majorEvery ? minor : major)
    return (
      '<line x1="' +
      r * Math.sin(a) +
      '" y1="' +
      r * Math.cos(a) +
      '" x2="' +
      d * Math.sin(a) +
      '" y2="' +
      d * Math.cos(a) +
      '" stroke-width="' +
      width +
      '" stroke="' +
      color +
      '"/>'
    )
  }).join('')
export const pathOf = (ps, close = false) =>
  'M' + ps.map((p) => p.map((x) => Math.round(x * 100) / 100).join(',')).join('L') + (close ? 'Z' : '')
const imgCache = path.join(out, 'sprite-cache')
fs.mkdirSync(imgCache, { recursive: true })
const idOf = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 32)
export function factory() {
  const images = {},
    banks = {},
    defs = [],
    used = new Map(),
    report = []
  function add(tag, bytes) {
    const key = idOf(bytes)
    if (used.has(key)) return used.get(key)
    if (images[tag]) throw Error('Duplicate image ' + tag)
    images[tag] = bytes.toString('base64')
    used.set(key, tag)
    return tag
  }
  function bank(tag, list) {
    if (banks[tag]) throw Error('Duplicate bank ' + tag)
    banks[tag] = list
    return tag
  }
  // Panoramas produce 3 banks, indexed by position * 16 + screen sector.
  // Standard views use 12 banks, each indexed by the course position.
  function landscape(tag, name, count, pano = false) {
    const { cache } = tileset(name)
    const load = (n, x, y) =>
      add(
        tag + 'F' + n + 'X' + x + 'Y' + y,
        fs.readFileSync(path.join(cache, pad(n) + '-' + x + '-' + y + '.jpg')),
      )
    const lines = ['fn ' + tag + '(frame' + (pano ? ', yaw' : '') + ') {']
    for (let y = 0; y < 3; y++) {
      if (pano)
        bank(
          tag + y,
          seq(count * 16, (i) => load(i >> 4, i % 16, y)),
        )
      for (let x = 0; x < (pano ? 5 : 4); x++) {
        const left = x * 192,
          top = y * 144
        if (pano)
          lines.push(
            '   anim(' +
              tag +
              y +
              ', ' +
              (x ? 'frame / 16 * 16 + (frame + ' + x + ') % 16' : 'frame') +
              ', ' +
              left +
              ' - 24 * (yaw % 8), ' +
              top +
              ')',
          )
        else
          lines.push(
            '   anim(' +
              bank(
                tag + x + '_' + y,
                seq(count, (i) => load(i, x, y)),
              ) +
              ', frame, ' +
              left +
              ', ' +
              top +
              ')',
          )
      }
    }
    defs.push(lines.join('\n') + '\n}')
  }
  // Each RGBA layer is cropped to shared alpha bounds and cut into chunks
  // smaller than the browser glyph cache. Skip cells empty in every pose.
  async function layer(tag, source, options = {}) {
    const single = !Array.isArray(source),
      frames = single ? [source] : source
    const { limit = 192, palette = 240, trim = true, align = false, bleed = 0 } = options
    let w,
      h,
      x0 = 1e6,
      y0 = 1e6,
      x1 = 0,
      y1 = 0
    const raws = []
    for (const buf of frames) {
      const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      if (w && (w !== info.width || h !== info.height)) throw Error('Different pose sizes for ' + tag)
      w = info.width
      h = info.height
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (data[4 * (y * w + x) + 3]) {
            x0 = Math.min(x0, x)
            y0 = Math.min(y0, y)
            x1 = Math.max(x1, x + 1)
            y1 = Math.max(y1, y + 1)
          }
        }
      raws.push(data)
    }
    if (!trim || align) {
      x0 = y0 = 0
      x1 = w
      y1 = h
    }
    if (x1 <= x0 || y1 <= y0) throw Error('Completely empty layer ' + tag)
    const lines = ['fn ' + tag + '(' + (single ? '' : 'pose, ') + 'left, top) {']
    let index = 0,
      bytes = 0
    const dx = align ? 192 : Math.ceil((x1 - x0) / Math.ceil((x1 - x0) / limit)),
      dy = align ? 144 : Math.ceil((y1 - y0) / Math.ceil((y1 - y0) / limit))
    for (let y = y0; y < y1; y += dy)
      for (let x = x0; x < x1; x += dx) {
        const width = Math.min(dx + bleed, x1 - x),
          height = Math.min(dy + bleed, y1 - y)
        const parts = raws.map((data) => {
          const slice = Buffer.alloc(width * height * 4)
          let visible = false
          for (let j = 0; j < height; j++) {
            const off = ((y + j) * w + x) * 4
            data.copy(slice, j * width * 4, off, off + width * 4)
          }
          for (let m = 3; m < slice.length; m += 4)
            if (slice[m]) {
              visible = true
              break
            }
          return visible ? slice : null
        })
        if (!parts.some((v) => v)) continue
        const base = 'z' + tag + '_' + index++
        const keys = []
        for (let i = 0; i < parts.length; i += 12) {
          const list = await Promise.all(
            parts.slice(i, i + 12).map(async (buf, j) => {
              if (!buf) buf = Buffer.alloc(width * height * 4)
              const filename = path.join(imgCache, [width, height, palette, idOf(buf)].join('_') + '.png')
              let png
              if (fs.existsSync(filename)) png = fs.readFileSync(filename)
              else {
                const t = sharp(buf, { raw: { width, height, channels: 4 } })
                const opts = palette ? { palette: true, colours: palette, effort: 3, dither: 0.41 } : {}
                png = await t.png(opts).toBuffer()
                fs.writeFileSync(filename, png)
              }
              bytes += png.length
              return png
            }),
          )
          // Assign canonical names in frame order, independently of PNG encoding times.
          keys.push(...list.map((png, j) => add(base + 'p' + (i + j), png)))
        }
        const staticKey = keys.every((v) => v === keys[0])
        lines.push(
          '   ' +
            (staticKey ? 'sprite(' + keys[0] : 'anim(' + bank(base, keys) + ', pose') +
            ', left + ' +
            x +
            ', top + ' +
            y +
            ')',
        )
      }
    report.push([tag, index, bytes])
    defs.push(lines.join('\n') + '\n}')
    return { width: w, height: h, count: index }
  }
  return {
    images,
    banks,
    defs,
    report,
    add,
    bank,
    layer,
    landscape,
    code: () => defs.join('\n\n') + '\n',
  }
}
