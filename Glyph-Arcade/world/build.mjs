import { project } from './project.mjs'
import { harness, exploreVault } from './routes.mjs'
import { bench, fontReader } from '../tests/verify.mjs'
import { verify } from '../glyph/compiler.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export const vaultSolo = `
tick {
   last = scene
   beat = (beat + 1) % 60
   if (last == 0) { vaultStep() }
   if (last == 1 && key == 'f') { resetVault() beat = 0 scene = 0 }
}
draw {
   vaultDraw()
   if (scene == 1) {
      unlocked(192,160)
   }
}`
export function sunVault() {
  const p = project('Sun Vault', vaultSolo, exploreVault().text)
  p.rate = 30
  p.genre = 'First-person shooter'
  p.tips = [
    'Aim for the eye and fire three times. The rifle needs five actions between shots. T lets time pass without moving.',
    'Take either side at the first fork. Follow the path on your radar, turn back towards the centre and enter the light.',
    'R blocks incoming damage for ten steps. It also lowers the gun. F revives you after a defeat.',
  ]
  p.description =
    'Turn with A/D. Walk with W/S. Strafe with Q/E. Aim at the red eyes and pulse F three times per guardian. Block with R. Break all three locks and reach the gate.'
  return p
}
export function paths(result, values) {
  const read = fontReader(result)
  for (const [i, v] of values.entries()) {
    const r = harness(result.project)
    r.send(v)
    const actual = read(result.project.start + v)
    verify(result, actual, r.state)
    console.log('route', i, v.length, 'matched', actual.layers.length, 'layers')
  }
}
if (process.argv[2] === 'vault') {
  const p = sunVault(),
    r = bench(p, 2, 140)
  const wait = 't'.repeat(200),
    respawn = wait + 'f',
    shield = 'r'.repeat(250)
  const m = harness(p)
  assert.equal(m.send(wait).armor, 0)
  assert.equal(m.send('f').armor, 5)
  assert.equal(m.send(shield).armor, 5)
  const other = exploreVault(true).text
  paths(r, [
    other,
    other + 'f',
    wait,
    respawn,
    shield,
    respawn + other,
    'w'.repeat(26) + 'a'.repeat(32) + 'f',
    ('f'.repeat(3) + 't'.repeat(2)).repeat(83),
  ])
  fs.writeFileSync('dist/SunVault.txt', p.demo)
}
