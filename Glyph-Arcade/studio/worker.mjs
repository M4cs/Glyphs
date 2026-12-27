import * as hb from 'harfbuzzjs'
import { compile, verify } from '../glyph/compiler.mjs'
import { debugRun, fontReader, checkRun } from '../glyph/reader.mjs'
import { withSource } from '../glyph/source.mjs'

let result, read, meter
// Optional control labels only. Browser text rendering is independent.
function makeMeter(bytes, maps) {
  const font = new hb.Font(new hb.Face(new hb.Blob(bytes.buffer)))
  const numbers = new Map(maps.integer)
  return (text, detail = false) => {
    const b = new hb.Buffer()
    b.addText(text)
    b.guessSegmentProperties()
    hb.shape(font, b)
    const ids = b.getGlyphInfos().map((g) => g.codepoint)
    const h = ids.indexOf(maps.head)
    if (h < 0 || ids.at(-1) !== maps.end || ids.length !== h + maps.variables + 2)
      throw Error('Incomplete run')
    const state = ids.slice(h + 1, h + 1 + maps.variables).map((g) => numbers.get(g))
    if (!detail) return { state }
    const offsets = b.getGlyphPositions(),
      layers = []
    for (let i = 0; i < h; i++) {
      const id = ids[i]
      const range = maps.sections.find(([lo, hi]) => id >= lo && id <= hi)
      if (range) {
        const pos = offsets[i]
        layers.push({ id, group: range[2], x: pos.xOffset / maps.scale, y: -pos.yOffset / maps.scale })
      }
    }
    return { state, layers }
  }
}
self.onmessage = async ({ data }) => {
  const { type, ticket } = data
  try {
    if (type === 'meter') {
      if (data.bytes) meter = makeMeter(data.bytes, data.maps)
      self.postMessage({ ticket, ...meter(data.text, data.detail) })
    } else if (type === 'build') {
      const t = performance.now()
      const r = compile(data.project)
      const shape = fontReader(hb, r)
      const init = shape(data.project.start)
      verify(r, init, r.env.initial)
      if (data.project.demo?.length > 1) {
        const text = data.project.demo
        verify(r, shape(text), r.env.play(text))
      }
      result = r
      read = shape
      const bytes = r.bytes.slice()
      self.postMessage(
        {
          ticket,
          stats: { ...r.stats, ms: Math.round(performance.now() - t) },
          variables: r.maps.variables,
          reader: {
            head: r.maps.head,
            end: r.maps.end,
            variables: r.maps.variables.length,
            integer: r.maps.integer,
          },
          bytes,
          version: hb.versionString(),
        },
        [bytes.buffer],
      )
    } else if (type === 'inspect') {
      const t = performance.now()
      const view = debugRun(result, read, data.text)
      self.postMessage({ ticket, view, ms: performance.now() - t })
    } else if (type === 'check') {
      const end = checkRun(result, read, data.text, (progress) => self.postMessage({ ticket, progress }))
      self.postMessage({ ticket, end })
    } else if (type === 'embed') {
      const bytes = await withSource(result)
      self.postMessage({ ticket, bytes }, [bytes.buffer])
    } else throw Error('Unknown font request')
  } catch (e) {
    self.postMessage({ ticket, error: e.message, line: e.line, col: e.col })
  }
}
