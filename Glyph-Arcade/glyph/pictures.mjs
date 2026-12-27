import { invariant, range } from './binary.mjs'
import { bitmap } from './bitmap.mjs'
import { reject } from './parser.mjs'
import { constant, calc, clamp, nameOf } from './logic.mjs'
import { conditions, intersect, any } from './decisions.mjs'

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?+-/:'<>=%[](),#_|"
const shapes = `0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010
0f10101711110f 1111111f111111 0e04040404040e 0702020212120c 11121418141211 1010101010101f
111b1515111111 11191915131311 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211
0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 11111115151b11 11110a040a1111
11110a04040404 1f01020408101f 0e11131519110e 040c040404040e 0e11010204081f 1e01010e01011e
02060a121f0202 1f10101e01011e 0e10101e11110e 1f010204080808 0e11110e11110e 0e11110f01010e
00000000000606 04040404040004 0e110102040004 0004041f040400 0000001f000000 01010204081010
00040400040400 04040800000000 02040810080402 08040201020408 00001f001f0000 19190204081313
0e08080808080e 0e02020202020e 02040808080402 08040202020408 00000000040408 0a1f0a0a1f0a00 0000000000001f 04040404040404`.split(
  /\s+/,
)
export const letters = Object.fromEntries(
  [...alphabet].map((ch, i) => [ch, shapes[i].match(/../g).map((v) => parseInt(v, 16))]),
)
export function label(text, color, q = 1, site) {
  const rects = []
  for (let i = 0; i < text.length; i++) {
    const ch = text[i].toUpperCase()
    if (ch === ' ') continue
    if (!letters[ch]) reject(site, 'The 5x7 alphabet does not contain ' + ch)
    letters[ch].forEach((row, y) => {
      for (let x = 0; x < 5; x++)
        if (row & (16 >> x)) {
          let end = x + 1
          while (end < 5 && row & (16 >> end)) end++
          rects.push([(i * 6 + x) * q, y * q, (end - x) * q, q, color])
          x = end - 1
        }
    })
  }
  return rects
}
export function checkColor(hex, site) {
  if (typeof hex !== 'string' || !/^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(hex))
    reject(site, 'Expected a colour like "#ff8270", found ' + hex)
  return hex.toLowerCase()
}
export function raster(rows, palette, name) {
  invariant(
    Array.isArray(rows) &&
      rows.length > 0 &&
      rows.every((r) => typeof r === 'string' && r.length === rows[0].length && r.length),
    'The sprite ' + name + ' needs a nonempty rectangle of text',
  )
  const rects = []
  let prev = new Map()
  for (let y = 0; y < rows.length; y++) {
    const next = new Map(),
      row = rows[y]
    for (let x = 0; x < row.length;) {
      const ch = row[x]
      let end = x + 1
      while (row[end] === ch) end++
      if (ch !== '.') {
        const color = palette[ch]
        invariant(color, 'Sprite ' + name + ' uses unmapped colour ' + ch)
        const key = color + ':' + x + ':' + end
        if (prev.has(key)) prev.get(key)[3]++
        else rects.push([x, y, end - x, 1, color])
        next.set(key, prev.get(key) ?? rects.at(-1))
      }
      x = end
    }
    prev = next
  }
  return rects
}
export class Art {
  constructor(env) {
    this.env = env
    this.draw = []
    this.library = new Map()
    this.palette = {}
    for (const [ch, color] of Object.entries(env.project.palette || {})) {
      invariant(ch.length === 1 && ch !== '.', 'Palette keys must be single characters other than .')
      this.palette[ch] = checkColor(color)
    }
    this.nPixels = 0
    this.rectCount = 0
    this.block(env.draw, any())
    invariant(this.draw.length, 'Add a visible layer in draw')
  }
  asset(key, fn) {
    if (this.library.has(key)) return key
    const rects = fn()
    this.rectCount += rects.length
    invariant(
      this.rectCount < 400000,
      'Artwork has over 400,000 runs. Use smaller sprites or fewer colours.',
    )
    if (
      rects.some(
        ([x, y, w, h]) =>
          x < 0 || y < 0 || x + w > this.env.project.width * 4 || y + h > this.env.project.height * 4,
      )
    )
      reject(null, 'Artwork ' + key + ' is more than four screens wide or high')
    this.library.set(key, rects)
    return key
  }
  sprite(name, site) {
    const src = this.env.project.images?.[name]
    if (typeof src === 'string') {
      const id = 'image:' + name
      if (!this.library.has(id)) {
        const data = bitmap(src, name)
        this.imageBytes = (this.imageBytes || 0) + data.bytes.length
        if (this.imageBytes > 88 * 1024 * 1024) reject(site, 'Bitmap payload exceeds 88 MiB')
        this.library.set(id, data)
      }
      return id
    }
    const rows = this.env.project.sprites?.[name]
    if (!Array.isArray(rows)) reject(site, 'Unknown sprite ' + name)
    return this.asset('sprite:' + name, () => {
      this.nPixels += rows.length * (rows[0]?.length || 0)
      if (this.nPixels > 12000000) reject(site, 'Too many sprite pixels')
      return raster(rows, this.palette, name)
    })
  }
  map(name, site) {
    const m = this.env.maps.get(name)
    if (!m) reject(site, 'Unknown map ' + name)
    return this.asset('map:' + name, () => {
      const { tw, th, w, h } = m
      if (
        w * tw > this.env.project.width * 4 ||
        h * th > this.env.project.height * 4 ||
        w * h * tw * th > 2304000
      )
        reject(site, 'Map artwork is too large')
      const rows = []
      for (let y = 0; y < h; y++)
        for (let dy = 0; dy < th; dy++) {
          const parts = []
          for (let x = 0; x < w; x++) {
            const ch = m.cells[x + y * w],
              t = m.tiles[ch]
            if (!t || t === '.') parts.push('.'.repeat(tw))
            else {
              const tile = this.env.project.sprites?.[t]
              if (tile?.length !== th || tile[dy]?.length !== tw)
                reject(site, 'Tile ' + t + ' should be ' + tw + ' x ' + th + ' for ' + name)
              parts.push(tile[dy])
            }
          }
          rows.push(parts.join(''))
        }
      return raster(rows, this.palette, name)
    })
  }
  // Repeatedly place the layers above this instruction in a smaller viewport.
  // The copies share registers and command history with their parent.
  mirror(start, x, y, by, levels, site) {
    let previous = this.draw.slice(start)
    if (!previous.length) reject(site, 'mirror needs earlier layers in the same draw block')
    if (this.draw.length + previous.length * levels > 512)
      reject(site, 'Mirrors would exceed the 512 layer budget')
    for (let level = 0; level < levels; level++) {
      const next = previous.map((layer) => {
        const keys = layer.keys.map((key) =>
          this.asset('mirror:' + by + ':' + key, () => {
            if (!Array.isArray(this.library.get(key)))
              reject(
                site,
                'Use mirror on tiles, pixel sprites and drawn layers. Imported photographs need separate sizes.',
              )
            const out = [],
              small = (v) => Math.round(v / by)
            for (const [a, b, w, h, col] of this.library.get(key)) {
              const l = small(a),
                t = small(b),
                r = small(a + w),
                d = small(b + h)
              if (r > l && d > t) out.push([l, t, r - l, d - t, col])
            }
            return out
          }),
        )
        return {
          ...layer,
          keys,
          x: calc(site, 'mirrorX', (v) => x + Math.round(v / by), layer.x),
          y: calc(site, 'mirrorY', (v) => y + Math.round(v / by), layer.y),
        }
      })
      this.draw.push(...next)
      previous = next
    }
  }
  block(stmts, gate) {
    const env = this.env,
      blockStart = this.draw.length
    const num = (e) => {
      const n = env.expr(e)
      if (n.deps.includes(env.keySlot))
        reject(e, 'key is only available in tick. Save it in a variable to draw it.')
      return n
    }
    for (const s of stmts) {
      if (s.k === 'if') {
        const e = num(s.pred)
        this.block(s.yes, intersect(gate, conditions(env, e), s))
        if (s.no.length) this.block(s.no, intersect(gate, conditions(env, e, false), s))
        continue
      }
      if (s.k !== 'call') reject(s, 'draw is read only. Move state changes to tick.')
      const a = s.a
      const expect = (n, m = n) => {
        if (a.length < n || a.length > m)
          reject(s, s.v + ' expects ' + (n === m ? n : n + '–' + m) + ' arguments')
      }
      const literal = (i) => {
        if (a[i]?.k !== 'str') reject(s, 'Expected a quoted string')
        return a[i].v
      }
      const color = (i) => checkColor(literal(i), s)
      const val = (i, min = 1, max = 2048) => {
        const v = env.int(a[i])
        if (v < min || v > max) reject(s, 'Expected a constant from ' + min + ' to ' + max)
        return v
      }
      const push = (keys, x, y, frame = constant(0)) => {
        if (keys.length > 4096 || !keys.length) reject(s, 'Use between 1 and 4096 animation frames')
        if (this.draw.length >= 512) reject(s, 'At most 512 draw layers per scene')
        if (gate.length) this.draw.push({ keys, x, y, frame, gate, site: s })
      }
      const text = (txt, c, q) =>
        this.asset('type:' + JSON.stringify([txt, c, q]), () => label(txt, c, q, s))
      if (s.v === 'mirror') {
        expect(4)
        if (gate.length) this.mirror(blockStart, val(0, 0), val(1, 0), val(2, 2, 16), val(3, 1, 5), s)
      } else if (s.v === 'sprite' || s.v === 'map') {
        expect(3)
        push([this[s.v](nameOf(a[0]), s)], num(a[1]), num(a[2]))
      } else if (s.v === 'anim' || s.v === 'maps') {
        expect(4)
        const names = a[0].k === 'list' ? a[0].a.map(nameOf) : this.env.project.banks?.[nameOf(a[0])]
        if (!Array.isArray(names) || names.length > 4096 || names.some((v) => typeof v !== 'string'))
          reject(s, 'Expected a list of up to 4096 frames or a named animation bank')
        push(
          names.map((name) => this[s.v === 'anim' ? 'sprite' : 'map'](name, s)),
          num(a[2]),
          num(a[3]),
          num(a[1]),
        )
      } else if (s.v === 'text') {
        expect(4, 5)
        push([text(literal(0), color(3), a[4] ? val(4, 1, 12) : 1)], num(a[1]), num(a[2]))
      } else if (s.v === 'messages') {
        expect(5, 6)
        if (a[0].k !== 'list' || !a[0].a.every((r) => r.k === 'str')) reject(s, 'Use a list of strings')
        push(
          a[0].a.map((r) => text(r.v, color(4), a[5] ? val(5, 1, 12) : 1)),
          num(a[2]),
          num(a[3]),
          num(a[1]),
        )
      } else if (s.v === 'number') {
        expect(5, 6)
        const q = a[5] ? val(5, 1, 12) : 1,
          digits = val(1, 1, 7),
          e = num(a[0]),
          c = color(4)
        const keys = range(10).map((n) => text(String(n), c, q))
        for (let i = 0; i < digits; i++)
          push(
            keys,
            calc(s, 'x', (x) => x + i * 6 * q, num(a[2])),
            num(a[3]),
            calc(s, 'digit', (v) => Math.floor(Math.abs(v) / 10 ** (digits - i - 1)) % 10, e),
          )
      } else if (s.v === 'rect') {
        expect(5)
        const w = val(2),
          h = val(3),
          c = color(4)
        push([this.asset('rect:' + w + ':' + h + c, () => [[0, 0, w, h, c]])], num(a[0]), num(a[1]))
      } else if (s.v === 'meter') {
        expect(8)
        const max = val(1, 1, 200),
          w = val(4),
          h = val(5),
          fg = color(6),
          bg = color(7)
        const keys = range(max + 1).map((i) =>
          this.asset('meter:' + JSON.stringify([max, i, w, h, fg, bg]), () => [
            [0, 0, w, h, bg],
            [0, 0, Math.round((w * i) / max), h, fg],
          ]),
        )
        push(
          keys,
          num(a[2]),
          num(a[3]),
          calc(s, 'meter', (v) => clamp(v, 0, max), num(a[0])),
        )
      } else reject(s, 'Unknown draw operation ' + s.v)
    }
  }
}
