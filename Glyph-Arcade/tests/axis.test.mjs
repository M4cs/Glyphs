import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as hb from 'harfbuzzjs'
import { compile, verify } from '../glyph/compiler.mjs'
import { starter } from '../games/starter.mjs'
import { fontReader } from '../glyph/reader.mjs'
import { replayHTML } from '../glyph/replay.mjs'
import { tablesOf, withSource, readProject } from '../glyph/source.mjs'
test('PLAY is optional, stepwise, supports altered input and leaves the end state editable', async () => {
  const regular = compile(starter)
  assert.ok(!tablesOf(regular.bytes).has('fvar'))
  const p = { ...starter, playhead: 512 }
  const src = compile(p)
  const read = fontReader(hb, src)
  let text = p.start
  let seed = 7084
  for (let i = 0; i < 590; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    text += src.env.keys[(seed >>> 11) % src.env.keys.length]
  }
  for (const at of [0, 1, 2, 5, 12, 15, 16, 17, 28, 49, 105, 210, 255, 256, 257, 510, 511]) {
    verify(src, read(text, at), src.env.play(text.slice(0, at + 1)))
    verify(src, read(p.demo, at), src.env.play(p.demo.slice(0, at + 1)))
  }
  for (const at of [512, 600, null]) verify(src, read(text, at), src.env.play(text))
  assert.deepEqual(await readProject(await withSource(src)), p)
  const demo = replayHTML(p, src.bytes)
  assert.ok(demo.includes('contenteditable="plaintext-only"'))
  assert.equal(demo.split(p.demo).length, 2)
  assert.ok(!/<script|<video|<canvas|<img/.test(demo))
})
test('single-move, sparse and invalid variable projects', () => {
  const p = { ...starter, playhead: 1, demo: 'x' }
  const s = compile(p)
  const read = fontReader(hb, s)
  verify(s, read('xdddd', 0), s.env.initial)
  verify(s, read('xdddd'), s.env.play('xdddd'))
  assert.throws(() => replayHTML(p, s.bytes), /Record a replay/)
  assert.throws(() => compile({ ...starter, playhead: 8193 }), /8192/)
  assert.throws(() => compile({ ...starter, playhead: -1 }), /PLAY/)
  assert.throws(() => compile({ ...starter, playhead: 1.7 }), /PLAY/)
  assert.throws(() => compile({ ...starter, switches: [{ label: 'bar' }] }), /prefixes/)
  const mixed = {
    ...starter,
    playhead: 17,
    switches: [{ label: '<script>bad()</script>', prefixes: ['sprite:'] }],
  }
  const safe = replayHTML(mixed, compile(mixed).bytes)
  assert.ok(!safe.includes('<script>') && safe.includes('&lt;script&gt;'))
})

import { tinyHTML } from '../glyph/tiny.mjs'
import { proofZip } from '../glyph/package.mjs'
test('the two-file proof keeps its HTML readable and refers only to the sibling font', async () => {
  const p = { ...starter, playhead: starter.demo.length }
  const bytes = compile(p).bytes
  const html = tinyHTML(p)
  assert.ok(html.includes('url(FirstSteps.ttf)') && html.includes(p.demo))
  assert.ok(!/<script|<canvas|<video|data:|https?:/.test(html))
  const zip = proofZip(p, bytes)
  assert.equal(zip.type, 'application/zip')
  const file = Buffer.from(await zip.arrayBuffer())
  assert.ok(file.includes(bytes) && file.includes(html))
  assert.ok(file.equals(Buffer.from(await proofZip(p, bytes).arrayBuffer())))
  const unsafe = { ...p, title: 'Demo</title><script>alert(0)</script>' }
  assert.ok(!tinyHTML(unsafe).includes('<script'))
  assert.throws(() => tinyHTML(p, '../../name.ttf'), /filename/)
  assert.throws(() => tinyHTML({ ...p, demo: 'x<' }), /Record/)
  assert.throws(() => tinyHTML({ ...p, width: '500' }), /valid screen/)
  assert.throws(() => proofZip({ ...p, title: '!' }, bytes), /short title/)
})
