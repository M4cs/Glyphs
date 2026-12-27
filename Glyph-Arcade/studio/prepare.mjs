// Compile the shipped catalog. Smart source sidecars for the three solo
// games reference the same strike as Recursor II, even in the offline edition.
import fs from 'node:fs'
import { deflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { compile, verify } from '../glyph/compiler.mjs'
import { pack, unpack, withSource, readProject } from '../glyph/source.mjs'
import { filename } from '../glyph/plain.mjs'
import { templates, summary, classics } from './catalog.mjs'
import { fontReader } from '../glyph/reader.mjs'
import * as hb from 'harfbuzzjs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { sections } from './section.mjs'
const read = (f) => fs.readFileSync(f)
const save = (f, b) => fs.writeFileSync(f, b)
const home = 'cache'
const exists = (f) => fs.existsSync(f)
const hero = 'RecursorII'
export const big = [hero, 'SunVault', 'Afterburn', 'Crownfall']
export function projectFor(name) {
  if (!process.argv.includes('--local-art') && exists('examples/' + name + '.garc'))
    return unpack(read('examples/' + name + '.garc'), read('examples/' + hero + '.ttf'))
  return JSON.parse(read('dist/' + name + '.glyph'))
}
function record(id, kind, data) {
  const file = id + '.' + kind
  save(home + '/' + file, data)
  return { file, size: data.byteLength, hash: createHash('sha256').update(data).digest('hex') }
}
export async function prepare() {
  fs.mkdirSync(home, { recursive: true })
  const catalog = []
  let carrier
  for (const name of [...big, ...templates.map(filename)]) {
    const p = templates.find((p) => filename(p) === name) ?? (await projectFor(name))
    const began = performance.now()
    const item = summary(p)
    const main = name === hero
    item.solo = !main && big.includes(name)
    const r = compile(p)
    if (main) carrier = r
    if (big.includes(name)) {
      const ref = 'dist/' + name + '.ttf'
      if (exists(ref))
        assert(Buffer.from(r.bytes).equals(read(ref)), name + ' has changed since recording')
    }
    const hbFont = fontReader(hb, r)
    for (const text of [item.start, item.demo, item.cover]) verify(r, hbFont(text), r.env.play(text))
    const linked = big.includes(name) ? carrier : null
    const src = await pack(p, linked)
    const recovered = await unpack(src, linked?.bytes)
    assert.deepStrictEqual(recovered, p)
    if (main) {
      const withSrc = await withSource(r)
      const again = await readProject(withSrc)
      assert.deepStrictEqual(again, p)
      const rebuilt = compile(again)
      assert(Buffer.from(rebuilt.bytes).equals(Buffer.from(r.bytes)))
      console.log('Extracted and rebuilt identical font from', withSrc.length, 'byte source build')
    }
    item.source = record(item.id, 'garc', src)
    item.stats = r.stats
    item.identity = createHash('sha256').update(r.bytes).digest('hex')
    if (main)
      item.reader = {
        head: r.maps.head,
        end: r.maps.end,
        variables: r.maps.variables.length,
        integer: r.maps.integer,
        scale: r.maps.scale,
        sections: sections(r.maps.images),
      }
    if (item.bitmap) item.clock = 't'
    if (!item.solo) {
      item.font = record(item.id, 'z', deflateSync(r.bytes, { level: 7 }))
    } else item.carrier = 'recursorii'
    save(home + '/' + name + '.ttf', r.bytes)
    console.log(
      name,
      item.id,
      Math.round(performance.now() - began) + 'ms',
      'source',
      src.length,
      'font',
      r.bytes.length,
      'download',
      item.font?.size ?? 'with full game',
    )
    catalog.push(item)
  }
  for (const c of classics) {
    const bytes = read('classic/' + c.title + '.ttf')
    const font = record(c.id, 'z', deflateSync(bytes, { level: 8 }))
    catalog.push({ ...c, stats: { bytes: bytes.length }, font })
  }
  save(home + '/catalog.json', JSON.stringify(catalog, null, 2))
  return catalog
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await prepare()
