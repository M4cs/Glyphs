// Camera nodes, collision and billboard projection for the Sun Vault.
import { seq, table } from './pack.mjs'
import { sizes } from './vault-art.mjs'
const grid = [
  ...seq(17, (i) => [0, i - 16]),
  ...[0, 20].flatMap((y) => seq(21, (i) => [i - 10, y]).filter(([x, y]) => x || y)),
  ...[-10, 10].flatMap((x) => seq(19, (i) => [x, i + 1])),
  ...seq(16, (i) => [0, i + 21]),
]
const take = (x, y, k) => {
  const n = grid.findIndex(([a, b]) => a === x && b === y)
  return n < 0 ? k : n
}
const ranges = grid.map(([x, y]) => {
  const d =
    (y < 0 ? -y : y === 0 && Math.abs(x) < 10 ? 99 : y < 20 ? 20 - y : y === 20 && x ? 99 : 36 - y) * 0.5
  const size = 1095 / Math.max(d, 1.5)
  let best = 0
  sizes.forEach((w, i) => {
    if (Math.abs(w - size) < Math.abs(sizes[best] - size)) best = i
  })
  return best
})
const waveform = (amount, cycles, phase = 0) =>
  seq(60, (i) => Math.round(amount * Math.sin((cycles * i * Math.PI) / 30 + phase)))
const cols =
  table(
    'north',
    grid.map(([x, y], i) => take(x, y + 1, i)),
  ) +
  table(
    'east',
    grid.map(([x, y], i) => take(x + 1, y, i)),
  ) +
  table(
    'south',
    grid.map(([x, y], i) => take(x, y - 1, i)),
  ) +
  table(
    'west',
    grid.map(([x, y], i) => take(x - 1, y, i)),
  ) +
  table(
    'radarX',
    grid.map(([x]) => Math.round(x * 1.5)),
  ) +
  table(
    'radarY',
    grid.map(([, y]) => Math.round(-y)),
  ) +
  table('depth', ranges) +
  table(
    'sector',
    grid.map(([x, y]) => (y < 0 ? 0 : Math.abs(x) === 10 && y < 20 ? 1 : x === 0 && y >= 20 ? 2 : -1)),
  ) +
  table('swing', waveform(8, 1)) +
  table('hoist', waveform(10, 2)) +
  table('sway', waveform(6, 3)) +
  table('bounce', waveform(5, 6)) +
  table(
    'lift',
    sizes.map((w) => Math.round(0.259 * w)),
  )
