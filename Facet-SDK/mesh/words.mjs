import fs from 'node:fs'
import { wordProof } from './word-proof.mjs'
const asset = fs.readFileSync('mesh/out/Orbit.ttf')
fs.writeFileSync('mesh/out/Orbit.txt', 'MAX')
fs.writeFileSync('mesh/out/word-proof.html', wordProof('MAX', 'Orbit.ttf'))
fs.writeFileSync(
  'mesh/out/Orbit-noJS.html',
  wordProof('MAX', 'data:font/ttf;base64,' + asset.toString('base64')),
)
