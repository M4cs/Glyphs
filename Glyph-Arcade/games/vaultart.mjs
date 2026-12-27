import { artKit, mix } from './artkit.mjs'
const ink = '#0e0d21',
  base = '#171329',
  line = '#443151',
  ivory = '#fff1d1',
  fire = '#ff6844',
  sun = '#ffbb4d',
  gold = '#ffdf70',
  mint = '#52f4e0'
const skies = [
  [
    '#412759',
    '#874474',
    '#cd5364',
    '#fa7352',
    '#ff9f61',
    '#ffc177',
    '#ffdc8b',
    '#a44a65',
    '#5d3157',
    '#321e42',
    '#211732',
  ],
  [
    '#12315a',
    '#1b627a',
    '#22888a',
    '#49b491',
    '#87d790',
    '#d6f694',
    '#ffeeaf',
    '#2c7078',
    '#214159',
    '#182c46',
    '#0c2531',
  ],
  [
    '#302764',
    '#51519b',
    '#6f84d4',
    '#7bb9e9',
    '#93e4f8',
    '#cbfbf8',
    '#ffffff',
    '#5574b1',
    '#424782',
    '#302e64',
    '#1b1c3b',
  ],
  [
    '#401232',
    '#721d38',
    '#a6293b',
    '#e44131',
    '#fe7329',
    '#ffb339',
    '#ffe85e',
    '#ae2d3f',
    '#5d1b36',
    '#371831',
    '#231026',
  ],
  [
    '#2c1553',
    '#532568',
    '#8c338b',
    '#ce49a0',
    '#fe68a1',
    '#ffac98',
    '#ffcba5',
    '#a22666',
    '#642552',
    '#421e48',
    '#1d0f30',
  ],
]
const stones = [
  ['#26203e', '#342e50', '#3f365b', '#44385d', '#574267', '#856075', '#db936e'],
  ['#132435', '#1a3948', '#234753', '#29545a', '#39615c', '#698d6e', '#b8d881'],
  ['#202345', '#283256', '#353e6c', '#424d7e', '#4d6291', '#6299bd', '#b8f2ff'],
  ['#311834', '#43203b', '#542c43', '#5e3248', '#78414a', '#be5644', '#ff9a47'],
  ['#271536', '#351d42', '#462958', '#512d62', '#6a3974', '#9a4779', '#fa7980'],
]
export function landscape(c, theme, top, height, moonX, moonR = 18) {
  const { w, box, line, poly, ellipse, pixel, shine, rand, stripes } = c
  const colors = skies[theme],
    end = top + height
  stripes(top, height, colors.slice(0, 6))
  const moonY = top + Math.round(height * 0.48)
  for (let j = 0; j < 4; j++) {
    for (let z = 0; z < w * 0.07; z++) {
      const x = rand(0, w),
        y = top + Math.round(((j + 1) * height) / 6) + rand(-2, 1)
      box(x, y, rand(1, 10), 1, colors[j + rand(0, 1)])
    }
  }
  for (let j = 0; j < w * 0.06; j++) {
    const y = rand(top + 2, end - height * 0.5)
    if (j % 7 === 1) shine(rand(0, w), y, 1, colors[6])
    else pixel(rand(0, w), y, colors[5])
  }
  ellipse(moonX, moonY, moonR + 3, moonR + 3, colors[4])
  ellipse(moonX, moonY, moonR + 1, moonR + 1, colors[5])
  ellipse(moonX, moonY, moonR, moonR, colors[6])
  ellipse(moonX, moonY, moonR - 2, moonR - 2, ivory)
  if (theme === 2 || theme === 4) ellipse(moonX - 6, moonY - 4, moonR - 4, moonR - 4, colors[2])
  for (let i = 0; i < w / 23; i++) {
    const x = rand(-20, w),
      y = rand(top + Math.floor(height * 0.27), end - 7)
    const q = Math.max(0, Math.min(5, Math.floor(((y - top) / height) * 6)))
    const col = colors[Math.min(5, q + 1)]
    box(x - 14, y + 1, rand(34, 68), 1, col)
    box(x - 2, y - 1, rand(13, 36), 2, col)
    for (let j = 0; j < 5; j++) box(x + rand(-6, 15), y - rand(1, 5), rand(4, 13), rand(2, 4), col)
    box(x + 6, y + 3, rand(4, 20), 1, col)
  }
  for (let layer = 0; layer < 3; layer++) {
    const col = colors[7 + layer],
      shade = colors[8 + layer]
    let x = -24,
      y = end - 12
    while (x < w) {
      const d = rand(9, 28),
        h = rand(Math.round(height * 0.14), Math.round(height * 0.5))
      const ny = end - h + layer * 5
      poly(col, [x, y], [x + d, ny], [x + d, end + 1], [x, end + 1])
      if (y < ny)
        poly(
          shade,
          [x, y],
          [x + 3, y + 6],
          [x + 8, y + 8],
          [x + 6, y + 11],
          [x + d + 5, ny + 7],
          [x + d, ny],
        )
      x += d
      y = ny
    }
  }
}
export function tower(c, x, y, bottom, r, wall, shade, light, flag = false) {
  const { line, box, poly, rand, pixel } = c
  box(x - r, y, 2 * r + 1, bottom - y + 1, wall)
  box(x - r, y, Math.ceil(r / 2), bottom - y + 1, shade)
  box(x - r - 1, y, 2 * r + 3, 2, shade)
  box(x - r - 2, y - 2, 2 * r + 5, 2, wall)
  for (let u = -r - 2; u <= r + 2; u += 3) box(x + u, y - 4, 2, 2, wall)
  poly(wall, [x - r - 1, y - 3], [x, y - 4 - 2 * r], [x + r + 1, y - 3])
  poly(shade, [x - r - 1, y - 3], [x, y - 4 - 2 * r], [x - 2, y - 3])
  for (let z = y + 3; z < bottom - 2; z += 5) {
    box(x, z, 1, 2, light)
    if (r >= 4 && rand()) box(x + 2, z, 1, 2, light)
  }
  if (flag) {
    const a = y - 8 - 2 * r
    line(x, a, x, y - 4, wall)
    box(x + 1, a, 6, 2, light)
    box(x + 6, a + 1, 4, 1, light)
    pixel(x + 2, a + 2, light)
  }
}
export function dungeonArt(p) {
  const make = artKit(p)
  for (let i = 0; i < 5; i++) {
    const s = stones[i],
      sky = skies[i]
    make(
      ['sunset', 'forest', 'ice', 'embers', 'spire'][i],
      360,
      240,
      (c) => {
        const { w, box, line, ellipse, poly, pixel, rand, shine } = c
        box(0, 0, w, 240, ink)
        const moon = i % 2 ? 92 : 258
        landscape(c, i, 21, 56, moon, 20)
        const castle = i % 2 ? 261 : 94
        for (let j = -3; j <= 3; j++) {
          const x = castle + j * 7
          tower(c, x, rand(45, 59) + Math.abs(j) * 2, 76, rand(2, 4), sky[9], sky[8], sky[4], j === 0)
        }
        tower(c, castle, 46, 76, 5, sky[10], sky[9], sky[4], true)
        for (let j = 0; j < 45; j++) {
          const x = rand(0, 364)
          if (Math.abs(x - moon) < 25) continue
          const h = rand(1, 7) + Math.round(Math.abs(x - 170) / 30)
          if (i === 1 || j % 3 === 1) {
            for (let k = 0; k < 3; k++)
              poly(sky[10], [x - h / 3, 70 + k * 3], [x, 66 - h + k * 4], [x + h / 3, 70 + k * 3])
            line(x, 73 - h, x, 78, sky[10])
          } else box(x, 74 - h, rand(3, 7), h + 3, sky[10])
        }
        for (let side of [0, 1]) {
          const tx = side ? 347 : 12,
            dir = side ? -1 : 1
          tower(c, tx + dir * 17, 53, 76, 4, sky[10], ink, sky[5], true)
          tower(c, tx + dir * 4, 35, 76, 7, ink, sky[10], sky[4])
          box(tx - 5, 50, 11, 156, ink)
          box(tx - 5, 73, 11, 134, ink)
          for (let j = 0; j < 9; j++) {
            const y = 77 + j * 15,
              x = side ? 346 : 2
            box(x, y, 11, 14, s[1])
            box(x + 1, y, 4, 11, s[3])
            box(x + 2, y, 1, 11, s[4])
            box(x - 1, y, 13, 2, s[5])
            box(x, y + 1, 11, 2, s[2])
            box(x + 5, y + 3, 4, 7, s[0])
            if (j % 3 === 1) {
              ellipse(x + 5, y + 5, 5, 6, '#752840')
              ellipse(x + 5, y + 4, 3, 5, fire)
              line(x + 3, y + 4, x + 5, y - 3, fire)
              ellipse(x + 5, y + 6, 2, 3, sun)
              box(x + 5, y + 4, 1, 4, ivory)
              box(x + 1, y + 8, 9, 3, ink)
              box(x + 2, y + 8, 7, 1, sun)
              box(x + 4, y + 10, 3, 4, ink)
            }
          }
        }
        box(0, 73, 360, 5, ink)
        for (let x = 0; x < w; x += 12) {
          box(x, 72, 11, 4, s[2])
          box(x, 71, 11, 1, s[6])
          box(x, 72, 2, 2, s[4])
          if (x % 3 === 0 && x % 24 === 0) {
            box(x + 1, 67, 9, 6, ink)
            box(x + 2, 68, 7, 4, s[2])
            box(x + 2, 67, 7, 1, s[5])
          }
          box(x, 205, 11, 2, s[3])
          box(x + 1, 204, 10, 1, s[4])
        }
        for (let x of [145, 213]) {
          line(x, 55, x, 74, ink, 2)
          box(x - 5, 55, 12, 2, ink)
          box(x - 4, 57, 10, 2, '#8d192d')
          poly('#bd2d45', [x - 4, 58], [x + 5, 58], [x + 5, 69], [x, 65], [x - 4, 69])
          shine(x, 61, 2, gold)
        }
      },
      20 + i,
    )
    for (const variant of ['floor', 'tile', 'wall', 'trap']) {
      make(
        variant + i,
        22,
        18,
        (c) => {
          const { box, ellipse, line, pixel, rand, poly } = c
          box(0, 0, 22, 18, s[0])
          box(0, 0, 21, 17, s[2])
          box(0, 0, 1, 16, s[3])
          box(1, 0, 19, 1, s[4])
          box(0, 0, 1, 1, s[0])
          box(20, 0, 1, 1, s[0])
          box(0, 16, 1, 1, s[1])
          box(1, 16, 19, 1, s[1])
          box(20, 1, 1, 14, s[1])
          box(1, 1, 2, 2, s[3])
          for (let z = 0; z < 13; z++) box(rand(1, 17), rand(1, 15), rand(1, 3), 1, s[rand(1, 3)])
          if (variant === 'tile') {
            line(6, 16, 10, 13, s[0])
            line(10, 13, 8, 11, s[1])
            line(8, 11, 13, 6, s[1])
            line(10, 8, 13, 9, s[4])
            for (let z = 0; z < 7; z++) box(rand(2, 17), rand(1, 5), rand(1, 3), 1, s[4])
          }
          if (variant === 'trap') {
            ellipse(10, 10, 9, 6, '#67203a')
            ellipse(10, 10, 8, 5, base)
            for (const [x, y] of [
              [4, 6],
              [10, 5],
              [16, 6],
              [7, 10],
              [13, 10],
            ]) {
              poly('#e64954', [x - 2, y + 5], [x, y - 2], [x + 2, y + 5])
              line(x - 1, y + 2, x, y - 2, '#ff9a62')
              pixel(x, y - 2, ivory)
            }
          }
          if (variant === 'wall') {
            box(0, 0, 22, 18, ink)
            box(1, 1, 20, 11, s[0])
            box(1, 2, 20, 6, s[1])
            box(2, 1, 18, 1, s[5])
            box(1, 2, 2, 5, s[4])
            box(3, 2, 15, 2, s[3])
            box(4, 5, 15, 1, s[2])
            box(1, 9, 20, 2, s[3])
            box(1, 9, 20, 1, s[4])
            box(1, 11, 20, 4, s[0])
            for (const x of [1, 8, 16]) {
              box(x, 11, 1, 6, ink)
              box(x + 1, 12, 1, 4, s[1])
            }
            line(0, 8, 21, 8, ink)
            box(2, 7, 18, 1, s[2])
            box(14, 1, 1, 6, s[0])
            box(15, 2, 1, 4, s[4])
            for (let z = 0; z < 6; z++) box(rand(1, 16), rand(0, 1), rand(1, 4), 1, s[4])
            if (i === 1 || i === 2)
              for (let j = 0; j < 6; j++) box(rand(2, 18), 1, 2, rand(1, 7), s[rand(5, 6)])
          }
        },
        150 + i,
      )
    }
  }
  for (let j = 0; j < 3; j++)
    make('birds' + j, 42, 16, ({ line }) => {
      for (let [x, y, k] of [
        [4, 8, 0],
        [18, 5, 1],
        [32, 11, 2],
      ]) {
        const d = [-2, 0, 2][(j + k) % 3]
        line(x - 3, y + d, x, y + 1, ink)
        line(x + 3, y + d, x, y + 1, ink)
      }
    })
  gates(make)
  creatures(make)
  wyrmArt(make)
  panels(make)
}