export const vault = `
// I. SUN VAULT   /   Four headings with 32 angles each.
// The camera turns independently of the four-way navigation graph.
// A step follows the nearest compass direction. Q/E are lateral steps.
${cols}
var node: 0..111 = 0
var yaw: 0..127 = 0
var field: 0..1791 = 6
var heading: 0..3 = 0
var locks: 0..3 = 0
var body: 0..3 = 3
var armor: 0..5 = 5
var recoil: 0..5 = 0
var heat: 0..15 = 0
var shield: 0..10 = 0
var damaged: 0..4 = 0
var contact: 0..1 = 1
var size: 0..11 = ${ranges[0]}
var error: -256..255 = 0
var pose: 0..119 = ${ranges[0] * 10}
var chargeup: 0..40 = 0
var impact: 0..4 = 0
var burst: 0..10 = 0

fn resetVault(){
   node = 0  yaw = 0  field = 6  heading = 0
   locks = 0  body = 3  armor = 5  recoil = 0  heat = 0
   shield = 0  damaged = 0  contact = 1
   size = ${ranges[0]}  error = 0  pose = ${ranges[0] * 10}
   chargeup = 0  impact = 0  burst = 0
}

fn navigate(){
   on 'a' { yaw = (yaw-1) % 128 }
   on 'd' { yaw = (yaw+1) % 128 }
   on 'wsqe' {
      heading = (yaw + 16) / 32 % 4
      on 'q' { heading = (heading+3) % 4 }
      on 'e' { heading = (heading+1) % 4 }
      on 's' { heading = (heading+2) % 4 }
      if (heading == 0) {
         // Each sentinel guards a physical threshold.
         if ((node != 12 || locks > 0) &&
             ((node != 73 && node != 92) || locks > 1) &&
             (node != 107 || locks > 2)) {
            node = north[node]
         }
      }
      if (heading == 1) { node = east[node] }
      if (heading == 2) { node = south[node] }
      if (heading == 3) { node = west[node] }
   }
   on 'wasdqe' {
      field = node * 16
      field += (6 + yaw / 8) % 16
   }
}

fn projectEnemy(){
   // Four aim units per yaw step. Positive error is right of centre.
   contact = sector[node] == locks
   if (contact) {
      size = depth[node]
      error = wrap(0 - 4 * yaw, -256, 255)
      error = wrap(error + swing[beat], -256, 255)
      pose = size * 10
      if (impact > 1) { pose += 8 }
      if (impact <= 1 && chargeup >= 32) { pose += 9 }
      if (impact <= 1 && chargeup < 32) { pose += beat / 2 % 8 }
   }
}
fn takeShot(){
   heat += 5
   recoil = 5
   if (contact && abs(error) <= 3 + size / 2){
      impact = 4
      body -= 1
      if (!body) {
         locks += 1
         contact = 0  chargeup = 0
         body = 3  burst = 10
      }
   }
}
fn vaultStep(){
   if (!armor){
      on 'f' { resetVault() beat = 0 }
   } else {
      navigate()
      recoil -= 1  heat -= 1  damaged -= 1
      impact -= 1  shield -= 1  burst -= 1
      projectEnemy()
      on 'r' { shield = 10 }
      if (key == 'f' && !recoil && heat < 11 && !shield) { takeShot() }
      if (contact && size >= 2) {
         chargeup += 1
         if (chargeup == 40) {
            chargeup = 0
            if (!shield) { armor -= 1  damaged = 4 }
         }
      } else { chargeup = 0 }
      if (node == 111 && locks == 3) { nextAct() }
   }
}

fn vaultDraw(){
   courtyard(field,yaw)
   if (contact && abs(error) < 106) {
      guardian(pose,126 + 6*error,18 + hoist[beat])
      target(body,339 + 6*error,187 - lift[size])
   }
   if (burst) { flare(10-burst,212 + 6*error,74) }
   sparks(beat / 5,0,0)
   shadow(0,0)
   if (armor) {
      if (impact) { hitSpark(4-impact,292,118) }
      rifle(shield ? 3 : (recoil >= 4 ? 1 : (recoil ? 2 : 0)),
            sway[beat], bounce[beat]+5)
      if (recoil >= 4 && !shield) { beam(5-recoil,331+sway[beat],159+bounce[beat]) }
      if (shield) { barrier(0,0) }
      if (damaged) { breach(0,0) }
      if (chargeup >= 28) { incoming(chargeup-28,305,23) }
      if (node == 16 && (yaw < 16 || yaw >= 112)) { routeMark(0,296,295) }
      if ((node == 17 && inside(yaw,80,111)) || (node == 57 && (yaw < 16 || yaw >= 112))) { routeMark(node==17 ? 2 : 1,296,295) }
      if ((node == 36 && inside(yaw,16,47)) || (node == 37 && (yaw < 16 || yaw >= 112))) { routeMark(node==36 ? 1 : 2,296,295) }
      if (node == 47 && !near(wrap(yaw,-64,63),0,15)) { routeMark(yaw<64 ? 1 : 2,296,295) }
      mission(locks,24,22)
      scanner(653,10)
      bearing((yaw+2)/4%32,687+radarX[node],58+radarY[node])
      integrity(armor,24,364)
      charge(heat,576,364)
      aiming(impact>0,362,194)
   } else {
      breach(0,0)
      defeat(196,158)
   }
}
`
export { grid }
