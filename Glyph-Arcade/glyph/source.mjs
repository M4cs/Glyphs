// Projects are data. A packed project can travel alongside the normal
// OpenType tables in a private GARC table. Nothing in it is used to play.
import { Bytes, sfnt, invariant } from './binary.mjs'
import { base64 } from './plain.mjs'
const decoder = new TextDecoder('utf-8', { fatal: true })
const knownFormat = 0x00010000,
  linkedFormat = 0x00010001
export const maxProject = 128 * 1024 * 1024
export const maxFont = 144 * 1024 * 1024
const view = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
export function dataJSON(input) {
  invariant(input.length <= maxProject, 'Project text is too large')
  let project
  try {
    project = JSON.parse(input.replace(/^\uFEFF/, ''))
  } catch (e) {
    throw new Error('Invalid .glyph JSON. ' + e.message)
  }
  invariant(
    project && typeof project === 'object' && !Array.isArray(project),
    'Expected an object in this .glyph project',
  )
  // No reserved keys from plain JSON are forwarded to authoring tools.
  let nodes = 0
  function clean(value, depth) {
    if (value === null || typeof value !== 'object') return
    invariant(depth <= 24 && ++nodes <= 100000, 'Project tree is too complex')
    for (const [key, v] of Object.entries(value)) {
      invariant(!['__proto__', 'constructor', 'prototype'].includes(key), 'Reserved object key ' + key)
      clean(v, depth + 1)
    }
  }
  clean(project, 0)
  return project
}
export function tablesOf(bytes) {
  invariant(
    bytes instanceof Uint8Array && bytes.length >= 12 && bytes.length <= maxFont,
    'Choose a TrueType file up to 144 MiB',
  )
  const d = view(bytes),
    n = d.getUint16(4)
  invariant(
    d.getUint32(0) === 0x10000 && n <= 256 && 12 + n * 16 <= bytes.length,
    'Expected a TrueType font',
  )
  const out = new Map()
  for (let i = 0; i < n; i++) {
    const p = 12 + i * 16,
      tag = String.fromCharCode(...bytes.subarray(p, p + 4))
    const start = d.getUint32(p + 8),
      length = d.getUint32(p + 12)
    invariant(
      start >= 12 + n * 16 && start + length <= bytes.length && !out.has(tag),
      'Invalid TrueType table directory',
    )
    out.set(tag, bytes.subarray(start, start + length))
  }
  return out
}
async function codec(bytes, compress, limit) {
  const fn = compress ? globalThis.CompressionStream : globalThis.DecompressionStream
  invariant(
    typeof fn === 'function',
    'Your browser needs built-in deflate support to open packed sources. Try a recent Chrome or Edge.',
  )
  const reader = new Blob([bytes]).stream().pipeThrough(new fn('deflate')).getReader()
  const out = new Bytes()
  while (true) {
    const item = await reader.read()
    if (item.done) break
    if (out.length + item.value.length > limit) {
      await reader.cancel()
      throw new Error('The source exceeds its declared size')
    }
    out.blob(item.value)
  }
  return out.finish()
}
// Linked source reuses the font's own PNG/JPEG strike. Unused artwork
// stays inline, so extracting a project never discards a work in progress.
function linked(project, carrier) {
  if (!project.images || !carrier?.stats.bitmap) return project
  const ids = new Map(carrier.maps.images.map(([g, name]) => [name, g]))
  const images = Object.fromEntries(
    Object.entries(project.images).map(([name, src]) => {
      const id = ids.get('image:' + name)
      return [name, Number.isInteger(id) && carrier.project.images[name] === src ? id : src]
    }),
  )
  return { ...project, images }
}
export function imageReader(font) {
  const t = tablesOf(font),
    sb = t.get('sbix'),
    maxp = t.get('maxp')
  invariant(sb?.length >= 16 && maxp?.length >= 6, 'Missing sbix or maxp table')
  const d = view(sb),
    n = view(maxp).getUint16(4)
  const s = d.getUint32(8)
  invariant(
    d.getUint16(0) === 1 && d.getUint32(4) === 1 && s >= 12 && s + 4 + (n + 1) * 4 <= sb.length,
    'Expected one bitmap strike',
  )
  return (id) => {
    invariant(Number.isInteger(id) && id >= 0 && id < n, 'Image glyph outside the font')
    const off = s + 4 + 4 * id
    const start = s + d.getUint32(off),
      end = s + d.getUint32(off + 4)
    invariant(start >= s + 4 + (n + 1) * 4 && end > start + 8 && end <= sb.length, 'Invalid image record')
    invariant([0x706e6720, 0x6a706720].includes(d.getUint32(start + 4)), 'Unsupported image format')
    return sb.subarray(start + 8, end)
  }
}
export async function pack(project, carrier = null) {
  const saved = linked(project, carrier)
  const plain = new TextEncoder().encode(JSON.stringify(saved))
  invariant(plain.length <= maxProject, 'This project is too large to embed')
  const compressed = await codec(plain, true, maxProject)
  return new Bytes()
    .u32(saved === project ? knownFormat : linkedFormat)
    .u32(plain.length)
    .blob(compressed)
    .finish()
}
export async function unpack(bytes, font = null) {
  const d = view(bytes)
  invariant(
    bytes.length > 8 && [knownFormat, linkedFormat].includes(d.getUint32(0)),
    'Unknown Glyph Arcade source version',
  )
  const n = d.getUint32(4)
  invariant(n > 0 && n <= maxProject, 'Expected a packed project up to 128 MiB')
  const plain = await codec(bytes.subarray(8), false, n)
  invariant(plain.length === n, 'Truncated source in this font')
  const project = dataJSON(decoder.decode(plain))
  if (d.getUint32(0) === linkedFormat) {
    invariant(font && project.images, 'Linked artwork needs the original font')
    const read = imageReader(font)
    let total = n
    for (const [name, id] of Object.entries(project.images)) {
      if (typeof id === 'string') continue
      const img = read(id)
      total += 4 * Math.ceil(img.length / 3)
      invariant(total <= maxProject, 'Linked images exceed the size limit')
      project.images[name] = base64(img)
    }
  }
  return project
}
export async function withSource(result) {
  const tables = Object.fromEntries(tablesOf(result.bytes))
  tables.head = tables.head.slice()
  view(tables.head).setUint32(8, 0)
  tables.GARC = await pack(result.project, result)
  return sfnt(tables)
}
export async function readProject(bytes) {
  if (bytes.length >= 4 && view(bytes).getUint32(0) === 0x10000) {
    const src = tablesOf(bytes).get('GARC')
    invariant(
      src,
      'No editable source in this font. Open its .glyph project, or export again with Include source.',
    )
    return unpack(src, bytes)
  }
  invariant(bytes.length <= maxProject, 'Choose a .glyph file up to 128 MiB')
  return dataJSON(decoder.decode(bytes))
}
