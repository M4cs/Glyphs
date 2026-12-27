import { mix } from './artkit.mjs'
import { tower } from './vaultart.mjs'
const ink = '#100f27',
  night = '#1f1d3a',
  peach = '#ffb57a',
  ivory = '#fff4c7',
  lemon = '#ffe788',
  rose = '#ff4164',
  sea = '#33ffe0',
  pearl = '#ddfffa'
export const sky = [
  '#401c61',
  '#652c74',
  '#934075',
  '#ce5070',
  '#f56561',
  '#ff855d',
  '#ffa45f',
  '#ffbd6d',
  '#ffd07b',
  '#ffe298',
  '#ffecb2',
]
export function gradients(c, y, h, colors, n) {
  const { box, w, rand } = c
  const steps = Array.from({ length: n }, (_, i) => {
    const q = ((colors.length - 1) * i) / (n - 1),
      a = Math.min(colors.length - 2, Math.floor(q))
    return mix(colors[a], colors[a + 1], q - a)
  })
  for (let j = 0; j < n; j++) {
    const sy = y + Math.floor((j * h) / n),
      end = y + Math.floor(((j + 1) * h) / n)
    box(0, sy, w, end - sy, steps[j])
    if (j > 0) for (let k = 0; k < w / 8; k++) box(rand(0, w - 1), sy - 1, rand(1, 12), 1, steps[j])
  }
}
function skyline(c) {
  const { box, w, ellipse, pixel, line, shine, rand } = c
  gradients(c, 0, 145, sky, 36)
  box(0, 145, 384, 71, '#ffedb6')
  for (let j = 0; j < 70; j++) {
    const x = rand(6, 380),
      y = rand(2, 60)
    if (j % 13 === 0) shine(x, y, 1, ivory)
    else pixel(x, y, rand() ? peach : ivory)
  }
  // Huge eclipsed sun.
  for (const [r, k] of [
    [46, '#ff9957'],
    [43, '#ffba60'],
    [41, '#ffdf7d'],
    [39, '#fff0a2'],
    [37, '#ffffdc'],
  ])
    ellipse(257, 84, r, r, k)
  for (let j = 0; j < 7; j++) {
    const y = 91 + j * 5
    box(214, y, 86, 1 + j / 4, ['#ffca72', '#ffce77', '#ffd783', '#ffde8e'][j % 4])
  }
  for (let j = 0; j < 5; j++) {
    const x = rand(40, w - 120),
      y = rand(6, 45)
    line(x, y, x + 21, y - 7, '#ff9b9c')
    pixel(x - 1, y, ivory)
  }
}
export function mist(c, x, y, r, shade, body, edge, tip) {
  const { ellipse, rand, box } = c
  const circles = []
  for (let i = -6; i <= 6; i++) {
    const h = Math.round((r * (1.2 - Math.abs(i) * 0.15) * rand(4, 9)) / 9)
    circles.push([x + i * r * 0.39, y, Math.max(2, h * 1.2), Math.max(1, h)])
  }
  for (const [x, y, a, b] of circles) ellipse(x, y, a, b, tip)
  for (const [x, y, a, b] of circles) ellipse(x, y + 2, a + 0.5, b, edge)
  for (const [x, y, a, b] of circles) ellipse(x - 2, y + 3, a, b - 1, body)
  for (let j = 0; j < 6; j++) {
    const xx = rand(-r * 2, r)
    box(x + xx, y + rand(2, 7), rand(6, r), 1, shade)
  }
  box(x - r * 2.9, y + 2, r * 6, 2, edge)
  box(x + r, y - 1, r * 2.4, 1, tip)
}
export function peaks(c, x0, base, width, h, a, b, d, snow) {
  const { poly, rand, line, pixel } = c
  let x = x0,
    y = base
  while (x < c.w) {
    const rise = rand(Math.ceil(width * 0.3), width)
    const top = x + rise,
      peak = base - rand((h * 0.25) | 0, h),
      end = top + rand((rise * 0.5) | 0, rise * 2),
      ny = base - rand(0, (h / 7) | 0)
    poly(a, [x, y], [top, peak], [end, ny], [end, base + 10], [x, base + 10])
    const zig = rand(-5, 6)
    poly(
      b,
      [top, peak],
      [top - 2 + zig, peak + 7],
      [top + zig, peak + 10],
      [top - 6, peak + 13],
      [top - 9, peak + 21],
      [top - 16, base + 6],
      [x, base + 6],
      [x, y],
    )
    if (base - peak > 16) {
      poly(
        d,
        [top, peak],
        [top - 5, peak + 8],
        [top - 3, peak + 7],
        [top - 8, peak + 14],
        [top - 5, peak + 13],
        [top - 11, peak + 19],
        [top + 4, peak + 11],
        [top + 5, peak + 14],
        [top + 4, peak + 8],
        [top + 11, peak + 15],
      )
      if (snow) poly(snow, [top, peak], [top - 3, peak + 5], [top + 1, peak + 3], [top + 6, peak + 8])
    }
    for (let j = 0; j < 4; j++) {
      const m = rand(2, Math.max(2, Math.floor(rise / 3))),
        xx = top + m,
        yy = peak + ((m + rand(1, 6)) * (ny - peak)) / (end - top)
      if (yy + 4 < base) line(xx, yy, xx + 3, yy + 5, a)
    }
    x = end
    y = ny
  }
}
function fortress(c) {
  const { box, line, poly, ellipse, rand, pixel, shine } = c
  const brick = '#723963',
    roof = '#552656',
    lit = '#c45b67',
    deep = '#46204b'
  // Bridges spanning floating islands, each a little different.
  for (const [x, y, u, n] of [
    [0, 57, 92, 4],
    [67, 66, 282, 6],
    [287, 53, 456, 6],
    [455, 70, 679, 7],
  ]) {
    const r = (u - x) / (n * 2)
    box(x, y, u - x, 6, roof)
    box(x, y - 2, u - x, 2, lit)
    for (let j = 0; j < n; j++) {
      const left = x + 2 * r * j
      for (let k = 0; k < r; k++) {
        const dy = r - Math.sqrt(r * r - (r - k) ** 2)
        box(left + k, y + 5, 1, dy, roof)
        box(left + 2 * r - k, y + 5, 1, dy, roof)
      }
      box(left - 2, y, 5, 92, roof)
      box(left - 1, y, 1, 70, brick)
      box(left - 2, y - 5, 5, 5, brick)
    }
  }
  for (const [tx, ty, r] of [
    [17, 42, 13],
    [80, 54, 27],
    [301, 50, 29],
    [455, 65, 17],
    [593, 27, 32],
  ]) {
    for (let k = -r; k <= r; k++) {
      const v = Math.abs(k) / r
      box(tx + k, ty, 1, 5 + (1 - v) * rand(42, 100), k < 0 ? roof : brick)
      if (k % 4 === 0) box(tx + k, ty + 4, 1, rand(19, 45) * (1 - v), deep)
    }
    box(tx - r - 3, ty - 2, r * 2 + 7, 5, deep)
    for (let j = -r; j < r; j += 4) {
      const x = tx + j
      box(x, ty - rand(3, 11), 6, 10, brick)
      for (let z = 0; z < 6; z++) pixel(x + rand(-1, 3), ty + rand(-6, 1), peach)
    }
    for (let z = -3; z <= 3; z++) {
      const x = tx + Math.round((z * r) / 4),
        y = ty - rand(6, 17) - Math.floor(((3 - Math.abs(z)) * r) / 7)
      tower(c, x, y, ty, rand(2, 3), brick, roof, peach, z % 2 === 0)
    }
    tower(c, tx - 1, ty - r, ty, 5, roof, deep, '#ff775b', true)
    line(tx, ty - r - 12, tx, ty - r - 21, deep)
    for (let k = 0; k < 15; k++)
      box(tx + 1 + k, ty - r - 20 + Math.round(Math.cos(k * 0.4) * 1.1), 1, 3 - k / 6, rose)
    for (let k = 0; k < 6; k++) ellipse(tx + rand(-r, r), ty - 2, rand(2, 7), rand(1, 3), '#af485a')
  }
  for (let i = 0; i < 45; i++) {
    const x = rand(0, 630),
      y = rand(72, 138)
    box(x, y, rand(8, 59), 1, rand() ? lit : peach)
  }
}
function pine(c, x, y, h, dark, light) {
  const { poly, line, rand } = c
  line(x, y, x, y + h, dark, 2)
  for (let z = 1; z <= 5; z++) {
    const r = h * 0.047 * z
    poly(
      dark,
      [x, y + h * (z - 1) * 0.15],
      [x - r, y + h * z * 0.19],
      [x + 1, y + h * z * 0.17],
      [x + r, y + h * z * 0.19],
    )
    if (r >= 4)
      poly(light, [x, y + h * (z - 1) * 0.16], [x + r, y + h * z * 0.19], [x + 2, y + h * z * 0.17])
  }
}
export function maple(c, x, y, scale, near = false) {
  const { poly, line, box, ellipse, pixel, rand } = c
  const dark = near ? ink : '#411c48',
    b = near ? '#252040' : '#9b2e50'
  const colors = near ? [night, '#322346', '#50214b'] : ['#c6304c', '#f14a43', '#ff7144']
  const side = x < 84 ? -1 : 1
  const trunk = [
    [0, 0],
    [-3, -13],
    [2, -25],
    [1, -34],
    [6, -46],
    [4, -30],
    [15, -38],
    [23, -41],
    [16, -35],
    [7, -26],
    [4, -18],
    [6, -8],
    [11, 1],
  ]
  poly(dark, ...trunk.map(([a, j]) => [x + a * side * scale, y + j * scale]))
  for (let i = 0; i < 10; i++) {
    const dx = rand(-32, 32),
      dy = rand(-66, -41) + Math.floor(Math.abs(dx) * 0.4)
    const tx = x + dx * scale,
      ty = y + dy * scale,
      r = rand(8, 16) * scale
    line(x + scale, y - 21 * scale, tx, ty, dark, Math.ceil(scale * 1.5))
    line(tx, ty, tx + r, ty - 4 * scale, dark)
    ellipse(tx, ty, r * 1.35, r * 0.5, b)
    for (let j = 0; j < 12; j++) {
      const xx = rand(-r | 0, r | 0),
        yy = rand((-r * 0.5) | 0, (r * 0.2) | 0)
      ellipse(tx + xx, ty + yy, r * 0.4, r * 0.18, colors[rand(0, 1)])
      box(tx + xx, ty + yy - r * 0.2, rand(2, 6), 1, colors[2])
    }
    for (let j = 0; j < 12; j++)
      box(
        tx + rand((-r * 1.5) | 0, (r * 1.5) | 0),
        ty + rand((-r * 0.6) | 0, (r * 0.6) | 0),
        rand(1, 4),
        1,
        colors[rand(0, 2)],
      )
  }
}

