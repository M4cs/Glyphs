import { gradients, peaks } from './horizon.mjs'
import { mix } from './artkit.mjs'

const ink = '#0b0926',
  violet = '#211650',
  aub = '#431c68',
  lilac = '#8459d2',
  pink = '#f83398',
  peach = '#ffaf75',
  gold = '#ffe472',
  white = '#fff9d9',
  blue = '#2379fa',
  cyan = '#38f7ff'
function sky(c) {
  const { w, box, ellipse, line, rand, shine, pixel } = c
  gradients(c, 0, 92, [ink, '#361461', '#812484', '#df3c8d', '#ff775f', peach], 32)
  for (let i = 0; i < 106; i++) {
    const x = rand(1, 382),
      y = rand(1, 74)
    if (i % 15 === 2) shine(x, y, 1, '#ffb9f7')
    else pixel(x, y, i % 3 ? white : lilac)
  }
  for (let [r, k] of [
    [47, '#962257'],
    [45, '#ff2964'],
    [43, '#ff5266'],
    [42, '#ffb870'],
  ])
    ellipse(193, 73, r, r, k)
  for (let j = 0; j < 76; j++) {
    const d = Math.floor(Math.sqrt(41 ** 2 - (j - 41) ** 2))
    box(193 - d, 32 + j, 2 * d + 1, 1, j < 25 ? gold : j < 33 ? peach : j < 47 ? '#ff8b65' : '#ff6770')
    if (j > 18 && j % 5 === 0) box(193 - d, 32 + j, 2 * d + 1, j < 33 ? 1 : j < 46 ? 2 : 3, '#cf3070')
  }
  line(93, 62, 194, 53, '#ffb664')
  line(194, 53, 311, 16, '#ffb664')
  line(114, 61, 230, 43, '#ff62ab')
  line(230, 43, 272, 30, '#ffe59a')
  for (let k = 0; k < 7; k++) box(rand(60, 270), rand(66, 88), rand(25, 77), 1, pink)
}
function city(c) {
  const { box, line, ellipse, poly, pixel, rand, w } = c
  peaks(c, -1, 65, 31, 40, '#6b2d86', '#521d74', '#88236f', pink)
  for (let j = 0; j < 3; j++) {
    let x = -2
    while (x < w) {
      // leave a window between the towers for the sun
      const distance = Math.abs(x - w / 2),
        a = rand(5 + j * 2, 14 + j * 5)
      const h = rand(8, Math.min(83, 13 + Math.floor(distance * 0.41) + j * 7))
      const y = 86 - h
      const color = ['#652781', '#36166a', '#141039'][j],
        edge = ['#f04798', '#9236a4', '#5735a5'][j],
        lamp = rand() ? pink : cyan
      box(x, y, a, 90, color)
      box(x, y, a, 1, edge)
      box(x + 1, y, 1, h, edge)
      if (rand()) {
        box(x + Math.floor(a / 3), y - 4, Math.ceil(a / 2), 5, color)
        line(x + a / 2, y - rand(4, 10), x + a / 2, y, color)
        pixel(Math.round(x + a / 2), y - 6, lamp)
      }
      for (let r = y + 3; r < 86; r += rand(3, 5))
        for (let z = x + 3; z < x + a - 1; z += 4) {
          if (rand(0, 2)) box(z, r, 2, 1, rand(0, 4) ? edge : lamp)
        }
      if (j === 2 && h > 40) {
        box(x + a - 3, y + 1, 2, h - 3, lamp)
        box(x + 2, y + 5, a - 4, 10, ink)
        for (let z = x + 3; z < x + a - 4; z += 3) box(z, y + 7, 2, rand(1, 6), lamp)
      }
      x += a + rand(0, 4)
    }
  }
  for (let x of [93, 345]) {
    const y = x < 160 ? 19 : 28
    box(x - 7, y, 16, 87, ink)
    box(x - 5, y + 4, 10, 44, blue)
    poly(violet, [x - 13, 86], [x - 12, y + 14], [x + 1, y - 9], [x + 12, y + 23], [x + 12, 86])
    line(x, y - 12, x, y + 36, pink, 2)
    line(x - 1, y + 8, x - 1, y + 18, white)
    line(x - 10, y + 14, x - 10, y + 62, lilac)
    box(x - 6, y + 24, 19, 24, ink)
    box(x - 5, y + 25, 17, 21, pink)
    box(x - 4, y + 26, 15, 19, aub)
    c.text(x, y + 29, x === 93 ? 'V' : 'Z', white)
    line(x - 1, y + 41, x + 7, y + 41, cyan)
  }
  box(0, 84, w, 20, ink)
}
function ground(c, j) {
  const { rand } = c
  const line = (x, y, u, v, col, k = 1) => c.line(x, y + 32, u, v + 32, col, k)
  const box = (x, y, w, h, col) => c.box(x, y + 32, w, h, col)
  box(0, 0, 384, 124, ink)
  for (let y = 0; y < 124; y++) {
    const a = y / 122,
      x = 5 + Math.round(235 * a)
    box(
      192 - x,
      y,
      2 * x + 1,
      1,
      ['#32174c', '#261245', '#19113b', '#151231', '#14112c', '#100f2b'][Math.min(5, (y / 21) | 0)],
    )
    for (const u of [-1, 1]) {
      const side = 192 + u * x
      const road = (p, r, col) => box(192 + u * p, y, Math.ceil(r * a) + 1, 1, col)
      road(x, 3, pink)
      road(x * 0.97, 2, '#513b93')
      const wave = Math.floor(231 / (y + 5) + j / 3) % 2
      road(x * 1.03, 11, wave ? white : pink)
      if (wave) road(x * 0.26, 4, '#8675c4')
      if (wave && y > 24) road(x * 0.28, 2, white)
      road(x * 0.84, 1, '#502361')
      road(x * 1.28, 8, '#653189')
      road(x * 1.44, 5, cyan)
    }
  }
  for (let u of [-1, 1]) {
    line(192, 1, 192 + u * 204, 61, '#572974', 3)
    line(192, 2, 192 + u * 204, 58, '#d547b6', 1)
    line(192, 2, 192 + u * 204, 43, '#4334a7', 3)
    line(192, 1, 192 + u * 204, 41, cyan, 1)
    // Perspective light poles run towards the camera.
    for (let k = 8; k >= 0; k--) {
      const phase = 1 + (k - j / 6) * 0.95
      const d = Math.round(91 / phase)
      if (d > 87) continue
      const x = 192 + u * (d * 2.5 + 3),
        y = d,
        h = d * 1.34
      line(x, y - h + 4, x, y, ink, 1 + Math.floor(d / 12))
      line(x + 1, y - h + 4, x + 1, y, blue, 1 + Math.floor(d / 40))
      line(x, y - h, x - u * 0.37 * d, y - h + 2, pink, 1 + Math.floor(d / 16))
      line(x, y - h + 1, x - u * 0.32 * d, y - h + 2, white, 1 + Math.floor(d / 28))
      line(x - u * 3, y * 0.62, x - u * 3, y * 0.87, cyan)
    }
    for (let k = 0; k < 19; k++) {
      const y = rand(12, 121),
        x = 192 + u * rand(8, 180)
      line(x, y, x + (x - 192) * 0.17, y + rand(3, 6), k % 3 ? '#35215a' : '#47285e')
    }
  }
}
function sled(c, lean, flame) {
  const { line, box, ellipse, poly, pixel } = c
  ellipse(56, 47, 50, 6, '#04051fa0')
  ellipse(56, 45, 40, 4, '#862578')
  ellipse(56, 45, 31, 3, pink)
  for (const u of [-1, 1]) {
    const x = (n) => 56 + u * n
    const t = lean * u
    const patch = (col, ...ps) => poly(col, ...ps.map(([a, b]) => [x(a), b - Math.round((a * t) / 9)]))
    const ray = (a, b, d, e, col, k = 1) =>
      line(x(a), b - Math.round((a * t) / 9), x(d), e - Math.round((d * t) / 9), col, k)
    // Aerodynamic fins, a layered body and rear wheels.
    patch(ink, [1, 22], [27, 17], [47, 7], [43, 21], [52, 24], [54, 35], [48, 41], [26, 40], [0, 35])
    patch('#244186', [20, 23], [45, 10], [41, 22], [25, 25])
    ray(31, 18, 45, 10, cyan)
    patch('#7acdf0', [28, 22], [44, 21], [51, 26], [12, 26])
    patch('#e82a67', [43, 24], [49, 25], [50, 34], [43, 35])
    patch('#461d57', [1, 28], [45, 27], [46, 36], [38, 41], [1, 36])
    ray(28, 30, 49, 28, pink, 3)
    ray(33, 30, 47, 29, white, 1)
    ray(12, 35, 22, 36, cyan, 2)
    patch(ink, [21, 31], [37, 30], [38, 40], [18, 39])
    patch('#364586', [21, 32], [35, 31], [35, 39], [21, 38])
    const yy = flame ? 55 : 50
    patch(blue, [22, 33], [34, 33], [31, 45], [27, yy], [26, 45], [24, 47])
    patch(cyan, [24, 33], [33, 33], [30, 44], [28, yy - 5])
    ray(26, 34, 30, 34, white, 2)
    ray(28, 35, 28, 40, white, 2)
  }
  poly(ink, [21, 29], [31, 14], [41, 9], [71, 9], [81, 14], [92, 29])
  poly('#bceafb', [24, 25], [35, 14], [44, 11], [68, 11], [78, 14], [88, 25])
  poly('#342557', [30, 23], [38, 15], [45, 13], [67, 13], [74, 15], [81, 23])
  line(38, 15, 56, 17, cyan)
  line(56, 17, 75, 15, cyan)
  box(26, 26, 60, 4, '#3573ac')
  box(27, 26, 58, 1, cyan)
  box(41, 28, 30, 10, ink)
  box(43, 29, 26, 3, pink)
  box(45, 30, 22, 1, white)
  for (let x = 45; x < 69; x += 4) box(x, 34, 2, 3, lilac)
  ellipse(56, 22, 4, 4, ink)
  line(55, 20, 55, 23, white, 2)
  line(52, 40, 60, 40, pink)
}
function traffic(c, k, ring) {
  const { ellipse, box, line, poly } = c
  const r = reach[k],
    a = Math.round(r * 1.95),
    h = Math.round(r * 1.54),
    x = 58,
    y = 47
  if (ring) {
    ellipse(x, y, a, h, '#fc4f41')
    ellipse(x, y, Math.max(a - 1, 1), Math.max(h - 1, 1), gold)
    ellipse(x, y, Math.max(a - 1 - r * 0.18, 1), Math.max(h - 1 - r * 0.18, 1), null)
    c.shine(x, y - h, Math.max(1, (r * 0.23) | 0), white)
    c.shine(x, y + h, Math.max(1, (r * 0.23) | 0), white)
  } else {
    const t = r * 1.32
    ellipse(x, y + t * 0.45, t * 1.19, t * 0.15, ink)
    poly(
      ink,
      [x - t, y + t * 0.36],
      [x - t, y - t * 0.17],
      [x - t * 0.39, y - t * 0.45],
      [x + t * 0.39, y - t * 0.45],
      [x + t, y - t * 0.17],
      [x + t, y + t * 0.36],
    )
    box(x - t * 0.38, y - t * 0.39, t * 0.76, t * 0.2, cyan)
    box(x - t, y - t * 0.16, t * 2, t * 0.28, '#963aca')
    if (t > 6) {
      box(x - t * 0.94, y - t * 0.12, t * 1.88, 1, '#ff77cd')
      box(x - t * 0.22, y + t * 0.07, t * 0.44, Math.max(1, (t * 0.1) | 0), peach)
      box(x - t * 0.21, y - t * 0.37, t * 0.14, Math.max(1, (t * 0.13) | 0), white)
      for (let u of [-1, 1]) {
        box(x + u * t * 0.7 - t * 0.12, y + t * 0.23, t * 0.24, t * 0.24, '#221433')
        line(x + u * t * 0.78, y + t * 0.25, x + u * t * 0.32, y + t * 0.25, pink)
        line(x + u * t * 0.62, y - t * 0.21, x + u * t * 0.95, y - t * 0.48, cyan)
      }
    }
    for (let u of [-1, 1]) {
      line(x + u * t * 0.4, y, x + u * t * 0.89, y, pink, 1 + ((r * 0.13) | 0))
      box(x + u * t * 0.74, y, Math.max(1, (t * 0.13) | 0), 1, white)
    }
  }
}
const reach = [1, 2, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 19, 23, 26, 29]
const height = [0, 3, 6, 9, 11, 15, 19, 24, 30, 36, 46, 59, 72, 89, 106, 130]
export function freeway(make) {
  make('violetHour', 384, 98, sky)
  make('city', 438, 100, city)
  for (let j = 0; j < 6; j++) {
    make('road' + j, 384, 156, (c) => ground(c, j), 127 + j)
    make('jet' + j, 112, 60, (c) => sled(c, (j % 3) - 1, Math.floor(j / 3)))
  }
  for (let j = 0; j < 16; j++) {
    make('car' + j, 116, 96, (c) => traffic(c, j, false))
    make('hoop' + j, 116, 96, (c) => traffic(c, j, true))
  }
  make('dash', 384, 216, (c) => {
    c.badge(12, 12, 82, 23, ink, '#0d112e')
    c.stamp('shard0', 15, 13)
    c.text(53, 20, 'RINGS', gold)
    c.badge(285, 12, 86, 22, violet, ink)
    c.text(293, 20, 'KM/H', cyan)
    c.badge(10, 185, 85, 23, ink, ink)
    c.badge(282, 185, 84, 18, ink, ink)
    c.text(15, 191, 'SHIELD', white)
    c.text(288, 191, 'A / D  STEER', white)
  })
  make('impact', 384, 216, (c) => {
    c.box(0, 0, 384, 216, '#ff134331')
    c.box(0, 0, 384, 5, pink)
    c.box(0, 211, 384, 5, pink)
  })
  const target = [-4, 4, 0, 4, -4, 0],
    rival = [0, 0, -4, -4, 0, 4]
  let path = '',
    at = 0
  for (const goal of target) {
    const count = Math.abs(goal - at)
    path += 't'.repeat(2) + (at < goal ? 'd' : 'a').repeat(count) + 't'.repeat(14 - count)
    at = goal
  }
  const names = (n) => Array.from({ length: 16 }, (_, i) => n + i).join(',')
  return {
    path,
    source: `// II    The neon causeway
table reach = [${reach}]
table horizon = [${height}]
table route = [${target}]
table traffic = [${rival}]
var lane: -5..5 = 0
var lean: -1..1 = 0
var roadFrame: 0..15 = 0
var wave: 0..5 = 0
var rings: 0..6 = 0
var shield: 0..6 = 6
var stun: 0..5 = 0

fn drive() {
   lean = pressed("d") - pressed("a")
   lane += lean
   stun -= 1
   wave = timer / 16
   roadFrame = timer % 16
   if (roadFrame == 12) {
      if (near(lane,traffic[wave],1)) { shield -= 1 stun = 4 }
      if (near(lane,route[wave],1)) { rings += 1 }
   }
   if (timer >= 96) {
      scene = 3 timer = 0 stun = 0
      if (shield < 2) { shield = 2 }
   }
}
fn highway() {
   sprite(violetHour,0,0)
   sprite(city,-27+lane*2,6)
   anim([road0,road1,road2,road3,road4,road5],beat%6,0,60)
   anim([${names('hoop')}],roadFrame,134+route[wave]*reach[roadFrame],45+horizon[roadFrame])
   anim([${names('car')}],roadFrame,134+traffic[wave]*reach[roadFrame],45+horizon[roadFrame])
   anim([jet0,jet1,jet2,jet3,jet4,jet5],lean+1+(beat%2)*3,136+19*lane,140+bob[beat])
   if (stun) { sprite(impact,0,0) }
   sprite(dash,0,0)
   number(rings,1,37,20,"#ffffff")
   number(256 + 2*timer - stun*19,3,326,16,"#ffffff",2)
   meter(shield,6,15,201,75,3,"#4df8ee","#302354")
}`,
  }
}
