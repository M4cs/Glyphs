import fs from 'node:fs'
import { vault } from './vault.mjs'
export const keys = {
  w: 'Forward',
  a: 'Turn left',
  s: 'Back',
  d: 'Turn right',
  q: 'Step left',
  e: 'Step right',
  f: 'Fire',
  r: 'Shield',
  t: 'Wait',
}
export const common = `// RECURSOR II    |    Every action is one letter.
var scene: 0..5 = 0
var last: 0..5 = 0
var beat: 0..59 = 0
var timer: 0..59 = 0
fn nextAct(){ scene += 1  timer = 0  beat = 0 }
`
export const first = `
tick {
   last = scene
   beat = (beat + 1) % 60
   if (last == 0) { vaultStep() }
}
draw { if (scene == 0) { vaultDraw() } }
`
export function project(name = 'Sun Vault', body = first, demos = '', parts = ['vault'], load = true) {
  const images = {},
    banks = {}
  let code = common + (parts.includes('vault') || !parts.length ? vault : '')
  if (load)
    for (const n of parts) {
      const assets = JSON.parse(fs.readFileSync('world/out/' + n + '.json', 'utf8'))
      for (const k of Object.keys(assets.images))
        if (Object.hasOwn(images, k)) throw Error('Duplicate image ' + k)
      for (const k of Object.keys(assets.banks))
        if (Object.hasOwn(banks, k)) throw Error('Duplicate animation bank ' + k)
      Object.assign(images, assets.images)
      Object.assign(banks, assets.banks)
      code += '\n// Art layers for ' + n + '\n' + assets.code
    }
  return {
    title: name,
    width: 768,
    height: 432,
    keys,
    start: 'x',
    images,
    banks,
    code: code + '\n' + body,
    demo: 'x' + demos,
  }
}
