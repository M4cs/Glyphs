import { unpack, readProject, tablesOf } from '../glyph/source.mjs'

export const config = window.GLYPH
export const catalog = config.catalog
export const find = (id) => catalog.find((x) => x.id === id)
export const feature = find('recursorii')
export const cover = (id) => config.covers[id]
const waiting = new Map(),
  resolved = new Map(),
  signals = new Map()
export function bytes64(str) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(str)
  const s = atob(str),
    v = new Uint8Array(s.length)
  for (let j = 0; j < s.length; j++) v[j] = s.charCodeAt(j)
  return v
}
export function inline(name) {
  const el = document.getElementById('bin-' + name)
  if (!el) throw Error('Missing local file ' + name)
  return bytes64(el.textContent.trim())
}
export function objectURL(name, type) {
  return URL.createObjectURL(new Blob([inline(name)], { type }))
}
export function soundSource() {
  return config.offline ? objectURL('sound', 'audio/mp4') : config.sound
}
async function fetchAsset(meta, notify = () => {}) {
  const bytes = new Uint8Array(meta.size)
  let offset = 0
  function write(data) {
    bytes.set(data, offset)
    offset += data.length
    notify(offset / meta.size)
  }
  if (config.offline) write(inline(meta.file))
  else {
    const pieces = []
    let completed = 0,
      next = 0
    async function pipeline() {
      while (next < meta.urls.length) {
        const n = next++
        const r = await fetch(meta.urls[n])
        if (!r.ok) throw Error('Missing ' + meta.file + ' (' + r.status + ')')
        if (!r.body) {
          pieces[n] = [new Uint8Array(await r.arrayBuffer())]
          continue
        }
        const part = (pieces[n] = [])
        const reader = r.body.getReader()
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          part.push(value)
          completed += value.length
          notify(completed / meta.size)
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, meta.urls.length) }, pipeline))
    notify = () => {}
    for (const list of pieces) for (const piece of list) write(piece)
  }
  if (offset !== meta.size) throw Error('Incomplete download. Try again.')
  if (crypto.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    const hex = Array.from(digest, (x) => x.toString(16).padStart(2, '0')).join('')
    if (hex !== meta.hash) throw Error('The file has changed. Reload the page to update the cartridge.')
  }
  return bytes
}
export async function inflate(bytes) {
  const data = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(data).arrayBuffer())
}
let key = 0
export async function install(bytes, meta) {
  const family = 'ArcadeGame' + ++key
  const font = new FontFace(family, bytes)
  try {
    await font.load()
    document.fonts.add(font)
  } catch {
    throw Error('This browser could not load the colour font. Try the latest desktop Chrome or Edge.')
  }
  return { family, bytes, meta, remove: () => document.fonts.delete(font) }
}
function fontFile(id) {
  const p = find(id)
  if (!p?.font) throw Error('Choose a compiled cartridge')
  return p.font
}
export function cached(id) {
  return resolved.get(id)
}
export async function loadGame(id, onProgress = () => {}) {
  if (resolved.has(id)) return resolved.get(id)
  const meta = fontFile(id)
  if (!signals.has(id)) signals.set(id, new Set())
  const callbacks = signals.get(id)
  callbacks.add(onProgress)
  if (!waiting.has(id)) {
    const update = (p) => {
      for (const fn of callbacks) fn(p)
    }
    const promise = (async () => {
      try {
        const data = await fetchAsset(meta, (x) => update(x * 0.9))
        update(0.91)
        const bytes = await inflate(data)
        if (bytes.length !== find(id).stats.bytes) throw Error('Font data was cut short')
        update(0.96)
        const game = await install(bytes, find(id))
        resolved.set(id, game)
        update(1)
        return game
      } finally {
        waiting.delete(id)
        signals.delete(id)
      }
    })()
    waiting.set(id, promise)
  }
  try {
    return await waiting.get(id)
  } finally {
    callbacks.delete(onProgress)
  }
}
// A release .ttf intentionally has no project data. If it is one of
// our exact binaries, the bundled, version-matched sidecar can reopen it.
export async function editable(bytes) {
  if (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0 && crypto.subtle) {
    const sizes = catalog.filter((p) => p.source && p.identity && p.stats.bytes === bytes.length)
    if (sizes.length && !tablesOf(bytes).has('GARC')) {
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
      const hex = Array.from(digest, (x) => x.toString(16).padStart(2, '0')).join('')
      const sample = sizes.find((p) => p.identity === hex)
      if (sample) {
        if (sample.carrier) return projectFor(sample.id)
        return unpack(await fetchAsset(sample.source), bytes)
      }
    }
  }
  return readProject(bytes)
}
export async function projectFor(id, notify = () => {}) {
  const p = find(id)
  if (!p?.source) throw Error('This cartridge uses the classic engine and is read-only here.')
  const [sidecar, game] = await Promise.all([
    fetchAsset(p.source),
    p.bitmap ? loadGame(p.carrier || id, notify) : Promise.resolve(null),
  ])
  return unpack(sidecar, game?.bytes)
}
let workerURL
export function compilerWorker() {
  if (!workerURL)
    workerURL = config.offline ? objectURL('worker', 'application/javascript') : config.worker
  return new Worker(workerURL, { name: 'Glyph Arcade compiler' })
}
export async function licenseText() {
  return config.offline
    ? new TextDecoder().decode(inline('licenses'))
    : await (await fetch('licenses.txt')).text()
}
