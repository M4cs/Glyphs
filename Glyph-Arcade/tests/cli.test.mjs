import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url))
test('command-line authoring, unpack, split, rebuild, inspect and verify', () => {
  const cwd = fs.mkdtempSync(path.join(process.cwd(), '.cli-test-'))
  const run = (...args) =>
    execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' })
  const read = (name) => fs.readFileSync(path.join(cwd, name))
  const json = (...args) => JSON.parse(run(...args, '--json'))
  try {
    run('new', 'level.glyph')
    assert.throws(() => run('new', 'level.glyph'))
    const level = JSON.parse(read('level.glyph'))
    const stats = json('stats', 'level.glyph')
    const out = json('build', 'level.glyph', '-o', 'Level.ttf', '--html', 'Level.html')
    assert.equal(out.bytes, stats.bytes)
    assert.equal(read('Level.ttf').length, out.bytes)
    assert.equal(read('Level.html').includes('<script'), false)
    const directory = JSON.parse(run('inspect', 'Level.ttf'))
    assert.ok(directory.GSUB && directory.GPOS && directory.COLR && !directory.GARC)
    run('build', 'level.glyph', '-o', 'Edit.ttf', '--source')
    assert.ok(JSON.parse(run('inspect', 'Edit.ttf')).GARC)
    run('extract', 'Edit.ttf', '-o', 'new.glyph')
    assert.deepEqual(JSON.parse(read('new.glyph')), level)
    run('split', 'new.glyph', '-o', 'split')
    run('join', 'split', '-o', 'joined.glyph')
    assert.equal(JSON.parse(read('joined.glyph')).code, level.code)
    for (const input of ['split', 'joined.glyph']) {
      run('build', input, '-o', 'Rebuilt.ttf')
      assert.ok(read('Level.ttf').equals(read('Rebuilt.ttf')))
    }
    run('build', 'level.glyph', '-o', 'Film.ttf', '--player', 'Film.html', '--proof', 'Film.zip')
    const zip = read('Film.zip')
    assert.equal(zip.readUInt32LE(0), 0x04034b50)
    assert.ok(zip.includes('FirstSteps-tiny.html') && zip.includes('url(FirstSteps.ttf)'))
    assert.ok(zip.includes(read('Film.ttf')))
    assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50)
    assert.throws(() => run('build', 'level.glyph', '-o', 'Film.ttf', '--proof', 'Film.ttf'), /different/)
    const film = read('Film.html').toString('utf8')
    assert.ok(film.includes('font-variation-settings') && film.includes(level.demo))
    assert.ok(!film.includes('<script'))
    assert.ok(JSON.parse(run('inspect', 'Film.ttf')).fvar)
    run('test', 'level.glyph', '--timeline')
    fs.writeFileSync(path.join(cwd, 'tape.txt'), level.demo + '\r\n')
    const trace = json('trace', 'split', '@tape.txt')
    assert.equal(trace.records.length, level.demo.length - 1)
    const proof = json('test', 'new.glyph', '@tape.txt')
    assert.equal(proof.prefixes, level.demo.length)
    assert.deepEqual(proof.end, trace.last)
    assert.throws(() => run('build', 'level.glyph', '-o', 'level.glyph'), /different paths/)
    assert.throws(
      () => run('build', 'level.glyph', '-o', 'Level.ttf', '--html', 'Level.ttf'),
      /different/,
    )
    assert.throws(() => run('extract', 'Level.ttf', '-o', 'new.glyph'), /No editable source/)
  } finally {
    fs.rmSync(cwd, { force: true, recursive: true })
  }
})
