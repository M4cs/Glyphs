import fs from 'node:fs'
import { fixedCSS, bitsCSS } from './clock.mjs'
import { scenes } from './scenes.mjs'
import { proof, line } from './proof.mjs'
import { page, src } from './ui.mjs'
function outputProof(item, url) {
  return proof([item], url).replace(
    /<p>Turn on .*?<\/p>/,
    '<p>Use Letters to inspect or change the coordinates. Switch it off to see your edits. Reload to restore the original.</p>',
  )
}
const js = [
  bitsCSS.toString(),
  fixedCSS.toString(),
  src('text'),
  src('import'),
  src('host'),
  'const line=' + line.toString() + '\n' + proof.toString(),
  outputProof.toString(),
  'const models=' + JSON.stringify(scenes()),
  src('client'),
].join('\n\n')
fs.writeFileSync('mesh/out/Facet.html', page('lab', 'Facet', js))
fs.writeFileSync('mesh/out/lab-web.html', page('lab', 'Facet', js, true))
