import { scenes } from './scenes.mjs'
import { controls } from './text.mjs'
import fs from 'node:fs'
const items = scenes()
for (const item of items) {
  item.turns = [0, 32, 64, 96, 128, 160, 192, 224].map((y) => controls([y, ...item.view.slice(1)]))
}
fs.writeFileSync('mesh/out/catalog.json', JSON.stringify(items))
