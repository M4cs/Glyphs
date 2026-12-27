// Unpack the development sidecars without npm, Chromium or Blender.
// No source data is needed to PLAY an ordinary exported font.
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import fs from 'node:fs'
import { unpack } from '../glyph/source.mjs'
const here = fileURLToPath(new URL('.', import.meta.url))
const dest = process.argv[2] ? resolve(process.argv[2]) : join(here, 'expanded')
fs.mkdirSync(dest, { recursive: true })
const font = fs.readFileSync(join(here, 'RecursorII.ttf'))
for (const name of ['RecursorII', 'SunVault', 'Afterburn', 'Crownfall']) {
  const source = join(here, name + '.garc')
  const out = join(dest, name + '.glyph')
  if (fs.existsSync(out)) {
    console.log('Keeping existing', out)
    continue
  }
  const p = await unpack(fs.readFileSync(source), font)
  fs.writeFileSync(out, JSON.stringify(p, null, 2) + '\n', { flag: 'wx' })
  console.log('Expanded', name, 'to', out)
}
