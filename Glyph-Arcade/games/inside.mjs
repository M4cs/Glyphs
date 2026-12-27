import { gradients, runningHero } from './horizon.mjs'
import { mix } from './artkit.mjs'
const black = '#0d0b21',
  ink = '#14112d',
  night = '#24194b',
  plum = '#4d245d',
  rose = '#a73671',
  pink = '#ff629a',
  lav = '#8f61aa',
  mauve = '#653d76',
  wood = '#954568',
  oak = '#bf596c',
  gold = '#ffba64',
  cream = '#fff2ce',
  ivory = '#ffe0ac',
  mint = '#5ffac7',
  blue = '#2754a2',
  cyan = '#59eafe',
  gray = '#a77988',
  snow = '#ffe5ce'
function windowLight(c) {
  const { rand, box, ellipse, line, shine, pixel } = c
  box(0, 0, 384, 216, ink)
  gradients(c, 0, 135, [ink, night, '#443062', '#784471'], 23)
  box(0, 5, 86, 122, black)
  box(0, 8, 82, 114, lav)
  box(0, 10, 80, 110, night)
  for (let n = 0; n < 30; n++) box(0, 11 + n * 3, 79, 3, mix('#1a1d59', '#e44a9c', n / 29))
  for (let n = 0; n < 30; n++) {
    const x = rand(0, 79),
      y = rand(10, 71)
    if (n % 8) pixel(x, y, ivory)
    else shine(x, y, 1, cyan)
  }
  ellipse(32, 36, 17, 17, '#704da1')
  ellipse(32, 36, 15, 15, '#928bf1')
  ellipse(32, 36, 14, 14, '#e9fffb')
  ellipse(27, 33, 12, 12, '#40367e')
  ellipse(28, 34, 12, 11, '#40367e')
  for (let n = 0; n < 14; n++) box(rand(-2, 72), rand(42, 71), rand(5, 22), 1, lav)
  for (let j = 0; j < 2; j++) {
    let x = -2
    while (x < 84) {
      const w = rand(4 + j * 3, 9 + j * 8),
        h = rand(12, 58) - j * 6,
        y = 110 - h
      box(x, y, w, h, night)
      box(x + 2, y - 5, w * 0.5, 5, night)
      box(x + 3, y - 11, 1, 8, night)
      pixel(x + 3, y - 11, pink)
      box(x, y, 1, h, j ? blue : lav)
      box(x + 2, y, w - 3, 1, rose)
      for (let r = y + 3; r < 115; r += 4)
        for (let n = x + 3; n < x + w - 3; n += 3) {
          if (rand()) box(n, r, 2, 2, [lav, rose, pink, blue, cyan, gold][rand(0, 5)])
        }
      x += w + rand(1, 4)
    }
  }
  box(0, 112, 80, 8, night)
  box(0, 116, 80, 2, blue)
  box(0, 51, 83, 4, ink)
  box(0, 54, 83, 2, lav)
  box(54, 8, 5, 112, ink)
  box(57, 10, 1, 107, lav)
  box(0, 120, 91, 5, rose)
  box(0, 120, 91, 1, pink)
  box(0, 125, 90, 7, ink)
  for (let j = 0; j < 3; j++) {
    const x = 3 + 13 * j
    box(x, 0, 9, 23 + j * 7, night)
    box(x, 0, 2, 23 + j * 7, mauve)
  }
  // Balcony cable with warm lights.
  for (let x = 0; x < 89; x++) {
    const y = Math.round(11 + 22 * Math.sin((Math.PI * (x + 29)) / 149))
    pixel(x, y, black)
    if (x % 13 === 0) {
      box(x, y, 1, 4, black)
      ellipse(x, y + 5, 2, 3, oak)
      box(x, y + 4, 1, 3, gold)
    }
  }
}
function plant(c, x, y, h) {
  const { rand, line, box, ellipse, poly } = c
  const cols = ['#222d52', '#166275', '#148e87', '#27ae8d', '#68d59b']
  for (let i = 0; i < 11; i++) {
    const dx = rand(-22, 27),
      dy = rand((h / 3) | 0, h)
    const u = x + dx,
      v = y - dy
    line(x, y, u, v, cols[0], 2)
    for (let j = 0; j < 3; j++) {
      const k = Math.round(x + dx * (1 - j * 0.19)),
        g = Math.round(y - dy * (1 - j * 0.19)),
        r = j % 2 ? -8 : 8
      const m = rand(0, 3)
      poly(cols[m], [k, g + 4], [k + r, g], [k + r * 1.5, g - 6], [k + r * 0.5, g - 5], [k, g - 3])
      line(k, g + 2, k + r, g - 3, cols[m + 1])
    }
  }
  poly(black, [x - 13, y], [x + 14, y], [x + 11, y + 17], [x - 10, y + 17])
  poly(wood, [x - 11, y + 2], [x + 12, y + 2], [x + 10, y + 15], [x - 8, y + 15])
  box(x - 13, y - 1, 28, 5, plum)
  box(x - 12, y - 1, 25, 2, oak)
  box(x - 6, y + 5, 2, 8, oak)
  box(x + 5, y + 4, 4, 11, mauve)
}
function wall(c) {
  const { box, ellipse, poly, line, shine, pixel, rand } = c
  windowLight(c)
  // Print, record, shelf and books.
  box(289, 3, 85, 75, black)
  box(291, 5, 81, 70, mauve)
  box(294, 8, 75, 64, night)
  ellipse(336, 34, 24, 22, rose)
  ellipse(336, 34, 21, 21, pink)
  ellipse(336, 34, 18, 18, gold)
  for (let j = 0; j < 8; j++) box(310, 31 + 3 * j, 52, j < 3 ? 1 : 2, rose)
  poly(
    ink,
    [302, 67],
    [302, 41],
    [311, 42],
    [316, 48],
    [326, 38],
    [332, 42],
    [352, 23],
    [365, 35],
    [365, 68],
  )
  poly(lav, [340, 36], [353, 21], [362, 34], [352, 30], [351, 35], [349, 33])
  c.text(312, 57, 'ZENITH', cream)
  for (let x of [305, 313, 321, 332, 338, 345, 351, 359, 365, 370]) {
    const h = rand(16, 37),
      color = [blue, lav, rose, night, mauve][rand(0, 4)]
    box(x, 100 - h, 7, h, black)
    box(x + 1, 101 - h, 5, h - 2, color)
    box(x + 2, 104 - h, 3, 1, ivory)
    box(x + 2, 106 - h, 3, 1, plum)
    box(x + 1, 94, 5, 1, pink)
  }
  box(291, 100, 93, 6, wood)
  box(291, 100, 93, 1, pink)
  box(302, 106, 92, 6, ink)
  box(327, 108, 4, 23, ink)
  box(329, 107, 1, 21, lav)
  // Desk and cables.
  box(0, 148, 384, 68, black)
  box(0, 151, 384, 35, wood)
  for (let j = 0; j < 80; j++) box(rand(0, 372), rand(151, 185), rand(6, 45), 1, rand() ? plum : oak)
  box(0, 151, 384, 2, pink)
  box(0, 183, 384, 1, pink)
  box(0, 186, 384, 6, plum)
  for (let x = 0; x < 384; x += 24) box(x, 187, 14, 1, rose)
  ellipse(195, 157, 137, 10, plum)
  for (let u of [-1, 1]) {
    const x = u === 1 ? 310 : 62
    line(x, 124, x + u * 13, 133, black, 3)
    line(x + u * 13, 133, x + u * 10, 145, black, 3)
    line(x + u * 10, 145, x + u * 31, 149, black, 3)
  }
  plant(c, 27, 144, 47)
  // Standing speaker and coffee.
  box(315, 114, 30, 48, black)
  box(317, 115, 26, 44, plum)
  box(318, 117, 23, 40, ink)
  for (let [y, r] of [
    [126, 6],
    [145, 10],
  ]) {
    ellipse(329, y, r, r, lav)
    ellipse(329, y, r - 1, r - 1, night)
    ellipse(329, y, Math.floor(r / 2), Math.floor(r / 2), plum)
    pixel(329, y, pink)
  }
  ellipse(355, 168, 16, 4, plum)
  ellipse(364, 155, 9, 8, ivory)
  ellipse(364, 155, 6, 5, wood)
  box(342, 145, 21, 22, ivory)
  box(355, 145, 8, 22, oak)
  box(343, 147, 4, 18, cream)
  ellipse(352, 145, 10, 2, cream)
  ellipse(352, 145, 8, 1, plum)
  c.text(349, 153, 'X', rose)
  for (let j = 0; j < 4; j++) box(340 + rand(4, 13), rand(120, 139), 2, 6, '#fbbfc18c')
  // Cassette drive and desk display.
  box(42, 117, 30, 44, black)
  box(44, 118, 26, 40, gray)
  box(45, 119, 25, 13, ivory)
  box(48, 123, 20, 3, ink)
  box(48, 134, 18, 3, night)
  box(53, 140, 6, 2, mint)
  for (let j = 0; j < 3; j++) box(50, 146 + 3 * j, 14, 1, plum)
  // Heavy CRT housing with inner bevel.
  c.badge(68, 7, 245, 158, black, plum)
  c.badge(70, 5, 240, 156, ink, gray)
  c.badge(71, 4, 238, 154, mauve, ivory)
  box(79, 6, 222, 3, cream)
  box(73, 9, 3, 138, cream)
  box(83, 154, 218, 3, gray)
  box(304, 9, 4, 145, oak)
  c.badge(83, 15, 218, 131, gray, oak)
  c.badge(84, 16, 216, 129, mauve, plum)
  c.badge(87, 18, 210, 125, night, black)
  c.badge(91, 21, 202, 119, '#29345f', ink)
  box(94, 25, 196, 112, blue)
  box(96, 27, 192, 108, '#183456')
  for (let j = 0; j < 8; j++) box(87 + 5 * j, 149, 3, 3, mauve)
  box(254, 148, 20, 5, gray)
  box(256, 149, 17, 2, black)
  box(282, 147, 11, 7, plum)
  box(283, 148, 9, 4, ink)
  box(284, 149, 6, 2, mint)
  box(170, 148, 46, 6, gray)
  box(173, 149, 40, 2, mauve)
  box(187, 151, 12, 1, cream)
  // Mechanical keyboard.
  poly(black, [97, 161], [283, 161], [296, 188], [84, 188])
  poly(gray, [99, 163], [282, 163], [291, 185], [88, 185])
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 18; k++) {
      const x = 99 + k * 10 - j,
        y = 164 + 5 * j
      box(x, y, 9, 5, night)
      box(x, y, 8, 3, k < 2 || k === 17 ? oak : lav)
      box(x, y, 8, 1, ivory)
    }
  box(151, 179, 66, 4, ink)
  box(152, 179, 64, 3, ivory)
  box(152, 179, 63, 1, cream)
  ellipse(317, 178, 10, 7, ink)
  ellipse(317, 176, 9, 6, ivory)
  box(317, 171, 1, 4, plum)
  for (let y = 0; y < 3; y++) box(0, 195 + y * 9, 384, 1, night)
}

