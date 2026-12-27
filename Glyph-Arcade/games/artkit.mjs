// Build-time pixel tools for the cartridges. The exported project stores
// ordinary indexed rows that the Studio can edit independently of this code.
import { letters } from '../glyph/pictures.mjs'
export function random(seed) {
  let word = seed >>> 0
  return (lo = 0, hi = 1) => {
    word = (Math.imul(word, 1664525) + 1013904223) >>> 0
    return lo + Math.floor((word / 4294967296) * (hi - lo + 1))
  }
}
export function mix(a, b, t) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
export function artKit(project) {
  const names = new Map(Object.entries(project.palette).map(([char, c]) => [c, char]))
  let next = 65
  function ink(color) {
    if (!color) return '.'
    if (names.has(color)) return names.get(color)
    while ((next > 122 && next < 0xe000) || (next > 90 && next < 97)) next = next > 122 ? 0xe000 : 97
    while (project.palette[String.fromCharCode(next)]) next++
    if (next >= 0xf8ff) throw Error('Palette overflow')
    const key = String.fromCharCode(next++)
    names.set(color, key)
    project.palette[key] = color
    return key
  }
  function make(name, w, h, fn, seed = 42) {
    const a = Array.from({ length: h }, () => new Array(w).fill('.'))
    const rand = random(seed)
    function pixel(x, y, color) {
      x = Math.round(x)
      y = Math.round(y)
      if (y >= 0 && y < h && x >= 0 && x < w) a[y][x] = ink(color)
    }
    function box(x, y, width, height, color) {
      const x0 = Math.max(0, Math.round(x)),
        x1 = Math.min(w, Math.round(x + width))
      if (x0 >= x1) return
      for (let j = Math.max(Math.round(y), 0); j < Math.min(h, Math.round(y + height)); j++)
        a[j].fill(ink(color), x0, x1)
    }
    function line(x, y, u, v, c, t = 1) {
      const n = Math.max(1, Math.round(Math.max(Math.abs(u - x), Math.abs(v - y))))
      for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, t, t, c)
    }
    function ellipse(x, y, rx, ry, c) {
      for (let j = Math.ceil(-ry); j <= ry; j++) {
        const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry || 1))))
        box(x - dx, y + j, dx * 2 + 1, 1, c)
      }
    }
    function poly(c, ...points) {
      const ys = points.map((p) => p[1])
      for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
        const xs = []
        for (let i = 0; i < points.length; i++) {
          const [x1, y1] = points[i],
            [x2, y2] = points[(i + 1) % points.length]
          if (y1 <= y !== y2 <= y) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
        }
        xs.sort((a, b) => a - b)
        for (let i = 0; i < xs.length; i += 2) box(xs[i], y, xs[i + 1] - xs[i] + 1, 1, c)
      }
    }
    function badge(x, y, w, h, stroke, fill) {
      box(x + 2, y, w - 4, h, stroke)
      box(x, y + 2, w, h - 4, stroke)
      box(x + 2, y + 1, w - 4, h - 2, fill)
      box(x + 1, y + 2, w - 2, h - 4, fill)
    }
    function shine(x, y, r, c) {
      line(x - r, y, x + r, y, c)
      line(x, y - r, x, y + r, c)
      if (r >= 3) box(x - 1, y - 1, 3, 3, c)
    }
    function lettersAt(x, y, text, color, scale = 1, align = 'left') {
      if (align === 'center') x -= Math.floor(((text.length * 6 - 1) * scale) / 2)
      if (align === 'right') x -= (text.length * 6 - 1) * scale
      for (const ch of text.toUpperCase()) {
        letters[ch]?.forEach((bits, j) => {
          for (let i = 0; i < 5; i++)
            if (bits & (16 >> i)) box(x + i * scale, y + j * scale, scale, scale, color)
        })
        x += scale * 6
      }
    }
    function stamp(asset, x, y, flip = false) {
      const src = project.sprites[asset]
      if (!src) throw Error('Missing ' + asset)
      src.forEach((row, j) =>
        [...row].forEach((cell, i) => {
          const tx = x + (flip ? row.length - i - 1 : i)
          if (cell !== '.' && a[y + j] && tx >= 0 && tx < w) a[y + j][tx] = cell
        }),
      )
    }
    function pixels(x, y, art, palette, scale = 1, flip = false) {
      art.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          if (palette[ch])
            box(x + (flip ? row.length - 1 - i : i) * scale, y + j * scale, scale, scale, palette[ch])
        }),
      )
    }
    function stripes(y, h, colors) {
      colors.forEach((c, i) =>
        box(0, y + Math.floor((h * i) / colors.length), w, Math.ceil(h / colors.length) + 1, c),
      )
    }
    fn({
      pixel,
      box,
      line,
      ellipse,
      poly,
      badge,
      shine,
      text: lettersAt,
      stamp,
      pixels,
      stripes,
      rand,
      w,
      h,
    })
    project.sprites[name] = a.map((row) => row.join(''))
  }
  return make
}
