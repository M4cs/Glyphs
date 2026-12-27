// Standalone build. No models, camera paths or rendered frames are inputs.
import fs from 'node:fs'
import { compileMesh, camera, palettes } from './engine.mjs'
const r = compileMesh()
const config = {
  width: camera.width,
  height: camera.height,
  meta: r.meta,
  camera,
  palettes,
  stats: r.stats,
}
fs.mkdirSync('mesh/out', { recursive: true })
fs.writeFileSync('mesh/out/Facet.ttf', r.bytes)
fs.writeFileSync('mesh/out/Facet.json', JSON.stringify(config))
console.log(r.stats)
