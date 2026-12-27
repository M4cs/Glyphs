import test from 'node:test'
import assert from 'node:assert/strict'
import * as hb from 'harfbuzzjs'
import { compile, verify } from '../glyph/compiler.mjs'
import { checksum } from '../glyph/binary.mjs'
import { readProject, unpack, pack, withSource, tablesOf } from '../glyph/source.mjs'
import { fontReader, debugRun, checkRun } from '../glyph/reader.mjs'
import { plainHTML } from '../glyph/plain.mjs'
import { starter } from '../games/starter.mjs'
import { brook } from '../games/brook.mjs'
import { relay } from '../games/relay.mjs'
import { recursor } from '../games/recursor.mjs'
import { dungeon, dungeonProject } from '../games/dungeon.mjs'
const tiny = (code, extra = {}) => ({ ...starter, demo: 'x', code, ...extra })
function check(p, text = p.demo) {
  const r = compile(p)
  const read = fontReader(hb, r)
  assert.equal(checksum(r.bytes), 0xb1b0afba)
  const end = checkRun(r, read, text)
  return { r, end, read }
}
test('a line with no registers still shapes into a screen', () => {
  const { end, read } = check(tiny('tick {} draw {rect(3,1,4,2,"#efefef")}'), 'xdwda')
  assert.deepEqual(end, {})
  assert.equal(read('xdwda').layers.length, 1)
})
test('integer clamping, wrapping, bitwise ops, tables, macros and positions', () => {
  const p = tiny(`table os = [0,3,5,2]
 var x: -2..3 = 0
 var peak: 0..8 = 0
 var lamp: 0..1 = 0
 var phase: 0..3 = 0
 fn adjust(state,n) { state += n }
 tick {
   if(pressed('ad')){
      on 'a' { adjust(x,-1) } else { adjust(x,1) }
      lamp ^= 1
   }
   phase = (phase-1) % 4
   peak = max(peak, os[phase] + abs(x))
 }
 draw {
   repeat 3 as i { sprite(star,x+i*5,os[phase]) }
   if(!lamp){ rect(5,5,1,1,"#efefef") }
 }`)
  const { r, end, read } = check(p, 'xaaaaadddddddw')
  assert.equal(end.x, 3)
  assert.equal(end.lamp, 0)
  assert.equal(end.phase, 3)
  assert.equal(read('xa').layers[0].x, -1)
  assert.equal(read('xa').layers[0].y, 2)
  assert.equal(read('xa').layers.length, 3)
  assert.equal(read('xad').layers.length, 4)
  assert.ok(
    debugRun(r, read, 'xad').trace.some((w) => w.name === 'lamp' && w.before === 1 && w.after === 0),
  )
})
test('a 2048-way copy and two-operand animation agree with the font', () => {
  const p = tiny(`var a: 0..2047 = 0
 var b: 0..2047 = 0
 var c: -2..2 = 0
 tick {
   a = (a+61) % 2048
   b = a
   c = wrap(c+1,-2,2)
 }
 draw {
   sprite(star,b%80+c,10+c)
   anim([star,pilot],bit(b,2),70,22)
   number(a,4,8,5,"#6555ff")
 }`)
  const { end } = check(p, 'x' + 'ad'.repeat(80))
  assert.equal(end.b, (61 * 160) % 2048)
  assert.equal(end.a, end.b)
})
test('mirrored draw calls carry their parent state', () => {
  const p = tiny(`var x: 0..40 = 0
 tick { x += 2 }
 draw {
    rect(x,2,12,12,"#000000")
    mirror(48,26,2,3)
 }`)
  const { read } = check(p, 'xddd')
  assert.deepEqual(
    read('xddd').layers.map((l) => l.x),
    [6, 51, 74, 85],
  )
})
test('60 independent variables work even at the last slot', () => {
  const p = tiny(
    Array.from({ length: 60 }, (_, i) => 'var b' + i + ': 0..1 = 0').join('\n') +
      `
 tick {
   b59 ^= 1
   on 'w'{ b0 = b59 }
 }
 draw { if(b59){sprite(star,b59,b0)} rect(5,5,1,1,"#123456") }`,
  )
  const { r, end, read } = check(p, 'xwdd')
  assert.equal(r.stats.combinations, String(1n << 60n))
  assert.equal(end.b59, 1)
  assert.equal(read('xwd').layers.length, 1)
  assert.equal(read('xwdd').layers[0].y, 1)
})
test('startup, win routes and replays in all five vector projects', () => {
  const one = check(starter)
  assert.equal(one.end.hero, 11)
  assert.equal(check(brook).end.won, 1)
  const lamps = check(relay)
  assert.equal(lamps.end.litCount, 0)
  assert.equal(lamps.end.moves, 12)
  assert.equal(check(dungeon).end.mode, 2)
  const original = check(recursor)
  assert.equal(original.r.stats.bitmap, false)
})
test('real outlines and colour match on deterministic, unseen input', () => {
  let seed = 735943
  for (const p of [dungeonProject(0), dungeonProject(408), relay, recursor, brook]) {
    const r = compile(p),
      read = fontReader(hb, r)
    let text = p.start,
      state = r.env.initial
    for (let i = 0; i < 440; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const key = r.env.keys[(seed >>> 11) % r.env.keys.length]
      state = r.env.step(state, key)
      text += key
      if (i % 13 === 0) verify(r, read(text), state)
    }
  }
})
test('packed editable source and bare font share the same game tables', async () => {
  const r = compile(brook),
    wrapped = await withSource(r)
  assert.equal(checksum(wrapped), 0xb1b0afba)
  assert.deepEqual(await readProject(wrapped), brook)
  assert.deepEqual(compile(await readProject(wrapped)).bytes, r.bytes)
  assert.equal(tablesOf(wrapped).has('GARC'), true)
  await assert.rejects(readProject(r.bytes), /No editable source/)
  const compressed = await pack(brook)
  await assert.rejects(unpack(compressed.subarray(0, 6)), /Unknown Glyph/)
  const src = new TextEncoder().encode('{"code":"","__proto__":{}}')
  await assert.rejects(readProject(src), /Reserved/)
})
test('static proof has no scripts, even with HTML in labels', () => {
  const p = {
    ...starter,
    description: 'a <script>bad()</script> b',
    tips: ['</details><img onerror="bad()">'],
  }
  const html = plainHTML(p, compile(p).bytes)
  assert.ok(!html.includes('<script') && !html.includes('<img'))
  assert.ok(html.includes('contenteditable="plaintext-only"'))
  assert.throws(() => plainHTML(p, new Uint8Array(), 'ax'), /valid command/)
})
test('diagnostics for unsupported constructs and excessive ranges', () => {
  const cases = [
    ['var x: 4..3 = 4 tick{} draw{}', /Line 1.+variable/],
    ['var x: 0..2048 = 0 tick{} draw{}', /2048|2,048/],
    ['fn flip() {flip()} tick {flip()} draw {}', /cannot call/],
    ['tick{} draw{ sprite(nope,0,0) }', /Unknown sprite/],
    ['tick{} draw{ sprite(star,key,0) }', /only available in tick/],
    ['tick { ghost = 3 } draw{}', /Unknown or read-only/],
    ['tick { on "z" {} } draw{}', /Undeclared/],
    ['tick {} draw{ mirror(1,2,2,1) }', /needs earlier layers/],
    ['var a: 0..700 = 0 var b: 0..700 = 1 tick{ a += b } draw{sprite(star,1,1)}', /local cases/],
    ['tick{} draw{ repeat 129 as i {sprite(star,i,0)} }', /constant/],
  ]
  for (const [code, msg] of cases) assert.throws(() => compile(tiny(code)), msg)
})
