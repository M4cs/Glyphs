import { compilerWorker } from './data.mjs'
// A job can be cancelled by terminating its worker. Replace it only after
// both the compiler and the browser have accepted the candidate font.
export function engine() {
  const worker = compilerWorker()
  let live = true,
    next = 1
  const jobs = new Map()
  function close(reason = 'Build cancelled') {
    if (!live) return
    live = false
    worker.terminate()
    for (const [, job] of jobs) job.reject(new Error(reason))
    jobs.clear()
  }
  worker.onerror = (e) => close(e.message || 'The compiler could not open. Use desktop Chrome or Edge.')
  worker.onmessage = ({ data }) => {
    const { ticket, error, line, col, progress } = data
    const job = jobs.get(ticket)
    if (!job) return
    if (progress != null) {
      job.update?.(progress)
      return
    }
    jobs.delete(ticket)
    if (error) job.reject(Object.assign(new Error(error), { line, col }))
    else job.resolve(data)
  }
  function run(type, params = {}, update) {
    if (!live) return Promise.reject(new Error('Rebuild to reopen the compiler.'))
    return new Promise((resolve, reject) => {
      const ticket = next++
      jobs.set(ticket, { resolve, reject, update })
      try {
        worker.postMessage({ type, ticket, ...params })
      } catch (e) {
        jobs.delete(ticket)
        reject(e)
      }
    })
  }
  return { run, close }
}
function storage(op, store, action) {
  return new Promise((resolve, reject) => {
    let open
    try {
      open = indexedDB.open('GlyphArcadeLocal', 1)
    } catch {
      reject(Error('Storage unavailable. Export a .glyph file instead.'))
      return
    }
    open.onupgradeneeded = () => {
      const db = open.result
      db.createObjectStore('drafts', { keyPath: 'id' })
      db.createObjectStore('sources')
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const txn = db.transaction(store, op)
        const result = action(txn)
        txn.oncomplete = () => {
          resolve(result?.result)
          db.close()
        }
        txn.onabort = () => {
          reject(txn.error || Error('Could not access local drafts.'))
          db.close()
        }
      } catch (e) {
        reject(e)
        db.close()
      }
    }
  })
}
export const listDrafts = async () =>
  (await storage('readonly', ['drafts'], (tx) => tx.objectStore('drafts').getAll())).sort(
    (a, b) => b.time - a.time,
  )
export const getDraft = (id) =>
  storage('readonly', ['sources'], (tx) => tx.objectStore('sources').get(id))
export async function saveDraft(project, key) {
  const id = key || crypto.randomUUID?.() || 'local-' + Date.now()
  const name = String(project.title).trim() || 'Untitled'
  const time = Date.now()
  await storage('readwrite', ['drafts', 'sources'], (tx) => {
    tx.objectStore('drafts').put({ id, name, time })
    tx.objectStore('sources').put(project, id)
  })
  return id
}
export function forgetDraft(id) {
  return storage('readwrite', ['drafts', 'sources'], (tx) => {
    tx.objectStore('drafts').delete(id)
    tx.objectStore('sources').delete(id)
  })
}
export function checkShape(p) {
  if (
    !p ||
    typeof p.title !== 'string' ||
    typeof p.code !== 'string' ||
    p.code.length > 250000 ||
    typeof p.start !== 'string'
  )
    throw Error('Choose a Glyph Arcade project with a title, start letter and program.')
  const object = (x) => typeof x === 'object' && !!x && !Array.isArray(x)
  if (
    !object(p.keys) ||
    Object.keys(p.keys).length > 26 ||
    Object.keys(p.keys).some((k) => !/^[a-z]$/.test(k) || typeof p.keys[k] !== 'string')
  )
    throw Error('This project has an invalid key list.')
  for (const k of ['sprites', 'maps', 'palette', 'images', 'banks'])
    if (p[k] && !object(p[k])) throw Error('Invalid project property “' + k + '”.')
  for (const k of ['demo', 'clock', 'description', 'genre'])
    if (p[k] != null && typeof p[k] !== 'string') throw Error('Expected text in “' + k + '”.')
  if (p.tips != null && (!Array.isArray(p.tips) || p.tips.some((v) => typeof v !== 'string')))
    throw Error('Project tips must be a list of strings.')
  for (const [name, m] of Object.entries(p.maps || {})) {
    if (
      !object(m) ||
      !Array.isArray(m.rows) ||
      !m.rows.length ||
      !m.rows.every((r) => typeof r === 'string' && r.length === m.rows[0].length) ||
      m.rows.length * m.rows[0].length > 4096 ||
      !Number.isInteger(m.tw) ||
      !Number.isInteger(m.th) ||
      m.tw < 1 ||
      m.th < 1 ||
      m.tw > 2048 ||
      m.th > 2048 ||
      (m.solid != null && typeof m.solid !== 'string') ||
      (m.tiles != null && !object(m.tiles))
    )
      throw Error('Invalid layout for map ' + name)
  }
  for (const [name, rows] of Object.entries(p.sprites || {})) {
    if (
      !Array.isArray(rows) ||
      !rows.length ||
      !rows.every((r) => typeof r === 'string' && r.length === rows[0].length) ||
      rows.length * rows[0].length > 3000000
    )
      throw Error('Invalid pixels in ' + name)
  }
  for (const [name, list] of Object.entries(p.banks || {}))
    if (!Array.isArray(list) || list.length > 4096 || list.some((s) => typeof s !== 'string'))
      throw Error('Invalid animation ' + name)
  return p
}