function tunnel(c, i) {
  const { poly, box, ellipse, rand, line, shine } = c
  const colors = [black, '#161434', '#251755', '#491a6d', '#262075', '#242c79', '#203879', '#185587']
  box(0, 0, 384, 216, black)
  const x = 192 + Math.round(Math.sin(i * 0.43) * 12),
    y = 108 + Math.round(Math.cos(i * 0.56) * 6)
  const ring = (r, col, rot = 0) => {
    const pts = []
    for (let j = 0; j < 8; j++) {
      const angle = rot + 0.785398 * j
      pts.push([x + Math.cos(angle) * r * 1.36, y + Math.sin(angle) * r])
    }
    poly(col, ...pts)
  }
  for (let j = 0; j < 7; j++) {
    const radius = 188 - j * 22
    ring(radius, colors[j], i * 0.04 + j * 0.2)
  }
  for (let j = 0; j < 16; j++) {
    const a = (Math.PI * j) / 8 + i * 0.038
    line(
      x + Math.cos(a) * 8,
      y + Math.sin(a) * 8,
      x + Math.cos(a) * 250,
      y + Math.sin(a) * 250,
      j % 2 === 0 ? plum : '#284369',
    )
  }
  for (let j = 0; j < 8; j++) {
    const u = ((j * 16 + i * 6) % 128) / 128,
      r = 8 + u * u * u * 200
    for (let k = 0; k < 8; k++) {
      const t = (Math.PI * k) / 4 + i * 0.035 + u * 0.43
      const col = j % 2 ? pink : cyan
      line(
        x + r * 1.42 * Math.cos(t),
        y + r * Math.sin(t),
        x + r * 1.42 * Math.cos(t + 0.7854),
        y + r * Math.sin(t + 0.7854),
        col,
        r > 100 ? 2 : 1,
      )
      box(x + r * 1.42 * Math.cos(t) - 1, y + r * Math.sin(t) - 1, 3, 3, cream)
    }
  }
  for (let j = 0; j < 85; j++) {
    const t = rand(1, 628) * 0.01
    const v = ((rand(0, 90) + i * 4) % 90) / 90,
      r = v * v * 242
    line(
      x + Math.cos(t) * r,
      y + Math.sin(t) * r,
      x + Math.cos(t) * r * 1.26,
      y + Math.sin(t) * r * 1.26,
      [cyan, lav, pink, snow][j % 4],
    )
  }
  if (i >= 10) {
    const r = [0, 8, 34, 90, 224][i - 9]
    ring(r, cyan)
    ring(r * 0.82, mint)
    ring(r * 0.66, snow)
  }
}

