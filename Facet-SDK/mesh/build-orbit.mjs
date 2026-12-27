import { compileOrbit } from './orbit.mjs'
import fs from 'node:fs'
const { bytes, meta, stats } = compileOrbit()
fs.mkdirSync('mesh/out', { recursive: true })
fs.writeFileSync('mesh/out/Orbit.ttf', bytes)
fs.writeFileSync('mesh/out/Orbit.json', JSON.stringify({ meta, stats }))
console.log(stats)
