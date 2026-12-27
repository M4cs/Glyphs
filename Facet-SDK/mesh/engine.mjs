import { core, project } from './project.mjs'
import { raster } from './raster.mjs'
export { controls, turn } from './text.mjs'
export const palettes = [
  '27304e 364366 49577b 62759a 8496b2 9bafce b2c5dc d9e2e9 fef8eb',
  '161429 191d37 202849 28365c 384b6f 516382 697b99 899cb0',
  '511936 7c222a a82425 d02e20 ef3916 f9510a ff6912 ffa12a',
  '0b173f 102b5d 114979 04658b 008ca7 00baca 27e1d5 7cfbea dcfffa',
  '122747 203857 244467 3d6086 577ba1 7e9fbd 9bbacf c0dbe4',
  '0b0e1e 0f1423 191d37 212744 28365c 384b6f 516382',
  '421638 721d42 b0224d d6264b ef3951 ff5763 ff7b78 ffb69a',
  '221646 361d6d 552490 6e35c4 8956ed a282fe b8aaff e4dbff',
  '1f352a 265e3b 428856 53a951 8fd55d c4ee73 e5ff94',
  '793724 af5727 d8792a fa9b33 ffc758 ffe481 fff1b8',
  '523440 81514b b07c5d c99576 e6ad85 f1cd9e fae7c1 fff8df',
  '9efcff',
  'fff1b8',
  '111538 172354 212b6c 32439a 4066b6 5e84df acd6ff',
].map((row) => row.split(' ').map((s) => '#' + s))
export const camera = {
  title: 'Facet',
  start: 'x',
  rate: 24,
  width: 384,
  height: 216,
  precision: 2,
  diagnostics: true,
  depthSort: 96,
  playhead: 513,
  keys: {
    a: 'Left',
    d: 'Right',
    w: 'Up',
    s: 'Down',
    q: 'Roll left',
    e: 'Roll right',
    r: 'Near',
    f: 'Far',
    t: 'Turn',
    b: 'Turn',
    n: 'Nose up',
    m: 'Nose down',
    j: 'Yaw left',
    l: 'Yaw right',
    i: 'Pitch up',
    k: 'Pitch down',
    u: 'Bank left',
    o: 'Bank right',
    g: 'Closer',
    h: 'Further',
  },
  focal: 204,
  code: `var yaw: 0..255 = 0
var pitch: 0..255 = 0
var roll: 0..255 = 0
var depth: 180..380 = 240
tick {
 if pressed('d') { yaw = (yaw+8)%256 }
 if pressed('a') { yaw = (yaw-8)%256 }
 if pressed('w') { pitch = (pitch-8)%256 }
 if pressed('s') { pitch = (pitch+8)%256 }
 if pressed('q') { roll = (roll-8)%256 }
 if pressed('e') { roll = (roll+8)%256 }
 if pressed('r') { depth -= 10 }
 if pressed('f') { depth += 10 }
 if pressed('j') { yaw = (yaw-1)%256 }
 if pressed('l') { yaw = (yaw+1)%256 }
 if pressed('i') { pitch = (pitch-1)%256 }
 if pressed('k') { pitch = (pitch+1)%256 }
 if pressed('u') { roll = (roll-1)%256 }
 if pressed('o') { roll = (roll+1)%256 }
 if pressed('g') { depth -= 1 }
 if pressed('h') { depth += 1 }
 if pressed('b') { yaw = (yaw+1)%256 }
 if pressed('n') { pitch = (pitch-2)%256 }
 if pressed('m') { pitch = (pitch+2)%256 }
 if pressed('t') {
    yaw = (yaw+2)%256
    pitch = (pitch+1)%256
    roll = (roll+1)%256
 }
}
draw {}`,
}
export function compileMesh(p = camera, ramps = palettes, stage = 'full') {
  const c = core(p)
  return raster(c, project(c), ramps, stage)
}