export function inside(make) {
  make('desk', 384, 216, wall)
  for (let k = 0; k < 4; k++)
    make('glow' + k, 384, 216, (c) => {
      for (let i = 0; i < 20; i++) {
        const x = c.rand(0, 383),
          y = c.rand(0, 216)
        if ((x < 80 || x > 300) && i % 4 === k) c.shine(x, y, 1, snow)
      }
      c.box(51 + k * 2, 140, 3, 2, k === 2 ? pink : mint)
      c.box(284, 149, 6, 2, k === 1 ? cream : mint)
      for (let i = 0; i < 16; i++) c.box(110 + i * 9, 175, 4, 1, [cyan, lav, pink, gold][(i + k) % 4])
    })
  for (let i = 0; i < 14; i++) make('tunnel' + i, 384, 216, (c) => tunnel(c, i))
  const path =
    't'.repeat(6) +
    'd'.repeat(17) +
    'w' +
    'd'.repeat(4) +
    't'.repeat(6) +
    'a'.repeat(9) +
    'd'.repeat(7) +
    't'.repeat(7)
  return {
    path,
    source: `// IV    A game inside a game
table leapY = [0,9,17,22,27,31,32,31,27,22,17,9,0]
var deskX: 0..40 = 0
var hop: 0..12 = 0

fn again(){
   scene = 0 timer = 0 beat = 0 lap += 1
   pos = 0 alt = 0 dy = 0 boost = 2 look = 1 run = 0 pose = 0 shadow = 1 checkpoint = 0
   gems = 0
   gem0 = 1 gem1 = 1 gem2 = 1 gem3 = 1 gem4 = 1 gem5 = 1 gem6 = 1 gem7 = 1
   lane = 0 lean = 0 roadFrame = 0 wave = 0 rings = 0 shield = 6 stun = 0
   pilot = 7 enemy = 8 orbitStep = 0 wyrm = 28 shot = 0 shotY = 0
   fire = 0 lock = 7 spark = 0 burst = 0 impactY = 0
   deskX = 0 hop = 0
}
fn home(){
   run = pressed("ad")
   on 'a' { deskX -= 1 look = 0 }
   on 'd' { deskX += 1 look = 1 }
   if (hop) { hop = (hop+1)%13 }
   if (!hop && key == 'w') { hop = 1 }
   pose = 0
   if (run) { pose = 1+beat%4 }
   if (hop) { pose = 5 }
   if (!look) { pose += 6 }
   if (inside(deskX,13,27) && key == 'e') { again() }
}
fn visitor(){
   anim([idle,run0,run1,run2,run3,leap,back,back0,back1,back2,back3,vault],
     pose,10+deskX*8,132-leapY[hop])
}
fn room(){
   sprite(desk,0,0)
   anim([glow0,glow1,glow2,glow3],beat%4,0,0)
   text("LOOP",14,199,"#e8a4ff")
   number(lap+1,2,46,199,"#fff4d8")
   if (inside(deskX,13,27)) {
       text("E    ENTER THE SCREEN",130,199,"#67ffdf")
   } else {
       text("WALK TO THE MONITOR",136,199,"#fff4d8")
   }
   text("RINGS",320,199,"#efabde")
   number(rings,1,359,199,"#ffec73")
   visitor()
   mirror(96,27,2,4)
   visitor()
}
fn warp(){
   anim([tunnel0,tunnel1,tunnel2,tunnel3,tunnel4,tunnel5,tunnel6,tunnel7,tunnel8,tunnel9,tunnel10,tunnel11,tunnel12,tunnel13],timer,0,0)
   if (timer <= 11) {
      rect(81,86,222,44,"#0a0e22")
      rect(82,87,220,1,"#5ffac7")
      rect(82,128,220,1,"#ff629a")
      messages(["02  NIGHT DRIVE","03  STAR BREAK","04  THE RETURN"],scene/2,103,101,"#fff4da",2)
   }
}`,
  }
}
