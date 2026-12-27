// Recover the exact art libraries used by world/project.mjs. This is
// sufficient to work on the game generators without re-rendering any film.
import { fileURLToPath } from 'node:url'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { unpack } from '../glyph/source.mjs'
const here = fileURLToPath(new URL('.', import.meta.url))
const data = (file) => fs.readFileSync(join(here, file))
const out = resolve(here, '../world/out')
fs.mkdirSync(out, { recursive: true })
const p = await unpack(data('RecursorII.garc'), data('RecursorII.ttf'))
const images = Object.entries(p.images),
  banks = Object.entries(p.banks)
const parts = JSON.parse(data('parts.json'))
for (const [name, [i, b, c, sha]] of Object.entries(parts)) {
  const tag = '\n// Art layers for ' + name + '\n'
  const begin = p.code.indexOf(tag)
  if (begin < 0) throw Error('Missing scene ' + name)
  const first = begin + tag.length
  const bytes = JSON.stringify({
    images: Object.fromEntries(images.splice(0, i)),
    banks: Object.fromEntries(banks.splice(0, b)),
    code: p.code.slice(first, first + c),
  })
  if (createHash('sha256').update(bytes).digest('hex') !== sha)
    throw Error('Mismatched ' + name + ' library')
  const file = join(out, name + '.json')
  if (fs.existsSync(file)) {
    console.log('Keeping existing', file)
    continue
  }
  fs.writeFileSync(file, bytes, { flag: 'wx' })
  console.log('Restored', file)
}
if (images.length || banks.length) throw Error('The source and scene index are from different builds')
