// Slipstream. This is a Glyph program, compiled to GSUB before the
// rendering passes. The player does not include this source or a simulator.
export const course = [
  [0, 0],
  [-11, 3],
  [-17, -6],
  [1, -5],
  [14, 5],
  [16, -6],
  [-2, -7],
  [-16, 0],
  [-8, 8],
  [11, 1],
  [4, -8],
  [0, 0],
]
export const keys = {
  a: 'Left',
  d: 'Right',
  w: 'Up',
  s: 'Down',
  q: 'Up left',
  e: 'Up right',
  z: 'Down left',
  c: 'Down right',
  b: 'Coast',
}
export const pace = 16
export const frames = course.length * 32
export const race = {
  title: 'Slipstream',
  start: 'x',
  rate: pace,
  width: 384,
  height: 216,
  precision: 2,
  diagnostics: true,
  depthSort: 80,
  playhead: frames + 1,
  keys,
  focal: 204,
  code: `table lineX = [${course.map((t) => t[0])}]
table lineY = [${course.map((t) => t[1])}]
var px: -23..23 = 0
var py: -13..13 = 0
var bank: -20..20 = 0
var tilt: -8..8 = 0
var phase: 0..31 = 0
var gate: 0..11 = 0
var hp: 0..3 = 3
var score: 0..60 = 0
var status: 0..2 = 0
var flash: -8..17 = 0
var dx: 0..47 = 0
var dy: 0..27 = 0
tick {
 if status==0 && gate==11 && phase==31 { status = 1 }
 if status==0 {
    on 'aqz' { px -= 1  bank -= 4 }
    on 'dec' { px += 1  bank += 4 }
    on 'wsb' { bank = sign(bank)*max(0,abs(bank)-3) }
    on 'wqe' { py -= 1  tilt += 2 }
    on 'szc' { py += 1  tilt -= 2 }
    on 'adb' { tilt = sign(tilt)*max(0,abs(tilt)-2) }
    phase = (phase+1)%32
    if phase==0 { gate += 1  flash = 0 }
    if phase==23 {
       dx = abs(px-lineX[gate])
       dy = abs(py-lineY[gate])
       if dx<=5 && dy<=5 && dx+dy<=8 {
          score += 3
          flash = 8
          if dx<=1 && dy<=1 { score += 2  flash = 17 }
       } else {
          hp -= 1
          flash = -8
          if hp==0 { status = 2 }
       }
    }
 }
}
draw {}`,
}
