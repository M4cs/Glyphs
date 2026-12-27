import { escape } from '../glyph/plain.mjs'
export { escape }
export const $ = (q, root = document) => root.querySelector(q)
export const $$ = (q, root = document) => [...root.querySelectorAll(q)]
export const fmt = (n) => n.toLocaleString('en-US')
export const size = (n) =>
  n >= 1000000 ? (n / 1000000).toFixed(1) + ' MB' : n >= 1000 ? Math.round(n / 1000) + ' KB' : n + ' B'
export const clock = (s) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0')
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
const paths = {
  layers: 'M12 2 1 8 12 14 23 8 12 2ZM1 12l11 6 11-6M1 16l11 6 11-6',
  grid: 'M3 3h18v18H3ZM3 12h18M12 3v18',
  play: 'M6 4 20 12 6 20Z',
  pause: 'M6 4H10V20H6ZM14 4H18V20H14Z',
  next: 'M4 5 15 12 4 19ZM18 5H20V19H18Z',
  prev: 'M20 5 9 12 20 19ZM4 5H6V19H4Z',
  stop: 'M5 5H19V19H5Z',
  code: 'm7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18',
  restart: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  undo: 'm8 4-6 6 6 6M2 10h12a7 7 0 0 1 7 7v2',
  redo: 'm16 4 6 6-6 6M22 10H10a7 7 0 0 0-7 7v2',
  cross: 'M5 5l14 14M19 5 5 19',
  tick: 'm3 12 6 6L21 6',
  right: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7 7-7-7 7-7',
  chev: 'm6 9 6 6 6-6',
  go: 'M5 19 19 5M5 5h14v14',
  download: 'M12 2v13M6 9l6 6 6-6M3 15v6h18v-6',
  upload: 'M12 16V3M6 9l6-6 6 6M3 15v6h18v-6',
  copy: 'M8 8H21V21H8ZM4 16H3V3H16V4',
  expand: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
  shrink: 'M9 3V9H3M15 3V9H21M21 15H15V21M3 15H9V21',
  keys: 'M2 5h20v14H2ZM5 9h.1M9 9h.1M13 9h.1M17 9h.1M7 12h.1M11 12h.1M15 12h.1M6 15h12',
  clock: 'M12 2a10 10 0 1 0 .1 0M12 6v6l4 2',
  letters: 'M3 9V5h12v4M9 5v14M6 19h6M15 13v-2h7v2M18.5 11v8M17 19h3',
  edit: 'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20ZM15 5l4 4',
  film: 'M3 3h18v18H3ZM7 3v18M17 3v18M3 9h4M3 15h4M17 9h4M17 15h4M7 12h10',
  game: 'M8 4h8q4 0 5 6l1 7q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-7q1-6 5-6ZM8 8v5M5.5 10.5h5M16 12h.1M18 9h.1',
  mark: 'M12 2a10 10 0 1 0 .1 0M12 17v.1M9 9a3 3 0 1 1 4 2.8q-1 .2-1 2',
  plus: 'M12 4v16M4 12h16',
  book: 'M12 6C8 3 5 3 2 4v15q4-2 10 1 6-3 10-1V4q-5-1-10 2ZM12 6v14',
  save: 'M3 3h14l4 4v14H3ZM7 3v6h9V3M7 21v-7h10v7',
  sound: 'M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8M19 4q7 8 0 16',
  mute: 'M2 9h4l6-5v16l-6-5H2ZM16 9l6 6m-6 0 6-6',
  pin: 'M12 4v16M4 12h16M3 6V3H6M18 3H21V6M21 18V21H18M6 21H3V18',
  link: 'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-3 3M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l3-3',
  more: 'M5 12h.2M12 12h.2M19 12h.2',
  folder: 'M2 6V4h7l3 3h10v13H2ZM2 10h20',
}
export const icon = (name, sz = 19) =>
  `<svg aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="${['play', 'pause', 'next', 'prev', 'stop'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${name === 'more' ? 4 : 2}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || ''}"/></svg>`
export const tool = (id, ico, label, cls = '') =>
  `<button type="button" class="ico ${cls}" data-cmd="${id}" aria-label="${escape(label)}" title="${escape(label)}">${icon(ico)}</button>`
export function tooltip(button, label) {
  button.title = label
  button.setAttribute('aria-label', label)
}
let timer
export function toast(text, err = false) {
  const el = $('#toast')
  el.textContent = text
  el.classList.toggle('error', err)
  el.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), err ? 7500 : 3200)
}
export function fail(e) {
  toast(e.message || String(e), true)
}
export async function copy(text, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const t = document.createElement('textarea')
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    t.value = text
    ;($('dialog[open]:last-of-type') || document.body).append(t)
    t.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } finally {
      t.remove()
    }
    if (!ok) {
      showText(text, 'Copy this text')
      return
    }
  }
  toast(message)
}
export function download(data, name, type = 'application/octet-stream') {
  const href = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 45000)
}
export function modal(content, klass = '', onClose = () => {}) {
  const d = document.createElement('dialog')
  d.className = 'modal ' + klass
  d.innerHTML = content
  d.setAttribute('aria-label', $('h2', d)?.textContent || 'Player')
  document.body.append(d)
  d.addEventListener('click', (e) => {
    if (e.target.closest('[data-dismiss]')) d.close()
    if (e.target === d) {
      const { left, top, right, bottom } = d.getBoundingClientRect()
      if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) d.close()
    }
  })
  d.addEventListener(
    'close',
    () => {
      onClose(d.returnValue)
      d.remove()
    },
    { once: true },
  )
  d.showModal()
  return d
}
export const exitButton = `<button class="ico exit" data-dismiss aria-label="Close">${icon('cross', 23)}</button>`
export function showText(text, label) {
  const d = modal(
    `<div class="pane"><div class="modalhead"><h2>${escape(label)}</h2>${exitButton}</div><textarea class="copytext" rows="14" readonly></textarea></div>`,
    'textview',
  )
  const el = $('textarea', d)
  el.value = text
  el.select()
}
export function bind(root, name, fn) {
  const el = $('[data-cmd="' + name + '"]', root)
  if (el) el.onclick = fn
  return el
}
export function slider(el, n, max) {
  el.max = Math.max(max, 1)
  if (el.valueAsNumber !== n) el.value = n
  el.style.setProperty('--fill', clamp((n / Math.max(max, 1)) * 100, 0, 100) + '%')
}
export function fitFrame(view, content, w, h) {
  let resize = () => {
    const r = view.getBoundingClientRect()
    if (!r.width || !r.height) return
    content.style.transform = 'translate(-50%,-50%) scale(' + Math.min(r.width / w, r.height / h) + ')'
  }
  const ro = new ResizeObserver(resize)
  ro.observe(view)
  resize()
  return () => ro.disconnect()
}
export function triggerError(container, message, action) {
  container.innerHTML = `<div class="problem"><strong>${escape(message)}</strong><button type="button" class="btn">Try again</button></div>`
  $('button', container).onclick = action
}
export const waitFrame = () => new Promise((res) => requestAnimationFrame(() => res()))
