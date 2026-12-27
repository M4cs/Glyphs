import test from 'node:test'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import * as hb from 'harfbuzzjs'
import { projectFor, big } from '../studio/prepare.mjs'
import { compile, verify } from '../glyph/compiler.mjs'
import { readProject, withSource, tablesOf } from '../glyph/source.mjs'
import { fontReader, checkRun } from '../glyph/reader.mjs'
import { reel } from '../world/recursor.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

test('Recursor II • real text shaping, alternate routes and font round trip', async (t) => {
  const p = await projectFor('RecursorII')
  const d = p.demo
  assert.equal(d.length, 1141)
  assert.equal(d, 'x' + reel().join(''))
  const r = compile(p),
    read = fontReader(hb, r)
  const shot = (text) => {
    const run = read(text)
    verify(r, run, r.env.play(text))
    return Object.fromEntries(r.maps.variables.map((v, i) => [v.name, run.state[i]]))
  }
  await t.test('rebuild the supplied release, without a source table', () => {
    assert.ok(tablesOf(r.bytes).has('sbix') && !tablesOf(r.bytes).has('GARC'))
    assert.equal(r.stats.variables, 60)
    const dir = fs.existsSync('examples/RecursorII.ttf') ? 'examples' : 'dist'
    assert.equal(digest(r.bytes), digest(fs.readFileSync(dir + '/RecursorII.ttf')))
    assert.equal(d, fs.readFileSync(dir + '/RecursorII.txt', 'utf8'))
  })
  await t.test('shape every prefix and compare all layers, glyphs, GPOS positions and registers', () => {
    const end = checkRun(r, read, d)
    assert.equal(end.heart, 3)
    assert.equal(end.mode, 4)
    assert.equal(end.wyrmHP, 0)
    assert.equal(end.behind, 0)
    assert.equal(end.scene, 5)
    assert.equal(end.timer, 48)
  })
  await t.test('a fixed line agrees with every independently typed prefix', () => {
    assert.equal(p.playhead, d.length)
    const tables = tablesOf(r.bytes)
    for (const name of ['fvar', 'gvar', 'STAT']) assert.ok(tables.has(name))
    const end = checkRun(r, (text) => read(d, text.length - 1), d)
    assert.equal(end.scene, 5)
    for (const at of [0, 16, 144, 330, 350, 450, 490, 720, 800, 963, 1008, 1110, 1140]) {
      const normal = read(d, at)
      const all = p.switches.map((s, i) => 'ss0' + (i + 1))
      for (const [j, tag] of all.entries()) {
        const filtered = read(d, at, [tag])
        assert.deepEqual(filtered.state, normal.state)
        assert.deepEqual(
          filtered.layers,
          normal.layers.filter(
            (x) => !p.switches[j].prefixes.some((prefix) => x.name.startsWith(prefix)),
          ),
        )
      }
      assert.equal(read(d, at, all).layers.length, 0)
    }
    assert.deepEqual(read(d + 'e').state, r.env.initial)
  })
  await t.test('the same run through the opposite gallery and a second recursive playthrough', () => {
    const west = 'x' + reel(true).join('')
    assert.notEqual(d, west)
    assert.equal(shot(west).scene, 5)
    assert.deepEqual(read(d + 'e').state, r.env.initial)
    assert.deepEqual(shot(d + 'e' + d.slice(1)), shot(d))
    assert.equal(shot(d + 'q').timer, 0)
    assert.equal(shot(d + 'aaa').timer, 45)
  })
  await t.test('exactly one edit in each game changes the outcome', () => {
    const edit = (pos, n) => {
      const s = d.slice(0, pos - 1) + 't' + d.slice(pos, n)
      assert.equal(s.length, n)
      assert.equal([...s].filter((v, i) => v !== d[i]).length, 1)
      return shot(s)
    }
    const vault = edit(145, 365)
    assert.equal(vault.scene, 0)
    assert.equal(vault.locks, 2)
    assert.equal(shot(d.slice(0, 365)).scene, 2)
    const road = edit(365, 668)
    assert.equal(road.behind, 3)
    assert.equal(road.scene, 2)
    assert.equal(shot(d.slice(0, 668)).behind, 0)
    const city = edit(1008, d.length)
    assert.equal(city.mode, 5)
    assert.equal(city.heart, 0)
    assert.ok(city.wyrmHP > 0)
    const retry = shot(d.slice(0, 1007) + 't' + d.slice(1008) + 'f')
    assert.equal(retry.mode, 0)
    assert.equal(retry.heart, 4)
  })
  await t.test('unknown play, long clocks, defeat, revival and a rematch', () => {
    assert.equal(shot('x' + 't'.repeat(200)).armor, 0)
    assert.equal(shot('x' + 't'.repeat(200) + 'f').armor, 5)
    assert.equal(shot(d.slice(0, 665) + 'f').miles, 0)
    let seed = 9927
    for (const { at } of p.chapters) {
      let text = d.slice(0, at + 1)
      for (let i = 0; i < 290; i++) {
        seed = (Math.imul(1103515245, seed) + 12345) >>> 0
        text += r.env.keys[seed % r.env.keys.length]
        if (i % 19 === 0) shot(text)
      }
    }
    shot(d + 't'.repeat(8192 - d.length))
  })
  await t.test('rebuild from an embedded project with shared bitmap data', async () => {
    const bytes = await withSource(r)
    assert.ok(bytes.length - r.bytes.length < 200000)
    assert.equal(digest(compile(await readProject(bytes)).bytes), digest(r.bytes))
  })
})
test('three standalone games reach the expected state on their own', async () => {
  for (const name of big.slice(1)) {
    const p = await projectFor(name),
      r = compile(p)
    const end = checkRun(r, fontReader(hb, r), p.demo)
    if (name === 'SunVault') assert.equal(end.locks, 3)
    if (name === 'Afterburn') assert.equal(end.behind, 0)
    if (name === 'Crownfall') assert.equal(end.mode, 4)
  }
})
