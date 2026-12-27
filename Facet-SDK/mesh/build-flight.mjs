import { compileFlight } from './flight.mjs'
import { race } from './course.mjs'
import fs from 'node:fs'
fs.mkdirSync('mesh/out', { recursive: true })
const { bytes, meta, stats } = compileFlight()
fs.writeFileSync('mesh/out/Slipstream.ttf', bytes)
fs.writeFileSync('mesh/out/Slipstream.json', JSON.stringify({ meta, stats, race }))
console.log(stats)
