import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Program } from './glyph/logic.mjs'
import { race, course, frames } from './mesh/course.mjs'
import { circuit } from './mesh/course-model.mjs'
import { scenes } from './mesh/scenes.mjs'
import { controls, encode } from './mesh/text.mjs'
import { obj, decode, toObj } from './mesh/import.mjs'
import { buildCustom } from './mesh/author.mjs'
import { compilerSource } from './mesh/link.mjs'
import { path } from './mesh/route.mjs'
const file = (s) => fs.readFileSync('mesh/out/' + s)
const hash = (data) => createHash('sha256').update(data).digest('hex')
for (const name of ['Facet', 'Slipstream', 'Orbit']) {
  const font = file(name + '.ttf'),
    sample = file(name + '.txt').toString('ascii')
  const tables = new Set()
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const start = 12 + 16 * i
    tables.add(font.subarray(start, start + 4).toString('ascii'))
  }
  for (const required of ['glyf', 'GPOS', 'GSUB', 'COLR', 'CPAL', 'cmap', 'fvar'])
    assert(tables.has(required), required)
  for (const bitmap of ['sbix', 'CBDT', 'CBLC', 'SVG ']) assert(!tables.has(bitmap))
  assert.equal(font.indexOf(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), -1)
  const shipped = fs.readFileSync('demo/' + name + '-proof/' + name + '.ttf')
  assert.equal(hash(font), hash(shipped), 'Recompiled TTF differs from release')
  for (const ending of ['.html', '-noJS.html']) {
    const html = file(name + ending).toString('utf8')
    const match = html.match(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/)
    assert(match)
    assert.equal(hash(Buffer.from(match[1], 'base64')), hash(font))
    if (ending === '-noJS.html') {
      assert(!/<(?:script|img|canvas|video|object|iframe)\b/i.test(html))
      assert(html.includes(sample))
    }
  }
  console.log(name, font.length, 'bytes', hash(font))
}
const film = file('SlipstreamCut.ttf')
assert.equal(hash(film), hash(fs.readFileSync('demo/SlipstreamCut-proof/SlipstreamCut.ttf')))
const movie = file('cut-proof.html').toString('utf8')
assert(movie.includes(file('Slipstream.txt').toString('ascii')))
assert.equal(movie.match(/<pre /gi).length, 1)
assert(!/<(?:script|img|canvas|video|object|iframe)\b/i.test(movie))
assert.equal(film.indexOf(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), -1)
console.log('SlipstreamCut', film.length, 'bytes', hash(film))
for (const model of scenes()) {
  const p = decode(model.pose + model.mesh)
  assert.deepEqual(p.view, model.view)
  assert.equal(encode(p.faces), model.mesh)
  assert.equal(p.faces.length, model.faces)
}
for (const a of [-128, -9, -1, 0, 55, 110, 127]) {
  const v = [a, 0, 1, 209]
  assert.deepEqual(decode(controls(v) + scenes()[3].mesh).view, v)
}
assert.throws(() => decode('xT99'))
assert.throws(() => obj('v 1 2 3\nf 1 1 2'))
const input = fs.readFileSync('samples/Nova.obj', 'utf8')
const probe = obj(input)
assert.equal(probe.faces, 8)
assert.equal(obj(toObj(decode('x' + probe.mesh).faces)).faces, 8)
const program = new Program(race)
const run = path(course, frames)
assert.equal(run + circuit(), file('Slipstream.txt').toString('ascii'))
const reg = (str, name) => program.play(str)[program.ids.get(name)]
assert.equal(reg(run, 'score'), 60)
assert.equal(reg(run, 'status'), 1)
assert.equal(reg(run, 'hp'), 3)
assert.equal(reg('x' + 'b'.repeat(151), 'status'), 2)
assert.equal(reg('x' + 'b'.repeat(150), 'status'), 0)
const route = Array.from({ length: 12 }, (_, i) => [i % 2 ? 17 : -17, i % 3 ? 8 : -8])
const before = JSON.stringify(course)
const custom = buildCustom({ mode: 'fly', route, name: 'Slalom' })
assert.equal(JSON.stringify(course), before)
assert.equal(custom.solution.length, 385)
assert.notEqual(hash(custom.bytes), hash(file('Slipstream.ttf')))
assert.throws(() => buildCustom({ mode: 'fly', route: [], name: 'Invalid' }))
assert.throws(() => buildCustom({ mode: 'lab', name: 'Invalid', focal: 900, theme: 0, light: 0 }))
assert(compilerSource().includes('self.onmessage='))
console.log('PASS  TrueType tables, portable pages, model codec, OBJ, gameplay and custom compilation.')