function gates(make) {
  for (let mode = 0; mode < 2; mode++)
    make(mode ? 'open' : 'shut', 34, 27, ({ ellipse, box, shine, line, pixel }) => {
      const s = stones[0]
      for (let layer = 0; layer < 5; layer++) {
        const color = [ink, s[5], s[2], ink, mode ? '#126478' : '#47203c'][layer]
        const n = [15, 14, 13, 10, 8][layer]
        ellipse(17, 15, n, n, color)
        box(17 - n, 15, n * 2 + 1, 12, color)
      }
      for (let x of [2, 28]) {
        box(x, 13, 5, 14, s[2])
        box(x + 1, 14, 1, 12, s[5])
        box(x - 1, 14, 7, 2, s[4])
        box(x - 1, 23, 7, 4, ink)
        box(x - 1, 24, 7, 2, s[5])
      }
      for (let a = 0; a < 7; a++) {
        const t = ((a + 1) * Math.PI) / 8
        line(
          17 + Math.cos(t) * 11,
          15 - Math.sin(t) * 11,
          17 + Math.cos(t) * 14,
          15 - Math.sin(t) * 14,
          ink,
        )
      }
      if (mode) {
        for (let p = 0; p < 7; p++) {
          const x = 7 - p,
            col = ['#1596a7', '#2ccac9', mint, '#abffdc', ivory, '#ffffff', '#ffffff'][p]
          ellipse(17, 16, x, x + 1, col)
          box(17 - x, 16, 2 * x + 1, 11, col)
        }
        shine(6, 11, 2, ivory)
        shine(26, 20, 2, mint)
      } else {
        for (let x = 10; x <= 24; x += 3) {
          box(x, 10 + Math.abs(17 - x) * 0.6, 1, 16, ink)
          box(x + 1, 11 + Math.abs(17 - x) * 0.6, 1, 14, '#813d48')
        }
        box(8, 17, 19, 3, ink)
        box(9, 18, 17, 1, s[4])
        ellipse(17, 17, 5, 5, ink)
        ellipse(17, 16, 3, 3, sun)
        ellipse(17, 16, 2, 2, ink)
        box(13, 17, 9, 6, ink)
        box(14, 17, 7, 5, sun)
        box(14, 17, 7, 1, gold)
        box(17, 19, 1, 2, ink)
      }
      shine(17, 4, 3, mode ? mint : gold)
      pixel(17, 4, ivory)
    })
  make('sunSeal', 22, 20, ({ ellipse, line, shine, pixel, box }) => {
    ellipse(10, 17, 8, 2, ink)
    ellipse(10, 9, 9, 8, '#852c3c')
    ellipse(10, 9, 7, 7, '#d54e24')
    for (let i = 0; i < 8; i++) {
      const a = i * 0.7854
      line(10 + Math.cos(a) * 5, 9 + Math.sin(a) * 5, 10 + Math.cos(a) * 9, 9 + Math.sin(a) * 9, gold)
    }
    ellipse(10, 9, 5, 5, ivory)
    ellipse(10, 9, 4, 4, sun)
    ellipse(10, 9, 3, 3, '#8b3e25')
    shine(10, 9, 2, ivory)
    shine(18, 3, 2, ivory)
    pixel(2, 15, gold)
  })
  make('treasure', 22, 20, ({ ellipse, box, line, shine }) => {
    ellipse(10, 16, 10, 3, ink)
    box(1, 7, 19, 10, ink)
    box(3, 4, 15, 4, ink)
    box(2, 7, 17, 9, '#a63133')
    box(4, 5, 13, 3, '#ff7635')
    box(2, 7, 17, 1, '#f65220')
    box(4, 6, 13, 1, sun)
    box(3, 13, 15, 2, '#812833')
    for (let x of [3, 16]) {
      box(x, 6, 2, 10, sun)
      box(x, 6, 2, 2, gold)
      box(x, 15, 2, 1, gold)
    }
    box(1, 10, 19, 2, ink)
    box(2, 10, 17, 1, gold)
    box(8, 9, 5, 5, gold)
    box(10, 11, 1, 2, ink)
    shine(16, 5, 2, ivory)
    shine(5, 2, 1, gold)
  })
}
export const knight = [
  '...........rrrrr....',
  '........rrryr....r..',
  '......kkkrrr........',
  '.....kdddkk.........',
  '....kdwwwwdk........',
  '...kdwwhwwhhk.......',
  '...kdhhhwwwhhk......',
  '...kdkkkkyyyyk......',
  '...kdkkbkkbkkk...w..',
  '...kkhkkkkkhk...ww..',
  '.rrrkdhdhhdhk..wh...',
  'rr..rkoooork..wh....',
  '...rkkdddwhkkyy.....',
  '..rkkhkhhyhhkky.....',
  '...kddkkddddkk......',
  '....kkydyyydk.......',
  '....khhkkkhhk.......',
  '....kddk.kdddk......',
  '....kkkk.kkkkk......',
]
const friend = {
  k: ink,
  w: ivory,
  h: '#92d6ef',
  d: '#4f70a3',
  b: mint,
  r: '#ff395c',
  y: gold,
  o: '#cf2644',
}
export function paintKnight(c, x, y, reverse = false, q = 1) {
  c.pixels(x, y, knight, friend, q, reverse)
}
function creatures(make) {
  for (let dir of ['L', 'R'])
    make('hero' + dir, 22, 20, (c) => {
      c.ellipse(10, 17, 10, 2, ink)
      paintKnight(c, 1, 0, dir === 'L')
    })
  make('wolf', 22, 20, (c) => {
    c.ellipse(10, 16, 10, 2, ink)
    c.pixels(
      0,
      1,
      [
        '...k............k.....',
        '..krk..........krk....',
        '..korkkkk..kkkkork....',
        '..krbddddkkdbbbbrk..k.',
        '..kbdddrdddddddbk..krk',
        '..kbdrrdrdddddbbk.krrk',
        '..kbbbbbbbbbbbbkk.krok',
        '.kddkkykbbkykkdbk.kok.',
        'kddbrwwkkkkwwrbdkkrrk.',
        '.kbbbrroooorrbbbkrbk..',
        '..kbbdwrkkwdddbbdbk...',
        '..kdbdwrrowdddbdbk....',
        '...kdbdddddrrdbbk.....',
        '...krbkbbbbbkbbrk.....',
        '...kwwk.kkk.kwwk......',
        '....kk.......kk.......',
      ],
      { k: ink, b: '#62205d', d: '#ae3563', r: '#f54b44', o: '#ff9855', y: '#fff997', w: ivory },
    )
  })
  make('wizard', 22, 20, (c) => {
    c.ellipse(11, 17, 9, 2, ink)
    c.pixels(
      1,
      0,
      [
        '.........k..........',
        '........kpkk........',
        '.......kpvbbkk......',
        '......kpvbbbbbk.....',
        '......kpppvbbk......',
        '.....kppvvvvbbk.....',
        '....kmyyyyyyyybk....',
        '...kppppppppppbbk...',
        '..kkkkkkkkkkkkkkkk..',
        '...k..kbkykkkykk....',
        '..krk..kbbbbbbk.....',
        '.krwrk.kppvbbvk.....',
        '..krk.kvvvyybbbk....',
        '...kykyvbbybvbbk....',
        '...kk.kvbbyvvbbbk...',
        '...ky.kpvbybvpbbk...',
        '...kkkpyyyyyyyybk...',
        '......kkkkkkkkkk....',
      ],
      { k: ink, b: '#532172', p: '#e386ff', v: '#9138ca', y: gold, r: '#ff4c67', w: ivory, m: '#ffb8ea' },
    )
  })
  for (const fx of ['blast', 'ring', 'alert', 'hurt', 'guard', 'slashFx'])
    make(fx, 22, 20, (c) => {
      const { box, ellipse, shine, line, pixel } = c
      if (fx === 'alert') {
        box(17, 0, 5, 10, ink)
        box(18, 1, 3, 5, sun)
        box(18, 7, 3, 2, ivory)
      } else if (fx === 'ring' || fx === 'hurt' || fx === 'guard') {
        const color = fx === 'guard' ? mint : fx === 'ring' ? '#ff3852' : '#ff7160'
        for (const x of [0, 21])
          for (const y of [2, 19]) {
            const xx = x === 0 ? 1 : -1,
              yy = y === 2 ? 1 : -1
            line(x, y, x + xx * 5, y, color)
            line(x, y, x, y + yy * 5, color)
            pixel(x + xx, y + yy, ivory)
          }
        if (fx === 'ring') {
          ellipse(10, 10, 6, 5, color)
          ellipse(10, 10, 5, 4, null)
          shine(10, 10, 2, ivory)
        } else if (fx === 'guard') {
          ellipse(16, 13, 5, 6, '#078dc6')
          ellipse(16, 13, 4, 5, mint)
          ellipse(16, 13, 3, 4, '#1781b7')
          shine(16, 13, 2, ivory)
        }
      } else if (fx === 'blast') {
        ellipse(10, 10, 10, 9, '#ff2d5e')
        ellipse(10, 10, 8, 7, fire)
        ellipse(10, 10, 6, 5, sun)
        shine(10, 10, 8, ivory)
      } else {
        for (let z = 0; z < 24; z++) {
          const a = -0.4 + (z * Math.PI) / 24
          box(10 + Math.cos(a) * 10, 10 - Math.sin(a) * 9, 1, 2, ivory)
          pixel(10 + Math.cos(a) * 9, 10 - Math.sin(a) * 8, gold)
        }
        shine(17, 5, 2, ivory)
      }
    })
  make('novaFx', 70, 64, (c) => {
    for (let i = 0; i < 9; i++) {
      const t = (i * 40 * Math.PI) / 180
      const x = 35 + Math.cos(t) * 25,
        y = 31 + Math.sin(t) * 24
      c.shine(x, y, 4, mint)
      c.shine(x, y, 2, ivory)
      c.line(x, y, 35 + Math.cos(t) * 15, 31 + Math.sin(t) * 15, '#18badc')
    }
    for (let i = 0; i < 100; i++) {
      const t = i * 0.06283
      c.box(34 + Math.cos(t) * 30, 31 + Math.sin(t) * 29, 2, 1, i % 4 === 1 ? ivory : mint)
    }
  })
}

