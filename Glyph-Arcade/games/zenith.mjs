import { gradients } from './horizon.mjs'
import { mix } from './artkit.mjs'

const voidInk = '#070c21',
  ink = '#0b1934',
  deep = '#11234c',
  indigo = '#303f86',
  cobalt = '#20559e',
  river = '#0088af',
  aqua = '#00c4cb',
  sea = '#2ef8e7',
  pale = '#bbffed',
  light = '#fff6dc',
  gold = '#ffcf53',
  amber = '#ff7835',
  hot = '#fa3656',
  red = '#c2214b',
  wine = '#72174e',
  plum = '#331643'
function space(c) {
  const { box, ellipse, pixel, shine, line, rand } = c
  gradients(c, 0, 216, [voidInk, '#10245d', '#193787', '#116f95', '#26bea6'], 30)
  for (let n = 0; n < 115; n++) {
    const x = rand(0, 384),
      y = rand(0, 216)
    if (n % 17 === 0) shine(x, y, 2, n % 2 ? sea : light)
    else pixel(x, y, [river, light, cobalt, pale][n % 4])
  }
  // The dark hemisphere and its rim.
  const x = 144,
    y = 105
  for (let [r, col] of [
    [83, cobalt],
    [80, river],
    [78, aqua],
    [76, sea],
    [75, pale],
    [73, sea],
    [69, aqua],
    [64, river],
  ])
    ellipse(x, y, r, r, col)
  for (let i = 0; i < 47; i++) {
    const yy = rand(-69, 68),
      d = Math.floor(Math.sqrt(72 * 72 - yy * yy))
    const xx = rand(-d, d)
    const span = Math.min(d - xx, rand(10, 75))
    box(x + xx, y + yy, span, rand(1, 4), i % 3 === 0 ? sea : aqua)
    if (i % 5 === 0) box(x + xx + 2, y + yy + 2, Math.min(span, 12), 1, pale)
  }
  ellipse(x - 10, y + 10, 62, 63, cobalt)
  ellipse(x - 14, y + 14, 55, 55, indigo)
  // Foreground orbit ellipses.
  for (let z = 0; z < 5; z++) {
    const r = [103, 109, 113, 126, 140][z]
    for (let t = -60; t <= 212; t++) {
      const a = (t * Math.PI) / 200
      const X = Math.round(x + r * Math.cos(a)),
        Y = Math.round(y - r * 0.42 * Math.cos(a) + 14 * Math.sin(a))
      if (t < 0 && X < x + 69) continue
      box(X, Y, 3, z % 2 ? 1 : 2, [sea, pale, light, aqua, sea][z])
    }
  }
  for (let [a, b, r] of [
    [28, 163, 13],
    [226, 32, 7],
    [294, 65, 23],
    [136, 58, 4],
    [337, 171, 20],
  ]) {
    ellipse(a, b, r + 1, r + 1, pale)
    ellipse(a, b, r, r, river)
    ellipse(a - 2, b + 2, r - 2, r - 2, deep)
  }
}
function rock(c, x, y, r, d) {
  const { poly, rand, line } = c
  const pts = []
  for (let i = 0; i < 10; i++) {
    const n = (r * rand(7, 11)) / 10,
      t = (i * Math.PI) / 5
    pts.push([x + Math.cos(t) * n, y + Math.sin(t) * n * 0.74])
  }
  poly(d ? ink : indigo, ...pts)
  for (let n = 0; n < 6; n++)
    poly([cobalt, river, indigo, deep, deeps(d), ink][n], pts[n + 4], pts[(n + 5) % 10], [x + 2, y])
  if (r > 5) line(...pts[7], ...pts[8], sea)
}
const deeps = (d) => (d ? deep : cobalt)
function rider(c, n) {
  const { poly, box, line, pixel, ellipse, shine } = c
  const length = [8, 1, 6, 3][n]
  for (const q of [-1, 1]) {
    const y = (i) => 22 + q * i
    const path = (col, ...pts) => poly(col, ...pts.map(([x, a]) => [x, y(a)]))
    path(voidInk, [17, 4], [11, 17], [21, 15], [34, 10], [52, 6], [54, 2])
    path(cobalt, [17, 7], [13, 15], [20, 13], [33, 8], [44, 6])
    path(hot, [21, 4], [12, 19], [15, 19], [29, 9], [37, 6])
    line(12, y(19), 23, y(8), amber)
    box(19, y(9) - 1, 15, 3, voidInk)
    box(20, y(9), 17, 1, sea)
    path(amber, [21, 7], [18, 11], [length, 9], [17, 8])
    line(6 + length, y(9), 20, y(9), gold, 2)
  }
  poly(voidInk, [14, 14], [37, 14], [59, 21], [59, 24], [39, 29], [15, 30], [10, 22])
  poly('#5b66aa', [15, 16], [44, 18], [56, 22], [41, 26], [14, 27], [11, 22])
  poly(pale, [24, 17], [36, 14], [58, 22], [32, 22])
  poly(ink, [25, 20], [34, 16], [43, 17], [49, 21], [36, 22])
  box(33, 17, 9, 2, sea)
  line(28, 24, 46, 25, light)
  box(16, 17, 6, 10, hot)
  box(16, 17, 6, 3, light)
  ellipse(13, 22, 4, 4, cobalt)
  ellipse(11, 22, 3, 3, sea)
  box(0, 22, 11, 2, sea)
  box(3, 22, 10, 1, light)
  shine(10, 22, n % 2 === 0 ? 2 : 3, light)
}
function scale(c, n) {
  const { ellipse, poly, line, box, pixel } = c,
    x = 25,
    y = 24
  for (const [r, a, b] of [
    [20, voidInk, 20],
    [18, plum, 17],
    [16, wine, 16],
    [13, red, 14],
    [10, ink, 10],
    [8, amber, 9],
    [5, hot, 6],
    [3, gold, 4],
  ]) {
    ellipse(x, y, r, b, a)
  }
  poly(voidInk, [12, 14], [20, 7], [31, 1], [30, 10], [41, 13], [34, 17])
  poly(amber, [16, 12], [29, 4], [27, 10], [35, 13], [24, 11])
  poly(gold, [24, 42], [34, 28], [41, 28], [32, 42])
  line(9, 24, 13, 31, hot, 2)
  line(10, 24, 12, 28, gold)
  box(23 + (n % 3), y - 4, 3, 7, light)
}
function head(c, n) {
  const { line, poly, box, ellipse, shine, rand } = c
  // Draw the long swept horns with alternating cold and hot metal.
  const up = n % 2 ? 3 : 0
  poly(
    voidInk,
    [32, 45],
    [39, 30],
    [57, 26],
    [95, 6],
    [107, 5],
    [84, 25],
    [77, 29],
    [112, 19],
    [106, 32],
    [121, 41],
    [90, 58],
    [110, 71],
    [94, 78],
    [124, 96],
    [88, 95],
    [74, 109],
    [86, 129],
    [59, 119],
    [31, 105],
    [18, 100],
    [5, 94],
    [10, 80],
    [28, 70],
    [21, 58],
  )
  poly(
    plum,
    [35, 50],
    [45, 34],
    [70, 32],
    [102, 26],
    [84, 43],
    [116, 41],
    [83, 62],
    [100, 71],
    [76, 79],
    [114, 92],
    [83, 90],
    [68, 106],
    [77, 123],
    [47, 109],
    [27, 94],
    [20, 84],
    [35, 67],
  )
  for (let i = 0; i < 7; i++) {
    const x = 73 + rand(-4, 9),
      y = 36 + i * 9
    poly(wine, [x - 12, y], [x + 15, y - 6], [x + 7, y + 4], [x + 13, y + 9], [x - 21, y + 8])
    line(x + 6, y, x - 7, y + 5, red, 2)
  }
  // Mechanical jaw.
  poly(voidInk, [11, 74], [38, 72], [54, 83], [44, 99], [13, 103], [2, 96])
  poly(red, [12, 89 + up], [34, 88], [45, 84], [52, 91], [34, 102], [9, 100], [2, 96])
  poly(hot, [10, 93 + up], [43, 91], [34, 97], [8, 98])
  poly(amber, [10, 96 + up], [36, 94], [25, 98])
  for (let k = 0; k < 4; k++) {
    const x = 11 + k * 8
    poly(light, [x, 91 + up], [x + 2, 82 + up], [x + 5, 91 + up])
  }
  poly(
    wine,
    [22, 65],
    [34, 39],
    [55, 31],
    [77, 39],
    [64, 61],
    [73, 76],
    [58, 95],
    [42, 77],
    [5, 78],
    [3, 70],
  )
  poly(
    red,
    [4, 71],
    [38, 51],
    [42, 35],
    [71, 39],
    [60, 57],
    [70, 65],
    [63, 76],
    [50, 69],
    [41, 76],
    [20, 77],
    [7, 76],
  )
  poly(hot, [4, 71], [33, 56], [48, 33], [62, 36], [41, 63], [30, 68], [30, 73], [12, 74])
  poly(amber, [6, 69], [35, 53], [29, 62], [41, 60], [17, 70])
  poly(voidInk, [27, 56], [42, 45], [64, 43], [53, 58], [33, 61])
  poly(amber, [30, 56], [41, 51], [58, 46], [45, 57])
  poly(light, [34, 56], [43, 52], [52, 49], [44, 55])
  box(42, 51, 2, 5, voidInk)
  poly(
    gold,
    [30, 53],
    [47, 36],
    [63, 30],
    [85, 17],
    [100, 8],
    [83, 23],
    [72, 30],
    [88, 26],
    [68, 36],
    [45, 43],
  )
  line(48, 36, 90, 15, light)
  line(32, 51, 44, 39, light)
  poly(hot, [49, 61], [79, 47], [65, 62], [74, 64], [54, 65])
  poly(gold, [53, 62], [72, 52], [63, 61])
  box(10, 70, 5, 2, ink)
  box(9, 69, 3, 2, ink)
  for (let k = 0; k < 5; k++) {
    const x = 6 + k * 8
    poly(light, [x, 76], [x + 3, 85 - (k % 2) * 4], [x + 6, 76])
  }
  poly(amber, [22, 101], [50, 96], [43, 104], [63, 102], [46, 109])
  for (let j = 0; j < 8; j++) {
    const x = 53 + j * 7,
      y = 22 + Math.floor(Math.sin((j + n) * 0.9) * 7)
    line(x, y + 4, x + 14, y - 6, j % 2 ? hot : amber, 2)
  }
  // Pulse in the mouth.
  const r = [3, 5, 7, 5][n]
  ellipse(23, 84, r + 3, r + 1, hot)
  ellipse(23, 84, r, r - 1, gold)
  shine(23, 84, r, light)
  ellipse(80, 69, 14, 14, voidInk)
  ellipse(80, 69, 12, 12, '#c83544')
  ellipse(80, 69, 10, 10, wine)
  ellipse(80, 69, 7, 7, amber)
  ellipse(80, 69, r - 1, r - 1, light)
}
function wing(c, f) {
  const { line, poly } = c
  const u = f === 1 ? 12 : f === 2 ? 21 : 0
  poly(
    voidInk,
    [33, 82],
    [58, 38],
    [99, 19],
    [163, 2 + u],
    [158, 16 + u],
    [135, 29 + u],
    [147, 30 + u],
    [113, 44 + u],
    [126, 58 + u],
    [89, 56 + u],
    [64, 75],
    [69, 91],
    [38, 97],
  )
  poly(wine, [37, 81], [60, 42], [98, 22], [157, 7 + u], [117, 35 + u], [89, 50], [64, 71], [60, 85])
  poly(red, [43, 72], [68, 38], [156, 6 + u], [103, 26 + u])
  line(63, 39, 155, u + 7, hot, 3)
  line(71, 37, 149, u + 8, gold)
  for (let i = 0; i < 3; i++) {
    const x = 80 + i * 23
    line(76, 36, x, 58 - i * 10 + u / 2, ink, 3)
    line(75, 36, x, 57 - i * 10 + u / 2, hot)
  }
  poly(gold, [55, 48], [64, 27], [77, 19], [68, 38])
}

