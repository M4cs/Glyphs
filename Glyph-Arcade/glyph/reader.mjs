// Optional readback. HarfBuzz returns real glyphs and offsets from the font.
// There is no canvas renderer or script fallback for a malformed run.
import { inspect, verify } from './compiler.mjs'
import { invariant } from './binary.mjs'
export function fontReader(hb, result) {
  const bytes = result.bytes
  const data =
    bytes.byteOffset || bytes.byteLength !== bytes.buffer.byteLength ? bytes.slice().buffer : bytes.buffer
  const font = new hb.Font(new hb.Face(new hb.Blob(data)))
  let last = null
  return (text, point = null, styles = []) => {
    if (last !== point) {
      font.setVariations(point == null ? [] : [new hb.Variation('PLAY', point)])
      last = point
    }
    const buffer = new hb.Buffer()
    buffer.addText(text)
    buffer.guessSegmentProperties()
    hb.shape(
      font,
      buffer,
      styles.map((tag) => new hb.Feature(tag, 1)),
    )
    return inspect(result.maps, buffer.getGlyphInfos(), buffer.getGlyphPositions())
  }
}
export function debugRun(result, read, text) {
  const { env } = result,
    trace = []
  let previous = env.initial
  if (text.length > 1) previous = env.play(text.slice(0, -1))
  const expected = text.length === 1 ? env.play(text) : env.step(previous, text.at(-1), trace)
  const run = read(text)
  verify(result, run, expected)
  return { state: run.state, previous, trace, layers: run.layers, ids: run.ids }
}
export function checkRun(result, read, text, progress = null) {
  const { env } = result
  invariant(text.startsWith(env.project.start), 'A run must start with ' + env.project.start)
  let expected = env.initial,
    partial = ''
  for (const k of text) {
    if (partial) expected = env.step(expected, k)
    partial += k
    if (progress && (partial.length === text.length || partial.length % 25 === 0))
      progress(partial.length / text.length)
    try {
      verify(result, read(partial), expected)
    } catch (e) {
      throw new Error('Input ' + partial.length + ' (' + partial.slice(-24) + ') — ' + e.message)
    }
  }
  return Object.fromEntries(env.vars.map((v, i) => [v.name, expected[i]]))
}
