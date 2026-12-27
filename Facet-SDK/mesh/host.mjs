// Browser UI shared by the lab and the game. The font is already complete.
const $ = (id) => document.getElementById(id)
const on = (id, fn) => $(id).addEventListener('click', fn)
const active = (element, state) => element.setAttribute('aria-pressed', String(!!state))
function tell(label) {
  const box = document.fullscreenElement ? $('hint') : $('message')
  clearTimeout(box.timer)
  box.textContent = label
  box.hidden = false
  box.timer = setTimeout(() => (box.hidden = true), 3000)
}
function download(data, name, type = 'text/plain;charset=utf-8') {
  const a = document.createElement('a')
  const href = URL.createObjectURL(new Blob([data], { type }))
  a.href = href
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 30000)
}
const faceURL = () => $('face').textContent.match(/url\("([^"]+)"\)/)[1]
let inlined,
  compiledFile = null
async function embedFont() {
  if (inlined) return inlined
  if (compiledFile) {
    const reader = new FileReader()
    const file = compiledFile
    return new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(new Blob([file.bytes], { type: 'font/ttf' }))
    })
  }
  const url = faceURL()
  if (url.startsWith('data:')) return (inlined = url)
  const result = await fetch(url, { credentials: 'omit' })
  if (!result.ok) throw Error('The font file could not be downloaded.')
  const blob = new Blob([await result.arrayBuffer()], { type: 'font/ttf' })
  return (inlined = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  }))
}
function nameProof(html, title) {
  if (!compiledFile) return html
  return html
    .replace(title + '<em>', compiledFile.name + '<em>')
    .replace('<title>' + title + '.ttf', '<title>' + compiledFile.name + '.ttf')
}
function fontDownload(name) {
  if (compiledFile) {
    download(compiledFile.bytes, compiledFile.name + '.ttf', 'font/ttf')
    return
  }
  const link = document.createElement('a')
  link.href = faceURL()
  link.download = name + '.ttf'
  document.body.append(link)
  link.click()
  link.remove()
}
function switchMode(n) {
  for (const btn of $('mode').children) active(btn, +btn.dataset.mode === n)
  $('display').dataset.mode = n
}
for (const btn of $('mode').children)
  btn.onclick = () => {
    switchMode(+btn.dataset.mode)
    showLetters(false)
  }
function showLetters(show) {
  $('player').classList.toggle('letters', show)
  active($('letters'), show)
  $('display').scrollTop = 0
}
function toggleText() {
  showLetters(!$('player').classList.contains('letters'))
}
on('letters', toggleText)
on('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await $('player').requestFullscreen()
  } catch {
    tell('Use your browser’s fullscreen command.')
  }
})
document.querySelectorAll('a[href="#how"]').forEach((a) => (a.onclick = () => ($('how').open = true)))
const typing = (e) =>
  e.target.closest('select,textarea,input,[contenteditable],dialog,#workshop') ||
  document.querySelector('dialog[open]') ||
  e.altKey ||
  e.metaKey ||
  e.ctrlKey
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    tell('Copied to the clipboard.')
  } catch {
    const field = $('stream')
    field.focus()
    field.select()
    tell(
      document.execCommand('copy')
        ? 'Copied to the clipboard.'
        : 'Press Ctrl+C to copy the selected text.',
    )
  }
}