export function paintWyrm(c, ox = 0, oy = 0, pulse = 0) {
  const { poly, line, box, ellipse, pixel } = c
  const crimson = '#97244f',
    bone = '#ffd18b',
    plum = '#311635',
    shadow = '#58193c',
    red = '#ee3f50',
    hot = '#ff8959'
  const cy = oy + 3 * pulse
  for (const u of [-1, 1]) {
    const x = (i) => ox + 69 + (u === 1 ? 1 : 0) + u * i
    const shape = (col, ...pts) => poly(col, ...pts.map(([i, j]) => [x(i), j + cy]))
    const ray = (i, j, a, b, col, t = 1) => line(x(i), j + cy, x(a), b + cy, col, t)
    const tip = 4 + 9 * pulse
    shape(
      ink,
      [8, 43],
      [12, 23],
      [21, 19],
      [30, 12],
      [39, 7],
      [53, tip],
      [68, tip - 2],
      [61, tip + 3],
      [56, tip + 9],
      [61, tip + 7],
      [52, 31],
      [56, 39],
      [44, 35],
      [39, 38],
      [38, 43],
      [32, 40],
      [26, 41],
      [21, 47],
      [14, 44],
    )
    shape(
      crimson,
      [14, 36],
      [22, 22],
      [32, 14],
      [39, 10],
      [55, tip + 1],
      [62, tip],
      [56, tip + 5],
      [52, tip + 13],
      [46, 27],
      [42, 30],
    )
    shape(shadow, [17, 36], [27, 22], [35, 16], [44, 13], [55, tip + 9], [42, 31], [36, 35], [27, 34])
    for (let i = 0; i < 3; i++) {
      const tx = 35 + i * 9
      ray(36, 14, tx - 2, 31 + i, ink, 2)
      ray(36, 14, tx - 1, 29 + i, crimson)
      ray(38, 13, tx + 4, 21 + i, red)
    }
    ray(14, 29, 30, 13, ink, 3)
    ray(30, 13, 53, tip, plum, 3)
    ray(16, 27, 32, 12, red)
    ray(32, 12, 57, tip - 1, hot)
    shape(bone, [32, 12], [33, 6], [37, 3], [35, 10])
    shape(plum, [6, 33], [10, 25], [23, 27], [32, 35], [36, 48 - pulse * 3], [8, 48 - pulse * 3])
    shape(shadow, [16, 31], [23, 30], [29, 35], [35, 45], [24, 42], [17, 44])
    for (let z = 0; z < 3; z++) {
      const left = 19 + z * 5
      shape(ink, [left - 3, 42], [left, 38], [left + 3, 40], [left + 4, 48 - pulse * 2], [left, 47])
      shape(bone, [left - 2, 42], [left, 40], [left + 2, 41], [left + 2, 46 - pulse * 2], [left, 45])
    }
    // Backward sweeping horns and side spines.
    shape(
      ink,
      [5, 17],
      [12, 11],
      [20, 6],
      [24, 1],
      [26, 0],
      [24, 13],
      [18, 18],
      [27, 15],
      [20, 24],
      [24, 24],
      [15, 33],
      [7, 27],
    )
    shape(bone, [8, 17], [18, 10], [24, 4], [22, 11], [15, 18])
    ray(15, 16, 21, 10, hot, 2)
    shape(red, [12, 20], [23, 17], [19, 21], [12, 25])
    shape(crimson, [12, 24], [20, 25], [15, 30], [9, 30])
  }
  const y = cy,
    x = ox + 70
  ellipse(x, y + 26, 16, 16, ink)
  ellipse(x, y + 25, 14, 14, shadow)
  ellipse(x, y + 34, 10, 11, ink)
  for (const u of [-1, 1]) {
    function p(color, ...a) {
      poly(color, ...a.map(([i, j]) => [x + u * i, j + y]))
    }
    p(crimson, [0, 12], [7, 6], [8, 15], [14, 17], [13, 24], [8, 27], [0, 29])
    p(red, [0, 13], [6, 9], [4, 15], [10, 18], [5, 19], [0, 21])
    p(ink, [2, 25], [13, 20], [11, 27], [6, 28], [2, 28])
    p('#ffca31', [3, 25], [12, 22], [9, 26], [5, 27])
    box(x + u * 7, y + 24, 2, 2, ivory)
    p(crimson, [5, 28], [12, 27], [8, 32], [3, 31])
    p(bone, [4, 35], [8, 34], [6, 40])
    p(bone, [2, 43], [4, 39], [5, 43])
  }
  ellipse(x, y + 31, 8, 4, crimson)
  box(x - 5, y + 28, 10, 2, red)
  box(x - 5, y + 31, 2, 2, ink)
  box(x + 3, y + 31, 2, 2, ink)
  ellipse(x, y + 40, 3, 2, red)
  if (pulse) ellipse(x, y + 39, 2, 2, gold)
  line(x - 2, y + 16, x, y + 21, gold)
  line(x + 2, y + 16, x, y + 21, gold)
  pixel(x, y + 17, ivory)
}
function wyrmArt(make) {
  for (let i = 0; i < 2; i++) make('dragon' + i, 140, 50, (c) => paintWyrm(c, 0, 0, i))
  for (let i = 0; i < 4; i++)
    make('breath' + i, 330, 126, ({ box, line, poly, pixel }) => {
      for (let p = 0; p < 105; p++) {
        const x = p % 15,
          y = Math.floor(p / 15)
        if (![x >= 5 && x <= 9, y <= 2, x % 2 === 1, x === 7 || y === 3][i]) continue
        const l = x * 22,
          r = y * 18
        box(l + 1, r + 1, 20, 15, '#fa143e60')
        for (let z = 0; z < 2; z++) {
          const v = l + z * 19 + 1
          box(v, r + 1, 1, 15, '#f74157')
          box(l + 1, r + z * 14 + 1, 20, 1, '#f74157')
        }
        poly(fire, [l + 7, r + 12], [l + 10, r + 3], [l + 12, r + 7], [l + 14, r + 5], [l + 14, r + 12])
        box(l + 10, r + 9, 2, 4, gold)
      }
    })
}
function panels(make) {
  make('hudArt', 360, 22, (c) => {
    const { box, text, line, pixels, pixel, ellipse, shine } = c
    box(0, 0, 360, 22, '#0f1022')
    box(0, 21, 360, 1, '#673a57')
    for (let x of [101, 151, 174, 209, 240, 311]) box(x, 6, 1, 11, '#463049')
    pixels(8, 6, ['.rr..rr.', 'rrrrrrrr', 'rwwrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'], {
      r: '#ff5476',
      w: '#ffb199',
    })
    shine(108, 11, 4, mint)
    pixel(108, 11, ivory)
    box(156, 6, 5, 2, gold)
    box(157, 8, 3, 4, ivory)
    ellipse(158, 13, 3, 3, '#ff3a7b')
    box(157, 11, 2, 2, ivory)
    ellipse(183, 11, 4, 5, '#ff953a')
    ellipse(182, 10, 3, 4, gold)
    box(181, 8, 1, 4, ivory)
    line(215, 15, 223, 6, ivory, 2)
    line(215, 11, 219, 15, sun)
    text(318, 8, 'T', mint)
    box(325, 7, 2, 9, lineColor())
  })
  function lineColor() {
    return '#463049'
  }
  for (const type of ['camp', 'won', 'death', 'kit'])
    make(type, 360, 218, (c) => {
      const { w, box, ellipse, poly, line, stamp, text, rand, pixel, shine, badge } = c
      const lost = type === 'death',
        victory = type === 'won',
        bag = type === 'kit',
        shop = type === 'camp'
      box(0, 0, w, 218, ink)
      landscape(c, lost ? 3 : victory ? 1 : bag ? 2 : 0, 0, 95, 68, 27)
      for (let z = 0; z < 50; z++) {
        const x = rand(0, 360),
          y = rand(44, 90)
        for (let j = 0; j < 4; j++)
          poly(ink, [x - 4 - j, y + 10 + j * 7], [x, y - 2 + j * 5], [x + 4 + j, y + 10 + j * 7])
        box(x - 1, y + 12, 3, 40, ink)
      }
      for (let z = 0; z < 80; z++) {
        const x = rand(0, 359),
          y = rand(96, 215)
        box(x, y, rand(1, 8), 1, '#251c38')
        if (z % 7 === 0) shine(x, y, 1, '#715468')
      }
      tower(c, 303, 27, 96, 6, base, ink, sun, true)
      tower(c, 319, 56, 96, 4, ink, base, fire)
      const title = shop ? 'EMBER CAMP' : bag ? 'INVENTORY' : victory ? 'SPIRE CLEAR' : 'YOU FELL'
      const center = (str, y, col = ivory, q = 1) => text(180, y, str, col, q, 'center')
      const wide = title.length * 18 + 36
      badge(180 - wide / 2, 15, wide, 45, ink, base)
      badge(181 - wide / 2, 16, wide - 2, 43, sun, base)
      center(title, 29, '#ac3653', 3)
      center(title, 26, ivory, 3)
      const accent = lost ? '#ff6f7e' : victory ? mint : gold
      if (shop || bag) {
        badge(60, 70, 240, 124, lineColor(), '#19162a')
        badge(62, 72, 236, 120, '#6e4154', '#19162a')
        if (shop) {
          for (let i = 0; i < 3; i++) {
            const y = 83 + i * 23
            badge(78, y - 4, 17, 16, sun, '#482e3a')
            text(84, y, ['F', 'Q', 'R'][i], gold)
            text(104, y, ['BLADE +1    MAX 5', 'FLASK +1    MAX 4', 'HEALTH +6'][i], ivory)
            text(275, y, i === 0 ? '2 GOLD' : '1 GOLD', gold, 1, 'right')
          }
          box(77, 146, 206, 1, lineColor())
          center('E   /   ENTER THE NEXT ROOM', 156, mint)
          center('+2 HEALTH  +2 CHARGE  ON ENTRY', 173, '#b497a9')
          stamp('treasure', 24, 116)
          stamp('heroR', 316, 116)
        } else {
          center('THE BLACK SPIRE', 82, gold)
          center('BLADE AND SUPPLIES CARRY FORWARD', 94, '#bdb6cf')
          text(115, 109, 'FOES SLAIN', ivory)
          text(115, 126, 'SUN SEALS', ivory)
          text(211, 109, '/ 8', mint)
          text(211, 126, '/ 4', mint)
          stamp('wolf', 83, 101)
          stamp('sunSeal', 83, 122)
          box(77, 144, 206, 1, lineColor())
          center('Q   /   DRINK A FLASK FOR 6 HP', 153, gold)
          center('I   /   RETURN TO THE FIELD', 174, mint)
        }
        center(
          shop ? 'SPEND GOLD OR SAVE IT FOR LATER' : 'TIME STANDS STILL WHILE PACKING',
          203,
          '#b99bb6',
        )
      } else {
        if (lost) {
          box(174, 73, 12, 29, '#534567')
          box(168, 80, 24, 7, '#534567')
          box(174, 73, 2, 28, '#9183aa')
          box(168, 80, 24, 2, '#9183aa')
        } else {
          stamp('heroR', 169, 80)
          stamp('sunSeal', 169, 60)
          for (let z = 0; z < 30; z++)
            shine(rand(54, 305), rand(67, 110), rand(1, 2), [ivory, gold, mint][z % 3])
        }
        center(victory ? 'THE SUN RETURNS' : 'THE SPIRE ENDURES', 119, accent, 2)
        center(victory ? 'FOUR SEALS. ONE FALLEN WYRM.' : 'TIME IS A LINE OF TEXT.', 148, ivory)
        center(
          victory ? 'KEEP THE STRING TO KEEP YOUR VICTORY.' : 'DELETE A LETTER TO UNDO YOUR LAST TURN.',
          166,
          ivory,
        )
        center('RESET TO START A FRESH RUN', 195, '#aa89a6')
      }
    })
}
