import { course, distance, gapRange } from './drive-art.mjs'
import { seq, table } from './pack.mjs'
const curve = (p) => Math.max(-3, Math.min(3, Math.round(p.bend * 84)))
const profile = course.map(({ x }) => Math.round((x - 3) * 0.51))
const scaler = seq(gapRange, (i) => Math.round((412 * 2.93) / distance(i)))
const heights = seq(gapRange, (i) => Math.round(175 + 741 / distance(i)))
const shifts = seq(gapRange, (i) => Math.round((9.9 - distance(i)) * 1.65))
const undulation = course.map((p, i) => {
  const a = course[Math.max(i - 2, 0)],
    b = course[Math.min(i + 2, 336)]
  return Math.min(4, Math.max(-4, Math.round((b.z - 2 * p.z + a.z) * 22)))
})
export const afterburn = `
// II. AFTERBURN   /   337 stations of the river circuit.
// Corner curvature, grip, closing speed and relative lane positions.
${table('bank', course.map(curve))}${table('grade', undulation)}
${table('mapTrack', profile)}${table('separation', scaler)}
${table('projectY', heights)}${table('arc', shifts)}
var miles: 0..336 = 0
var lane: -16..16 = 0
var wheel: -3..3 = 0
var angle: 0..12 = 6
var bend: -3..3 = 0
var paceK: 0..13 = 8
var cell: 0..50 = 50
var nitro: 0..12 = 0
var fraction: 0..20 = 0
var stride: 0..2 = 0
var bump: 0..15 = 0
var redGap: -12..28 = 5
var blueGap: -12..28 = 10
var silverGap: -12..28 = 16
var behind: 0..3 = 3

fn startRace() {
   miles = 0 lane = 0 wheel = 0 angle = 6 bend = 0 paceK = 8
   cell = 50 nitro = 0 fraction = 0 stride = 0 bump = 0
   redGap = 5 blueGap = 10 silverGap = 16 behind = 3
}

fn scrape(){
   bump = 14  nitro = 0  paceK = 2
}
fn overtake(gap,channel){
   gap += 1 - stride
   if (!bump && inside(gap,0,1) && near(lane,channel,6)) { scrape() }
   if (gap >= 0) { behind += 1 }
}
fn motor() {
   // Regenerative boost, brake and cruise. Eight eighths make a station.
   if (!nitro && beat % 2 == 0) { cell += 1 }
   if (key == 'f' && cell == 50 && !bump) { nitro = 12  cell = 0 }
   if (nitro) { paceK = 13 }
   else {
      if (bump > 6) { paceK = 3 }
      else { paceK = approach(paceK,8) }
   }
   on 'w' { if (!nitro && !bump) { paceK = min(10,paceK+2) } }
   on 's' { paceK -= 3 nitro = 0 }
   fraction += paceK
   stride = fraction / 8
   fraction %= 8
   miles += stride
   bend = bank[miles]
}

fn steer(){
   wheel = approach(wheel,0)
   if (beat % 3 == 0) { lane += bend }
   on 'a' { wheel = -2  lane -= 2 }
   on 'd' { wheel = 2   lane += 2 }
   on 'q' { wheel = -3  lane -= 4 }
   on 'e' { wheel = 3   lane += 4 }
   on 'r' {
      lane = approach(lane,0)
      lane = approach(lane,0)
      if (abs(bend) > 1) { cell += 1 }
   }
   if (abs(lane) == 16) {
      lane -= sign(lane)*3
      scrape()
   }
   angle = 6 - lane/4
   angle += wheel
   angle -= bend/2
}
fn raceStep(){
   nitro -= 1  bump -= 1
   motor()
   steer()
   // The three other cars have different speeds and racing lines.
   behind = 0
   if (beat%12 == 0) { redGap -= 1 }
   if (beat == 18 || beat == 47) { blueGap -= 1 }
   if (beat == 51) { silverGap += 1 }
   overtake(redGap,-11)
   overtake(blueGap,11)
   overtake(silverGap,0)
   if (miles == 336) { nextAct() }
}
fn raceDraw(){
   nightway(miles)
   if (silverGap >= 0) {
      racer2(silverGap,215 + arc[silverGap] * bend,projectY[silverGap]-162)
   }
   if (blueGap >= 0) {
      racer1(blueGap,215 + separation[blueGap] + arc[blueGap] * bend,projectY[blueGap]-162)
   }
   if (redGap >= 0) {
      racer0(redGap,215 - separation[redGap] + arc[redGap] * bend,projectY[redGap]-162)
   }
   coupe(angle,210+lane*16,186 + grade[miles])
   if (paceK >= 7) { slip(beat%6,198+lane*16,310) }
   if (nitro) {
      jets(beat%5,223+lane*16,279)
      streaks(beat%6,0,0)
   }
   raceShade(0,0)
   place(behind,22,21)
   profile(629,61)
   pin(685+mapTrack[miles],174-miles*104/336)
   checkpoint(miles/112,587,21)
   pace(paceK,568,329)
   turbo(cell/5,22,354)
   if (bump) { crash(290,51) }
   else {
      if (abs(bank[miles+6]) >= 2) { turnCue(bank[miles+6]<0,331,28) }
   }
}
`
