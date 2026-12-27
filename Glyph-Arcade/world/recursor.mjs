import { switches } from './switches.mjs'
import { project } from './project.mjs'
import { exploreVault, harness } from './routes.mjs'
import { lap } from './rally.mjs'
import { siege } from './siege.mjs'
import { afterburn } from './drive.mjs'
import { crown } from './isle.mjs'
import { bench, fontReader } from '../tests/verify.mjs'
import { compile, verify } from '../glyph/compiler.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
export const reel = (west = false) => {
  const acts = [exploreVault(west).text, 't'.repeat(26), lap().text, 't'.repeat(36), siege().text]
  const len = acts.join('').length
  const final = 't'.repeat(9) + 'e' + 't'.repeat(1140 - len - 10)
  return [...acts, final]
}
export const story = `
// A cartridge has one start letter, one input alphabet and a collection
// of independent actions. Only the active chapter advances.
tick {
   last = scene
   beat = (beat+1) % 60
   if (last == 0) { vaultStep() }
   if (last == 1) {
      timer += 1
      if (timer >= 26) { nextAct() }
   }
   if (last == 2) { raceStep() }
   if (last == 3) {
      timer += 1
      if (key == 'f' && timer <= 22) { startRace()  beat = 0  scene = 2  timer = 0 }
      if (timer >= 36) { nextAct() }
   }
   if (last == 4 && mode < 4) { cityStep() }
   if (last == 4 && mode == 5 && key == 'f') {
      startCity() beat = 0 timer = 0
   }
   if (last == 4 && mode == 4 && key == 'e') { nextAct() }
   if (last == 5) {
      if (key == 'q') { timer = 0 }
      if (key == 'a') { timer -= 1 }
      if (!pressed("qa")) { timer = min(48,timer+1) }
      on 'e' {
         resetVault() startRace() startCity()
         beat = 0 timer = 0 last = 0 scene = 0
      }
   }
}
draw {
   if (scene == 0 || (scene == 1 && timer < 13)) { vaultDraw() }
   if (scene == 2 || (scene == 1 && timer >= 13) || (scene == 3 && timer < 24)) { raceDraw() }
   if (scene == 3 && timer < 22) { finishRank(behind,192,146) }
   if (scene == 4 || (scene == 3 && timer >= 24)) {
      cityDraw()
      if (mode == 4) { won(198,156) }
   }
   if (scene == 1) { transit(timer) }
   if (scene == 3 && timer >= 11) { transit(timer-11) }
   if (scene == 5) { recurse() }
}
`
const proxy = `fn finishRank(n,x,y) { result(n,x,y) }
fn transit(n) {}
fn recurse(){won(198,156)}`
export function recursorII(full = true, west = false) {
  const acts = reel(west)
  const r = project(
    'Recursor II',
    afterburn + crown + story + (full ? '' : proxy),
    acts.join(''),
    full ? ['vault', 'drive', 'isle', 'ending'] : ['vault', 'drive', 'isle'],
  )
  r.rate = 30
  r.genre = 'Interactive trailer'
  if (full) {
    r.playhead = r.demo.length
    r.switches = switches
  }
  r.keys = {
    w: 'Forward',
    a: 'Left',
    s: 'Back',
    d: 'Right',
    q: 'Alt left',
    e: 'Interact',
    f: 'Action',
    r: 'Shield',
    t: 'Wait',
  }
  r.chapters = ['Sun Vault', 'The gate', 'Afterburn', 'Finish line', 'Crownfall', 'Recursion'].map(
    (name, i) => ({ name, at: acts.slice(0, i).join('').length + (i === 5 ? 10 : 0) }),
  )
  r.description =
    'One line of text takes you through a temple firefight, a midnight street race and a siege in the sky. Take over at any point. Backspace rewinds.'
  r.tips = [
    'Sun Vault — W/S walk, A/D turn, Q/E strafe. Hit each guardian three times with F, block with R, reach the gate.',
    'Afterburn — A/D steer, Q/E drift, W accelerates, S brakes, R recentres and F uses nitro. Keep moving with T.',
    'Crownfall — Move with WASD. E builds a house, then a mill. F builds a tower, then a keep. Q salvages. Press R when ready. During the siege, F fires and R protects the marked plot.',
    'T advances a step anywhere. At the end, E looks deeper. Use A and D to change the zoom, Q to return to the town view or E again to start the next loop.',
  ]
  return r
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  fs.mkdirSync('dist', { recursive: true })
  const p = recursorII(process.argv[2] !== 'probe')
  console.log(p.chapters, p.demo.length)
  const b = process.argv[3] === 'brief' ? compile(p) : bench(p, 1, 350)
  if (process.argv[3] === 'brief') console.log(b.stats)
  const read = fontReader(b)
  for (const h of [
    p.demo,
    p.demo + 'e',
    p.demo + 'e' + p.demo.slice(1, 200),
    p.demo + 'e' + p.demo.slice(1),
    p.demo.slice(0, 665) + 'f',
    'x' + reel(true).join(''),
  ]) {
    const s = b.env.play(h)
    const tick = performance.now()
    const act = read(h)
    verify(b, act, s)
    console.log(
      h.length,
      Math.round(performance.now() - tick),
      'ms',
      'chapter',
      s[0],
      'layers',
      act.layers.length,
    )
  }
  assert.deepEqual(read(p.demo + 'e').state, b.env.initial)
  fs.writeFileSync('dist/RecursorII.txt', p.demo)
}
