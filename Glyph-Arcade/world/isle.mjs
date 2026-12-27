import { depthOrder, locations, battleSpot } from './isle-art.mjs'
import { seq, table } from './pack.mjs'
const each = (fn) => seq(12, (i) => fn('plot' + i, i)).join('\n')
const floor = (far) =>
  depthOrder
    .map((i) => {
      const [x, y] = far ? battleSpot[i] : locations[i]
      return `   ${far ? 'farTile' : 'nearTile'}(plot${i}*10 + beat/2%10, ${x - (far ? 76 : 93)}, ${y - (far ? 119 : 136)})`
    })
    .join('\n')
const wave = (freq, amplitude) =>
  seq(60, (i) => Math.round(amplitude * Math.sin((freq * i * Math.PI) / 30)))
export const crown = `
// III. CROWNFALL   /   A twelve-plot settlement with a siege phase.
// 0 empty, 1 house, 2 mill, 3 sentry, 4 keep, 5 rubble
${table(
  'homeX',
  locations.map((p) => p[0]),
)}${table(
  'homeY',
  locations.map((p) => p[1] + 9),
)}
${table(
  'attackX',
  battleSpot.map((p) => p[0]),
)}${table(
  'attackY',
  battleSpot.map((p) => p[1]),
)}
${table('floatX', wave(1, 17))}${table('floatY', wave(2, 8))}
var mode: 0..5 = 0
var tile: 0..11 = 0
var coins: 0..99 = 22
var yieldK: 1..25 = 1
var power: 0..36 = 0
var heart: 0..4 = 4
var wyrmHP: 0..80 = 80
var mark: 0..11 = 5
var shot: 0..20 = 0
var ward: 0..14 = 0
var raised: 0..10 = 0
${each((name) => 'var ' + name + ': 0..5 = 0')}
fn startCity() {
   mode = 0  tile = 0  coins = 22  yieldK = 1  power = 0
   heart = 4  wyrmHP = 80  mark = 5  shot = 0  ward = 0  raised = 0
   ${seq(12, (i) => 'plot' + i + ' = 0').join('  ')}
}
fn decommission(kind){
   if (kind == 1) { yieldK -= 1 }
   if (kind == 2) { yieldK -= 2 }
   if (kind == 3) { power -= 1 }
   if (kind == 4) { power -= 3 }
}
fn develop(kind){
   if (key == 'q' && kind) {
      decommission(kind)
      kind = 0  coins += 2
   }
   if (key == 'e' && kind == 1 && coins >= 5) {
      kind = 2  yieldK += 1  coins -= 5  raised = 10
   }
   if (key == 'e' && !kind && coins >= 3) {
      kind = 1  yieldK += 1  coins -= 3  raised = 10
   }
   if (key == 'f' && kind == 3 && coins >= 8) {
      kind = 4  power += 2  coins -= 8  raised = 10
   }
   if (key == 'f' && !kind && coins >= 6) {
      kind = 3  power += 1  coins -= 6  raised = 10
   }
}
fn settle(){
   raised -= 1
   on 'wasd' { raised = 0 }
   on 'w' { tile = (tile + 8) % 12 }
   on 's' { tile = (tile + 4) % 12 }
   on 'a' { tile = tile / 4 * 4 + (tile+3) % 4 }
   on 'd' { tile = tile / 4 * 4 + (tile+1) % 4 }
${each((name, i) => '   if (tile == ' + i + ') { develop(' + name + ') }')}
   if (key == 'r' && power) {
      mode = 1  beat = 0  timer = 0
   }
}
fn assault(){
   shot -= 1  ward -= 1
   if (key == 'r' && coins >= 3 && !ward) {
      ward = 14  coins -= 3
   }
   if (key == 'f' && !shot) {
      shot = 20  wyrmHP -= power
   }
   if (beat == 0) { mark = (mark + 7) % 12 }
   if (beat == 35 && !ward && wyrmHP) {
      heart -= 1
${each((name, i) => '      if (mark == ' + i + ') { decommission(' + name + ')  ' + name + ' = 5 }')}
   }
   if (!heart || !power) { mode = 5 }
   if (!wyrmHP) { mode = 3  timer = 0 }
}
fn cityStep(){
   if (beat%10 == 0 && mode < 3) { coins += yieldK }
   if (mode == 3) {
      timer += 1
      if (timer == 24) { mode = 4  timer = 0 }
   }
   if (mode == 2) { assault() }
   if (mode == 1) {
      timer += 1
      if (timer == 20) { mode = 2 beat = 0 timer = 0 }
   }
   if (!mode) { settle() }
}
fn nearView(){
   land(0,9)
   water(beat/2%12,157,269)
   water(beat/2%12,271,326)
${floor(false)}
   selectPlot(beat/2%12,homeX[tile]-90,homeY[tile]-69)
   if (raised) { construction(10-raised,homeX[tile]-94,homeY[tile]-114) }
}
fn farView(){
   landFar(70,91)
   water(beat/2%12,187,302)
   water(beat/2%12,284,351)
${floor(true)}
}
fn airBattle(){
   if (beat >= 14 && beat <= 38 && !ward) {
      targetSite(beat%10,attackX[mark]-82,attackY[mark]-117)
   }
   if (inside(beat,28,38)) { scorch(beat%4) }
   if (ward) { warded(beat%10,attackX[mark]-82,attackY[mark]-116) }
   if (inside(beat,35,41) && !ward) { smoke(beat-35,attackX[mark]-172,attackY[mark]-141) }
   if (shot >= 14) { volley(shot%4)  nova((20-shot)/2,264,0) }
}
fn cityDraw(){
   heavens(inside(mode,1,3),0,0)
   balloon(46+floatX[beat],187+floatY[beat])
   if (mode == 0) { nearView() }
   else {
      if (mode == 1) { dive(min(timer,15),134,-46) }
      if (mode == 2) {
         wyrm(shot>=18 ? 30 : (inside(beat,25,38) ? 20 + beat%10 : beat%20),
            134+floatX[beat], -46+floatY[beat])
      }
      if (mode == 3 && timer < 7) { wyrm(30,132,-47+timer*2) }
      farView()
      if (mode == 2) { airBattle() }
      if (mode == 3) {
         if (timer < 18) { smoke(timer/2,172,-21) }
         if (inside(timer,3,21)) { smoke((timer-3)/2,293,-40) }
         if (timer >= 6) { smash((timer-6)/2,286,6) }
      }
   }
   dust(beat/5,0,0)
   townStatus(mode == 5 ? 4 : min(mode,3),20,18)
   hearts(heart,20,81)
   yieldBox(yieldK,20,129)
   powBox(power,20,168)
   if (mode == 0) {
      purse(coins,627,18)
      houseKey(147,383)
      towerKey(303,383)
      startKey(470,383)
   }
   if (mode == 1) { eclipse(233,357) }
   if (mode == 2) {
      bar(wyrmHP,560,18)
      purse(coins,627,77)
      blastKey(274,384)
      shieldKey(382,384)
   }
   if (mode == 5) { down(198,156) }
}
`