function nova(c, j) {
  const { ellipse, box, line, shine, rand } = c
  for (let i = 0; i < 15; i++) {
    const a = (i * Math.PI * 2) / 15,
      r = rand(22, 85) + j * 5
    const x = 90 + Math.cos(a) * r,
      y = 90 + Math.sin(a) * r
    line(x, y, 90 + (x - 90) * 0.69, 90 + (y - 90) * 0.69, gold)
    shine(x, y, (i % 3) + 1, light)
  }
  for (let k = 0; k < 22; k++) {
    const x = rand(38, 141),
      y = rand(40, 150),
      r = rand(9, 32)
    ellipse(x, y, r, r, red)
    ellipse(x, y - 1, r - 2, r - 2, amber)
    ellipse(x, y - 3, r - 6, r - 6, gold)
    shine(x, y, (r * 0.35) | 0, light)
  }
  ellipse(90, 90, 38, 38, gold)
  ellipse(90, 90, 26, 26, light)
  shine(90, 90, 78, light)
}
export function zenith(make) {
  make('orbit', 384, 216, space)
  for (let j = 0; j < 4; j++) {
    make('rider' + j, 62, 46, (c) => rider(c, j))
    make('drake' + j, 128, 132, (c) => head(c, j))
    make('scales' + j, 50, 50, (c) => scale(c, j))
    make('nova' + j, 180, 180, (c) => nova(c, j), 184 + j)
    make('comets' + j, 384, 216, (c) => {
      for (let k = 0; k < 64; k++) {
        const x = (c.rand(0, 384) + 384 - j * (k % 2 ? 10 : 5)) % 384,
          y = c.rand(2, 215)
        c.box(x, y, k % 5 === 3 ? 9 : 3, 1, k % 5 === 1 ? pale : river)
      }
    })
  }
  for (let i = 0; i < 3; i++) make('fin' + i, 170, 100, (c) => wing(c, i))
  make('rocks', 384, 216, (c) => {
    const data = []
    for (let n = 0; n < 24; n++) {
      const x = c.rand(0, 383),
        y = c.rand(1, 56) + c.rand() * 151,
        r = c.rand(4, 20)
      data.push([x, y, r, c.rand()])
    }
    for (const a of data) {
      rock(c, ...a)
    }
  })
  make('debris', 768, 216, (c) => {
    c.stamp('rocks', 0, 0)
    c.stamp('rocks', 384, 0)
  })
  make('laser', 64, 16, (c) => {
    c.ellipse(33, 7, 30, 4, blue())
    c.ellipse(44, 7, 18, 4, sea)
    c.box(2, 7, 60, 1, sea)
    c.box(24, 6, 36, 3, light)
    c.shine(56, 7, 5, light)
  })
  function blue() {
    return '#0f7ecc'
  }
  make('orb', 75, 32, (c) => {
    c.poly(hot, [6, 5], [72, 9], [43, 14], [68, 19], [22, 25], [48, 28], [6, 27])
    c.ellipse(14, 16, 14, 14, red)
    c.ellipse(15, 16, 12, 12, amber)
    c.ellipse(16, 16, 8, 8, gold)
    c.shine(15, 16, 7, light)
    c.box(15, 15, 31, 2, gold)
  })
  make('pin', 237, 18, (c) => {
    for (let x = 0; x < 237; x += 11) c.box(x, 8, 6, 1, hot)
    c.ellipse(10, 8, 8, 8, hot)
    c.ellipse(10, 8, 6, 6, null)
    c.shine(10, 8, 2, light)
  })
  make('sparkHit', 58, 58, (c) => {
    for (let i = 0; i < 12; i++) {
      const t = (i * Math.PI) / 6
      c.line(29 + Math.cos(t) * 26, 29 + Math.sin(t) * 26, 29, 29, gold, 2)
    }
    c.ellipse(29, 29, 17, 17, light)
    c.shine(29, 29, 25, light)
  })
  make('flightHUD', 384, 216, (c) => {
    c.badge(12, 11, 82, 29, voidInk, ink)
    c.text(20, 17, 'SHIELD', pale)
    c.badge(224, 11, 148, 29, voidInk, ink)
    c.text(231, 17, 'ASTRAL WYRM', gold)
    c.badge(12, 184, 182, 20, voidInk, ink)
    c.text(20, 191, 'W / S   STEER     F   FIRE', light)
  })
  const wave = Array.from({ length: 48 }, (_, i) => Math.round(7.5 + 4.5 * Math.sin((Math.PI * i) / 24)))
  const px = Array.from({ length: 24 }, (_, i) => Math.round(12 * Math.cos((2 * Math.PI * i) / 24)))
  const path =
    'sssfsttttfwwtttfwwwwtfwwtttfsttttfsstttfsssstfsstttfwtttsfwwwttfwwwwtfwwtttfsttttfsstttf' +
    't'.repeat(18)
  return {
    path,
    source: `// III    The astral wyrm
table skyY = [${wave}]
table sway = [${px}]
var pilot: 1..13 = 7
var enemy: 0..14 = 8
var orbitStep: 0..47 = 0
var wyrm: 0..28 = 28
var shot: 0..6 = 0
var shotY: 0..14 = 0
var fire: 0..19 = 0
var lock: 0..14 = 7
var spark: 0..3 = 0
var impactY: 0..14 = 0
var burst: 0..18 = 0

fn shoot(){
   if (shot >= 6) {
      if (near(enemy,shotY,2)) {
         wyrm -= 1
         if (rings >= 4 || gems >= 6) { wyrm -= 1 }
         spark = 2 impactY = enemy
      }
      shot = 0
   }
   if (shot) { shot += 1 }
   if (wyrm && !shot && key == 'f') { shotY = pilot shot = 1 }
}
fn attacks(){
   fire = (fire + 1) % 20
   if (fire == 4) { lock = pilot }
   if (fire == 18 && near(pilot,lock,1)) {
      shield -= 1 stun = 5
   }
   if (!shield) { shield = 6 wyrm = 28 shot = 0 pilot = 7 }
}
fn fly(){
   on 'w' { pilot -= 1 }
   on 's' { pilot += 1 }
   spark -= 1 stun -= 1
   if (wyrm) {
      orbitStep = (orbitStep + 1) % 48
      enemy = skyY[orbitStep]
      attacks()
      shoot()
   } else {
      burst += 1
      if (burst >= 18) { scene = 5 timer = 0 }
   }
}

fn segment(x, n){
   anim([scales0,scales1,scales2,scales3],(beat+n)%4,
        x+sway[(orbitStep+n)%24],16+10*skyY[(orbitStep+n)%48])
}
fn showdown(){
   sprite(orbit,0,0)
   anim([comets0,comets1,comets2,comets3],beat%4,0,0)
   sprite(debris, -orbitStep*8,0)
   if (burst < 6) {
      segment(364,28)
      segment(342,23)
      segment(336,18)
      segment(339,13)
      segment(333,8)
      segment(311,4)
      anim([fin0,fin1,fin2,fin1],(beat/2)%4,228,-60+10*enemy)
      anim([drake0,drake1,drake2,drake3],beat%4,239,-48+10*enemy)
   }
   if (wyrm && fire >= 4 && fire < 10) { sprite(pin,50,27+lock*10) }
   if (wyrm && fire >= 10) {
      sprite(orb,236-(fire-10)*25,20+lock*10)
   }
   if (shot) { sprite(laser,8+shot*33,29+shotY*10) }
   anim([rider0,rider1,rider2,rider3],beat%4,26+burst*14,14+pilot*10)
   if (spark) { sprite(sparkHit,222,8+impactY*10) }
   if (burst && burst <= 12) {
      anim([nova0,nova1,nova2,nova3],burst%4,195,-46+10*enemy)
   }
   if (stun) { sprite(impact,0,0) }
   if (wyrm) {
      sprite(flightHUD,0,0)
      meter(shield,6,20,28,66,4,"#2ef8e7","#293369")
      meter(wyrm,28,231,28,133,4,"#ff5345","#733055")
   }
}`,
  }
}
