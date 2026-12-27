import * as hb from 'harfbuzzjs'
import { inspect, verify, compile } from '../glyph/compiler.mjs'
import fs from 'node:fs'
import { plainHTML } from '../glyph/plain.mjs'
export function fontReader(result) {
  const blob = new hb.Blob(result.bytes.buffer)
  const face = new hb.Face(blob)
  const font = new hb.Font(face)
  return (text) => {
    const buffer = new hb.Buffer()
    buffer.addText(text)
    buffer.guessSegmentProperties()
    hb.shape(font, buffer)
    return inspect(result.maps, buffer.getGlyphInfos(), buffer.getGlyphPositions())
  }
}
export function bench(project, n = 10, long = 150) {
  fs.mkdirSync('dist', { recursive: true })
  const t = performance.now()
  const result = compile(project)
  console.log('Compiled', Math.round(performance.now() - t), 'ms', result.stats)
  const read = fontReader(result)
  const base = project.title.replaceAll(' ', '')
  fs.writeFileSync('dist/' + base + '.ttf', result.bytes)
  fs.writeFileSync('dist/' + base + '.glyph', JSON.stringify(project, null, 2))
  fs.writeFileSync('dist/' + base + '.html', plainHTML(project, result.bytes))
  let seed = 7
  function check(text, s) {
    try {
      const r = read(text)
      verify(result, r, s)
      return r
    } catch (e) {
      console.log(text, s)
      throw e
    }
  }
  console.log(
    'start',
    check(project.start, result.env.initial)
      .layers.map((i) => i.name)
      .slice(0, 8),
  )
  for (let i = 0; i < n; i++) {
    let text = project.start,
      state = result.env.initial
    for (let j = 0; j < long; j++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const k = result.env.keys[seed % result.env.keys.length]
      text += k
      state = result.env.step(state, k)
      if (j < 5 || j % 11 === 0 || j === long - 1) check(text, state)
    }
  }
  if (project.demo) {
    let state = result.env.initial
    let text = project.start
    for (const k of project.demo.slice(1)) {
      text += k
      state = result.env.step(state, k)
      check(text, state)
    }
    console.log('demo end', state)
  }
  console.log('passed')
  return result
}
if (process.argv[1]?.endsWith('verify.mjs')) {
  const [file, name, n, long] = process.argv.slice(2)
  const project = (await import('../games/' + file + '.mjs'))[name]
  bench(project, n ? +n : undefined, long ? +long : undefined)
}
