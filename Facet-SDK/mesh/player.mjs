import fs from 'node:fs'
import { fixedCSS, bitsCSS } from './clock.mjs'
import { flightProof } from './flyproof.mjs'
import { page, read, src, binary } from './ui.mjs'
const text = read('out/Slipstream.txt')
const js = [
  bitsCSS.toString(),
  fixedCSS.toString(),
  src('host'),
  'const flight=' + JSON.stringify(text),
  flightProof.toString(),
  src('pilot'),
].join('\n\n')
const write = (name, s) => fs.writeFileSync('mesh/out/' + name + '.html', s)
write('Slipstream', page('fly', 'Slipstream', js))
write('flight-web', page('fly', 'Slipstream', js, true))
write('Slipstream-noJS', flightProof(text, binary('out/Slipstream.ttf', 'ttf')))
write('flight-proof', flightProof(text, 'Slipstream.ttf'))
