// A minimal, deterministic ZIP writer. Both entries are stored verbatim.
// Returning a Blob lets the browser assemble segments without concatenating
// the entire bitmap font again in a JavaScript array.
import { filename } from './plain.mjs'
import { tinyHTML } from './tiny.mjs'
import { invariant } from './binary.mjs'
const table = Uint32Array.from({ length: 256 }, (_, v) => {
  for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1
  return v
})
function crc32(bytes) {
  let crc = -1
  for (let k = 0; k < bytes.length; k++) crc = (crc >>> 8) ^ table[(crc ^ bytes[k]) & 255]
  return (crc ^ -1) >>> 0
}
function header(size) {
  const bytes = new Uint8Array(size),
    v = new DataView(bytes.buffer)
  let i = 0
  const h = {
    bytes,
    word(n) {
      v.setUint16(i, n, true)
      i += 2
      return h
    },
    long(n) {
      v.setUint32(i, n, true)
      i += 4
      return h
    },
  }
  return h
}
export function proofZip(p, bytes) {
  const stem = filename(p)
  invariant(/^[A-Za-z0-9_-]{1,180}$/.test(stem), 'Use a short title with at least one letter or number')
  invariant(bytes instanceof Uint8Array && bytes.length > 0, 'Build the game before downloading')
  const enc = new TextEncoder(),
    html = enc.encode(tinyHTML(p))
  const body = [],
    index = []
  let offset = 0,
    position = 0
  for (const [file, data] of [
    [stem + '-tiny.html', html],
    [stem + '.ttf', bytes],
  ]) {
    const name = enc.encode(file),
      crc = crc32(data)
    // Version 2.0, UTF-8 names, store method, fixed 2000-01-01 timestamp.
    const info = (h) =>
      h
        .word(20)
        .word(2048)
        .word(0)
        .word(0)
        .word(0x2821)
        .long(crc)
        .long(data.length)
        .long(data.length)
        .word(name.length)
        .word(0)
    const local = info(header(30).long(0x04034b50)).bytes
    const entry = info(header(46).long(0x02014b50).word(20))
      .word(0)
      .word(0)
      .word(0)
      .long(0)
      .long(offset).bytes
    body.push(local, name, data)
    index.push(entry, name)
    position += entry.length + name.length
    offset += local.length + name.length + data.length
  }
  const end = header(22)
    .long(0x06054b50)
    .word(0)
    .word(0)
    .word(2)
    .word(2)
    .long(position)
    .long(offset)
    .word(0).bytes
  return new Blob([...body, ...index, end], { type: 'application/zip' })
}
