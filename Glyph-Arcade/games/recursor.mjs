import { artKit } from './artkit.mjs'
import { horizon } from './horizon.mjs'
import { freeway } from './freeway.mjs'
import { zenith } from './zenith.mjs'
import { inside } from './inside.mjs'

const platforms = [
  [-12, 21, 0],
  [28, 42, 10],
  [43, 51, 17],
  [59, 74, 8],
  [75, 84, 16],
  [92, 108, 29],
  [109, 116, 19],
  [117, 144, 12],
]
const crystals = [
  [11, 0],
  [24, 44],
  [38, 10],
  [55, 58],
  [69, 8],
  [87, 59],
  [102, 29],
  [119, 12],
]
const steps = Array.from(
  { length: 131 },
  (_, i) => platforms.find(([lo, hi]) => lo <= i && i <= hi)?.[2] ?? -48,
)
const crossing = `// I    The sky bridges
// The horizon scrolls seven pixels per step. A gap drops to -48.
table ground = [${steps}]
var pos: 0..130 = 0
var alt: -48..132 = 0
var dy: -16..16 = 0
var boost: 0..2 = 2
var look: 0..1 = 1
var run: 0..1 = 0
var pose: 0..11 = 0
var shadow: 0..1 = 1
var checkpoint: 0..115 = 0
var gems: 0..8 = 0
${crystals.map((_, i) => 'var gem' + i + ': 0..1 = 1').join('\n')}

fn take(flag, where, level) {
   if (flag && near(pos,where,1) && near(alt,level,19)) {
      flag = 0
      gems += 1
   }
}

fn jump(){
   if (boost) { dy = 14 boost -= 1 }
}
fn trail() {
   on 'a' { look = 0 }
   on 'd' { look = 1 }
   on 'wf' { jump() }
   run = pressed("ad") || dy != 0
   if (run) { pos += look * 2 - 1 }
   alt += dy
   dy -= 2
   shadow = 0
   if (alt <= ground[pos] && ground[pos] >= 0 && alt + 16 >= ground[pos] && dy < 0){
      alt = ground[pos]
      dy = 0
      boost = 2
      shadow = 1
      if (inside(pos,31,42)) { checkpoint = 31 }
      if (inside(pos,62,74)) { checkpoint = 62 }
      if (inside(pos,96,108)) { checkpoint = 96 }
   }
   if (alt < -40) {
      pos = checkpoint
      alt = ground[pos]
      dy = 0 boost = 2 look = 1
   }
   pose = 0
   if (run) { pose = 1 + beat % 4 }
   if (!shadow) { pose = 5 }
   if (!look) { pose += 6 }
${crystals.map(([x, y], i) => '   take(gem' + i + ', ' + x + ', ' + y + ')').join('\n')}
   if (pos == 130) { scene = 1 timer = 0 }
}
fn jewel(flag, at, lift){
   if (flag) {
      anim([shard0,shard1,shard2,shard1],beat%4,
           75 + at*7 - clamp((pos-6)*7,0,812), 137-lift+bob[beat])
   }
}
fn meadow(){
   sprite(dawn,0,0)
   sprite(clouds, -pos/2, 25)
   sprite(summits,-pos,60)
   anim([birdsA,birdsB,birdsC,birdsB],beat%4,282-pos/2,31+bob[beat])
   sprite(keep,-pos*2,66)
   anim([falls0,falls1,falls2],beat%3,-pos*2,124)
   sprite(grove,-pos*4,46)
   sprite(islands,-clamp((pos-6)*7,0,812),95)
   anim([gate0,gate1,gate2,gate3],beat%4,928-clamp((pos-6)*7,0,812),42)
${crystals.map(([x, y], i) => '   jewel(gem' + i + ', ' + x + ', ' + y + ')').join('\n')}
   if (shadow) { sprite(shade, 70+7*pos-clamp((pos-6)*7,0,812), 162-alt) }
   anim([idle,run0,run1,run2,run3,leap,back,back0,back1,back2,back3,vault],
        pose, 60+7*pos-clamp((pos-6)*7,0,812),124-alt)
   sprite(leaves,-pos*8,148)
   anim([dustA,dustB,dustC,dustD],beat%4,0,0)
   if (!pos) {
      sprite(title, 24, 39)
      anim([spark0,spark1,spark2,spark3], beat%4, 304, 38)
   }
   if (pos) {
      sprite(tally, 12, 12)
      number(gems,1,35,20,"#ffe692")
      text("/8",42,20,"#d4cfce")
   }
}
`

export function makeRecursor() {
  const p = {
    title: 'Recursor',
    genre: 'Playable trailer',
    accent: '#ff714c',
    width: 384,
    height: 216,
    description:
      'A courier crosses three worlds to bring the sun home. Watch the run, take the controls at any point or change a single letter to play a different story.',
    keys: { a: 'Left', d: 'Right', w: 'Jump / up', s: 'Down', f: 'Fire', e: 'Enter', t: 'Wait' },
    start: 'x',
    rate: 12,
    clock: 't',
    tips: [
      'Hold D to run. Jump with W just before each gap. Jump again in the air for extra height. Missing a ledge returns you to your last checkpoint.',
      'On the highway move left or right to pass traffic. Collect the golden rings. Keep your shields for the fight.',
      'W and S steer in flight. Hold F to fire. Line up with the heart of the wyrm and dodge its fire.',
      'In the final room, step into the screen and press E to enter the next loop. Every action is one more letter. Backspace undoes it.',
    ],
    palette: {},
    sprites: {},
    maps: {},
  }
  const make = artKit(p)
  horizon(make, platforms)
  const road = freeway(make),
    flight = zenith(make),
    room = inside(make)
  p.code = `// RECURSOR   /   Every letter advances one frame.
var scene: 0..6 = 0
var old: 0..6 = 0
var beat: 0..11 = 0
var timer: 0..155 = 0
var lap: 0..99 = 0
table bob = [0,1,2,2,2,1,0,-1,-2,-2,-2,-1]
${crossing}
${road.source}
${flight.source}
${room.source}
tick {
   old = scene
   beat = (beat+1)%12
   timer += 1
   if (old == 0) { trail() }
   if (old == 2) { drive() }
   if (old == 4) { fly() }
   if (old == 6) { home() }
   if (old % 2 && timer == 14) { scene += 1 timer = 0 }
}
draw {
   if (scene == 0) { meadow() }
   if (scene == 2) { highway() }
   if (scene == 4) { showdown() }
   if (scene == 6) { room() }
   if (scene % 2) { warp() }
}
`
  let path = 't'.repeat(25)
  for (let i = 0; i < 130; i++) path += [19, 49, 82].includes(i) ? 'w' : 'd'
  p.demo =
    p.start +
    path +
    't'.repeat(14) +
    road.path +
    't'.repeat(14) +
    flight.path +
    't'.repeat(14) +
    room.path
  return p
}
export const recursor = makeRecursor()