function islands(c, platforms) {
  const { box, line, ellipse, poly, pixel, rand } = c
  for (let j = 0; j < platforms.length; j++) {
    const [a, b, h] = platforms[j],
      L = 78 + a * 7,
      R = 78 + (b + 1) * 7,
      y = 71 - h
    const left = platforms[j - 1]?.[1] === a - 1,
      right = platforms[j + 1]?.[0] === b + 1
    box(L, y, R - L, 140, ink)
    box(L, y, R - L, 9, night)
    for (let z = 0; z < 5; z++) {
      for (let x = L; x < R;) {
        const w = Math.min(R - x, rand(11, 26)),
          t = y + 7 + z * 12
        const shade = ['#26203c', '#302340', '#3b2942', '#1e1a36'][
          Math.max(0, rand(0, 3) - Math.round(z * 0.65))
        ]
        box(x, t, w - 1, 11, shade)
        box(x + 1, t, w - 3, 1, '#57334d')
        if (w > 4) box(x, t + 1, 1, 8, '#442b48')
        if (w > 15 && z === 1) {
          line(x + 4, t + 1, x + 8, t + 5, '#62405b')
          line(x + 8, t + 5, x + 4, t + 9, '#62405b')
          line(x + 12, t + 1, x + 8, t + 5, '#62405b')
          line(x + 8, t + 5, x + 12, t + 9, '#62405b')
          pixel(x + 8, t + 4, peach)
        }
        x += w
      }
    }
    if (!left) {
      box(L, y, 3, 75, '#873c55')
      box(L + 1, y, 1, 60, '#e56955')
      for (let k = 0; k < 10; k++) box(L - 2, y + k * 8, 6, 2, night)
    }
    if (!right) {
      box(R - 4, y, 4, 80, '#883c57')
      box(R - 1, y, 2, 67, '#e06c59')
      for (let k = 0; k < 10; k++) box(R - 6, y + k * 8, 8, 2, night)
    }
    box(L, y + 3, R - L + 1, 4, '#704044')
    for (let x = L + 2; x < R - 1; x += rand(2, 6)) {
      if (rand(0, 4) === 1) {
        const v = rand(6, 42)
        line(x, y + 5, x, y + v, '#742c50')
        for (let u = 6; u < v; u += 3) box(x + rand(-2, 1), y + u, 2, 2, rand() ? '#a83c47' : '#625043')
        pixel(x, y + v, '#ed7244')
      }
      const height = rand(0, 6)
      if (rand(0, 2) === 0) line(x, y, x + rand(-3, 4), y - height, '#bc4041')
      if (rand(0, 7) === 1) {
        box(x, y - height - 3, 2, 3, rose)
        pixel(x, y - height - 4, ivory)
      }
      box(x - 2, y, rand(3, 9), rand(2, 6), rand() ? '#c95537' : '#f38835')
      box(x - 1, y, rand(1, 4), 2, lemon)
    }
    box(L - 1, y, R - L + 2, 1, ivory)
  }
  // Route markers and suspended lanterns.
  for (const step of [17, 46, 79]) {
    const x = 81 + step * 7,
      y = 70 - platforms.find(([lo, hi]) => lo <= step && hi >= step)[2]
    box(x - 1, y - 26, 3, 26, '#3a1b34')
    box(x, y - 25, 1, 23, '#8f3649')
    box(x - 8, y - 26, 16, 2, night)
    box(x - 6, y - 23, 13, 8, '#5e2041')
    line(x - 4, y - 19, x + 3, y - 19, lemon)
    line(x + 1, y - 21, x + 3, y - 19, lemon)
    line(x + 1, y - 17, x + 3, y - 19, lemon)
    line(x + 7, y - 25, x + 7, y - 14, night)
    ellipse(x + 7, y - 11, 3, 4, '#ee4834')
    ellipse(x + 7, y - 11, 2, 3, lemon)
  }
}
function portal(c, i) {
  const { poly, line, box, ellipse, shine, pixel } = c
  // Ring of carved bronze over the bridge.
  for (const [r, k] of [
    [46, '#621f48'],
    [44, '#ff905a'],
    [42, '#582044'],
    [39, '#271532'],
    [36, '#b44e56'],
    [35, peach],
    [34, '#0c1734'],
    [32, '#3c1467'],
    [28, '#692796'],
    [21, '#007c92'],
    [18, '#26e3cf'],
    [15, '#0c354e'],
    [14, '#151535'],
  ])
    ellipse(64, 69, r, r, k)
  for (let n = 0; n < 16; n++) {
    const t = (n * Math.PI) / 8 + (i * Math.PI) / 32
    line(
      64 + Math.cos(t) * 37,
      69 + Math.sin(t) * 37,
      64 + Math.cos(t) * 43,
      69 + Math.sin(t) * 43,
      lemon,
    )
    if (n % 2 === 0) shine(Math.round(64 + Math.cos(t) * 26), Math.round(69 + Math.sin(t) * 26), 2, sea)
  }
  for (let j = 0; j < 40; j++) {
    const t = j * 0.333 + (i * Math.PI) / 2,
      r = 4 + j * 0.72
    box(64 + Math.cos(t) * r, 69 + Math.sin(t) * r, 2, 1, j % 3 ? sea : pearl)
  }
  for (let x of [20, 108]) {
    box(x - 6, 39, 13, 72, night)
    box(x - 4, 39, 3, 72, '#733353')
    box(x - 8, 47, 17, 5, '#301e3b')
    box(x - 8, 48, 17, 2, peach)
    box(x - 7, 95, 15, 16, '#51253c')
    box(x - 7, 95, 15, 2, peach)
    box(x - 3, 60, 7, 25, '#902947')
    line(x, 62, x, 81, lemon)
    ellipse(x, 39, 9, 8, '#742140')
    ellipse(x, 39, 6, 6, '#f05d43')
    ellipse(x, 39, 4, 4, lemon)
    shine(x, 39, 2, ivory)
  }
  poly(night, [4, 4], [31, 13], [63, 14], [92, 13], [124, 4], [117, 16], [86, 21], [35, 21], [11, 16])
  line(7, 8, 27, 14, lemon)
  line(27, 14, 99, 14, lemon)
  line(99, 14, 121, 8, lemon)
  box(10, 21, 109, 4, '#8c2437')
  box(13, 25, 101, 2, ink)
  box(59, 16, 11, 18, ink)
  box(60, 17, 9, 16, '#bf333b')
  shine(64, 25, 3, lemon)
  for (let x of [25, 103]) {
    line(x, 26, x, 35, night)
    box(x - 2, 34, 6, 9, rose)
    box(x - 1, 35, 4, 7, lemon)
  }
}
export function runningHero(c, phase, flip = false, ox = 0, oy = 0) {
  const { poly, line, ellipse, box, pixel } = c
  const t = phase,
    up = [0, 2, 1, 0, 1, 3][t]
  const dx = (i) => ox + (flip ? 43 - i : i),
    dy = (i) => oy + i - up
  const painter = (color, ...coords) => poly(color, ...coords.map(([x, y]) => [dx(x), dy(y)]))
  const stroke = (x, y, j, k, col, w = 1) =>
    line(dx(x) - (flip ? w - 1 : 0), dy(y), dx(j) - (flip ? w - 1 : 0), dy(k), col, w)
  const dot = (x, y, color) => pixel(dx(x), dy(y), color)
  const boot = (end, y, knee, ky, col) => {
    stroke(19, 30, knee, ky, ink, 6)
    stroke(knee, ky, end, y, ink, 5)
    stroke(20, 31, knee + 1, ky + 1, col, 3)
    stroke(knee + 1, ky + 1, end + 1, y, col, 3)
    stroke(end, y + 3, end + 6, y + 3, ink, 2)
    stroke(end + 1, y + 2, end + 5, y + 2, '#ea9152')
  }
  const gait = [
    [
      [14, 37, 14, 34],
      [23, 37, 22, 34],
    ],
    [
      [6, 32, 12, 34],
      [30, 37, 28, 31],
    ],
    [
      [13, 34, 19, 35],
      [22, 37, 24, 33],
    ],
    [
      [28, 36, 28, 31],
      [7, 34, 15, 34],
    ],
    [
      [21, 37, 23, 33],
      [14, 37, 18, 34],
    ],
    [
      [6, 34, 14, 33],
      [26, 33, 27, 30],
    ],
  ][t]
  boot(...gait[0], '#49324d')
  boot(...gait[1], '#696184')
  // Blade carried across the back.
  stroke(6, 33, 28, 9, ink, 4)
  stroke(7, 33, 27, 11, '#9f6470', 2)
  stroke(10, 29, 26, 12, ivory)
  stroke(21, 12, 28, 19, '#ed8d45', 2)
  painter(ink, [11, 19], [27, 19], [31, 32], [24, 35], [9, 33], [13, 28])
  painter('#4c4970', [14, 20], [25, 20], [28, 30], [21, 32], [14, 30])
  painter('#6accca', [16, 20], [25, 20], [25, 26], [18, 29])
  stroke(12, 31, 26, 30, '#e58e41', 2)
  stroke(23, 30, 24, 30, lemon, 2)
  // Gauntlets.
  stroke(16, 22, t === 5 ? 6 : 11, 27, ink, 5)
  stroke(16, 22, t === 5 ? 7 : 12, 27, '#af92a6', 3)
  stroke(24, 23, 30, t === 5 ? 15 : 26, ink, 5)
  stroke(25, 23, 31, t === 5 ? 15 : 26, pearl, 3)
  ellipse(dx(22), dy(14), 11, 10, ink)
  ellipse(dx(22), dy(13), 10, 9, '#ce8f7f')
  ellipse(dx(24), dy(13), 8, 8, ivory)
  painter(ink, [17, 10], [33, 10], [33, 19], [29, 21], [20, 20], [17, 17])
  stroke(19, 10, 32, 10, lemon)
  stroke(22, 14, 22, 16, sea, 2)
  stroke(29, 14, 29, 16, sea, 2)
  stroke(16, 11, 16, 17, '#ff8d46', 2)
  // A little horn and two trailing ribbons.
  painter(ink, [14, 12], [6, 3], [15, 6], [21, 9])
  stroke(9, 5, 15, 9, ivory, 2)
  painter(ink, [23, 6], [29, 1], [28, 9])
  stroke(24, 6, 28, 3, ivory)
  const v = phase % 2 ? 1 : -1
  painter(
    '#aa1d4b',
    [16, 20],
    [4, 21 + v],
    [0, 17 + v],
    [7, 17 + v * 3],
    [17, 17],
    [26, 21],
    [19, 26],
    [7, 29],
    [13, 22],
  )
  painter(
    rose,
    [19, 19],
    [4, 18 + v],
    [0, 14 + v],
    [9, 15 + v * 2],
    [19, 18],
    [31, 20],
    [24, 24],
    [15, 23],
    [10, 27],
    [14, 21],
  )
  stroke(16, 20, 29, 21, '#ff7546')
  dot(32, 7, ivory)
}

const large = {
  R: ['1111110', '1100111', '1100011', '1100111', '1111110', '1111000', '1101100', '1100110', '1100011'],
  E: ['1111111', '1111111', '1100000', '1100000', '1111110', '1100000', '1100000', '1111111', '1111111'],
  C: ['0011111', '0111111', '1100000', '1100000', '1100000', '1100000', '1100000', '0111111', '0011111'],
  U: ['1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '0110110', '0011100'],
  S: ['0111111', '1111111', '1100000', '1100000', '0111110', '0000011', '0000011', '1111111', '1111110'],
  O: ['0011100', '0110110', '1100011', '1100011', '1100011', '1100011', '1100011', '0110110', '0011100'],
}
export function emblem(c, text = 'RECURSOR', left = 4, top = 8, scale = 5) {
  const { box, shine, line } = c
  function logo(dx, dy, r, col) {
    for (let k = 0; k < text.length; k++)
      for (let j = 0; j < 9 * scale; j++) {
        const row = large[text[k]][Math.floor(j / scale)],
          slant = Math.floor((9 * scale - j) / 4)
        for (let i = 0; i < 7; i++)
          if (row[i] === '1') {
            const x = left + slant + (k * 8 + i) * scale,
              y = top + j
            box(
              x + dx - r,
              y + dy - r,
              scale + r * 2,
              1 + r * 2,
              typeof col === 'function' ? col(j) : col,
            )
          }
      }
  }
  logo(1, 5, 3, ink)
  logo(0, 1, 3, ink)
  logo(0, 4, 1, '#c53b4f')
  logo(0, 3, 0, '#ed6249')
  logo(0, 0, 2, '#5b2441')
  logo(0, 0, 1, '#ffe5a3')
  logo(0, 0, 0, (j) =>
    j < 19 ? '#fffad8' : j < 23 ? '#ffe9a7' : j < 26 ? '#ffa353' : j < 33 ? '#ffbd4d' : '#ffdf70',
  )
}
export function horizon(make, platforms) {
  make('dawn', 384, 216, skyline)
  make('clouds', 460, 85, (c) => {
    for (const [x, y, r] of [
      [30, 27, 17],
      [91, 34, 11],
      [191, 50, 10],
      [368, 39, 16],
      [432, 11, 12],
    ]) {
      mist(c, x, y, r, '#f48869', '#ff8758', '#ffb95b', ivory)
    }
    c.box(218, 40, 55, 1, ivory)
    c.box(224, 42, 92, 1, '#ffd080')
  })
  make('summits', 518, 156, (c) => {
    c.box(0, 63, 518, 94, '#ffd37e')
    peaks(c, -23, 63, 43, 61, '#d46766', '#ab4069', '#f69763', ivory)
    peaks(c, -5, 80, 32, 60, '#b74862', '#903665', '#d65460', '#ee9063')
    for (let j = 0; j < 11; j++)
      mist(c, 52 * j, c.rand(64, 85), 15, '#c86d76', '#da6464', '#f4825c', '#ffb362')
  })
  make('keep', 650, 150, fortress)
  for (let i = 0; i < 3; i++)
    make('falls' + i, 650, 92, (c) => {
      for (let [x, y] of [
        [67, 0],
        [291, -4],
        [465, 13],
        [585, 0],
      ]) {
        c.box(x, y, 10, 92, '#ee786f')
        c.box(x + 1, y, 5, 92, '#ffbe8a')
        c.box(x + 8, y, 1, 92, '#ffcf86')
        for (let j = 0; j < 20; j++)
          c.box(
            x + c.rand(0, 9),
            Math.max(y, (c.rand(1, 90) + i * 6) % 92),
            1,
            c.rand(2, 10),
            j % 2 ? ivory : '#e87273',
          )
      }
    })
  make('grove', 908, 170, (c) => {
    for (let j = 0; j < 60; j++) {
      const x = c.rand(-1, 910),
        h = c.rand(18, 55)
      pine(c, x, 152 - h, h, '#49204c', '#862b53')
    }
    for (let [x, y, z] of [
      [27, 119, 1.6],
      [235, 120, 0.84],
      [313, 113, 0.86],
      [439, 130, 1.15],
      [521, 91, 0.8],
      [767, 120, 1.2],
      [862, 118, 1.6],
    ])
      maple(c, x, y, z)
  })
  make('islands', 1200, 121, (c) => islands(c, platforms))
  make('shade', 25, 6, (c) => c.ellipse(12, 3, 12, 2, '#23122c99'))
  for (let i = 0; i < 4; i++) {
    make('gate' + i, 128, 112, (c) => portal(c, i))
    make('spark' + i, 32, 32, (c) => {
      c.shine(16, 16, [2, 6, 10, 6][i], ivory)
      c.shine(16, 16, 2, pearl)
    })
    make('dust' + 'ABCD'[i], 384, 216, (c) => {
      for (let k = 0; k < 42; k++) {
        const x = (c.rand(0, 383) - i * 2 + 384) % 384,
          y = (c.rand(0, 206) + i * 3) % 216
        if (k % 10 === 0) c.shine(x, y, 1, ivory)
        else c.box(x, y, c.rand(1, 3), 1, [ivory, '#ff7543', '#fa3d49'][k % 3])
      }
    })
  }
  for (let i = 0; i < 3; i++) {
    make('birds' + 'ABC'[i], 88, 27, (c) => {
      for (let [x, y, k] of [
        [7, 9, 1],
        [23, 15, 2],
        [40, 7, 0],
        [58, 17, 1],
        [72, 21, 0],
      ]) {
        const v = [-3, 0, 3][(i + k) % 3]
        c.line(x - 6, y + v, x, y, night)
        c.line(x + 6, y + v, x, y, night)
        c.box(x - 1, y, 3, 2, night)
      }
    })
    make('shard' + i, 15, 21, (c) => {
      const a = [5, 4, 2][i]
      c.ellipse(7, 10, 7, 10, '#e9572477')
      c.poly('#d24d20', [7, 1], [7 - a - 1, 10], [7, 20], [7 + a + 1, 10])
      c.poly(lemon, [7, 1], [7 - a, 10], [7, 18], [7 + a, 10])
      c.poly('#ff8c3b', [7, 4], [7 + a, 10], [7, 18])
      c.shine(7, 9, 2, ivory)
    })
  }
  const names = [
    'idle',
    'run0',
    'run1',
    'run2',
    'run3',
    'leap',
    'back',
    'back0',
    'back1',
    'back2',
    'back3',
    'vault',
  ]
  names.forEach((key, i) => make(key, 44, 42, (c) => runningHero(c, i % 6, i >= 6)))
  make('leaves', 1432, 68, (c) => {
    for (const x of [0, 193, 346, 541, 710, 966, 1022, 1316, 1423]) {
      const height = c.rand(14, 45)
      for (let i = 0; i < 23; i++) {
        const d = c.rand(-59, 59),
          y = 66 - height + Math.abs(d) * 0.6
        c.ellipse(x + d, y + 8, c.rand(7, 17), c.rand(6, 15), night)
        c.ellipse(x + d, y + 14, c.rand(7, 17), c.rand(6, 15), ink)
        c.line(x + d, y, x + d + c.rand(-9, 9), y - c.rand(1, 9), night)
      }
    }
  })
  make('title', 336, 79, (c) => {
    emblem(c)
    for (let x of [16, 218]) c.line(x, 68, x + 94, 68, ink)
    c.badge(98, 61, 138, 16, ink, night)
    c.text(167, 66, 'D   RUN   /   W   JUMP', ivory, 1, 'center')
    c.shine(92, 68, 3, lemon)
    c.shine(242, 68, 3, lemon)
  })
  make('tally', 50, 22, (c) => {
    c.badge(0, 0, 50, 22, night, ink)
    c.stamp('shard0', 3, 0)
  })
}
