import { paletteRules, axisFeature, toneNames, motionNames, wordProof } from './word-proof.mjs'
// The host moves one number through the font’s clock and edits plain text.
// This player has no letter grids, coordinates, particle renderer or model.
const q = (s) => document.querySelector(s),
  id = (s) => q('#' + s)
const forms = [...document.querySelectorAll('.forms button')]
const swatches = [...document.querySelectorAll('.swatches button')]
const modeNames = motionNames
const screen = id('display'),
  player = id('player'),
  stage = id('stage'),
  word = id('word')
const face = id('face').textContent.split('url("')[1].split('"')[0]
const web = !face.startsWith('data:')
const query = new URLSearchParams(location.hash.slice(1))
const pick = (x) => (['0', '1', '2', '3'].includes(x) ? Number(x) : 0)
const normal = (s) => s.replace(/[^a-zA-Z0-9.!?+#-]/g, '').slice(0, 8)
let mode = pick(query.get('motion')),
  tone = pick(query.get('tone'))
let text = normal(query.get('word') || '') || 'MAX'
let pos = 0,
  playing = !matchMedia('(prefers-reduced-motion:reduce)').matches,
  letters = false,
  clock = performance.now(),
  start = 0
let toast,
  loading = null,
  drag
function message(t) {
  const e = document.fullscreenElement ? id('hint') : q('.toast')
  e.textContent = t
  e.hidden = false
  clearTimeout(toast)
  toast = setTimeout(() => {
    e.hidden = true
  }, 2200)
}
function time(i) {
  return (
    ',"ss03" 1' +
    Array.from(
      { length: 8 },
      (_, k) => ',\"ss' + String(k + 4).padStart(2, '0') + '\" ' + ((i >> k) & 1),
    ).join('')
  )
}
function frame(i) {
  pos = (i + 256) & 255
  screen.style.fontFeatureSettings = axisFeature(mode) + time(pos)
  id('scrub').value = pos
  id('counter').textContent = String(pos).padStart(3, '0') + ' / 255'
}
function resetClock() {
  start = pos
  clock = performance.now()
}
function run(on) {
  playing = on
  id('play').setAttribute('aria-pressed', on)
  id('play').setAttribute('aria-label', on ? 'Pause' : 'Play')
  resetClock()
}
function type(on) {
  letters = on
  player.classList.toggle('letters', on)
  id('letters').setAttribute('aria-pressed', on)
  id('letters').setAttribute('aria-label', on ? 'Show sculpture' : 'Show letters')
  resetClock()
}
function loop(now) {
  if (playing && !letters && text && !document.hidden) {
    const v = (start + Math.floor(Math.max(0, now - clock) * 0.024)) & 255
    if (v !== pos) frame(v)
  }
  requestAnimationFrame(loop)
}
function update() {
  screen.textContent = text
  id('count').textContent = text.length + ' / 8'
  id('motion').textContent = modeNames[mode]
  id('tone').textContent = toneNames[tone]
  id('blank').hidden = !!text
  id('save').disabled = id('copy').disabled = !text
  const palette = tone ? '--tone' + tone : 'normal'
  screen.style.fontPalette = palette
  forms.forEach((button, i) => {
    button.setAttribute('aria-pressed', mode === i)
    const thumb = button.querySelector('pre')
    thumb.style.fontFeatureSettings = axisFeature(i) + time([107, 24, 115, 103][i])
    thumb.textContent = text || 'MAX'
    thumb.style.fontPalette = palette
  })
  swatches.forEach((button, i) => button.setAttribute('aria-pressed', i === tone))
  frame(pos)
}
forms.forEach(
  (b, i) =>
    (b.onclick = () => {
      mode = i
      type(false)
      frame([107, 24, 115, 103][i])
      update()
      resetClock()
    }),
)
swatches.forEach(
  (b, i) =>
    (b.onclick = () => {
      tone = i
      update()
    }),
)
word.onfocus = () => word.select()
word.oninput = () => {
  const z = normal(word.value)
  if (word.value !== z) {
    word.value = z
    message('Use letters, numbers or .!?+-#')
  }
  text = z
  type(false)
  frame(0)
  update()
  resetClock()
}
word.onkeydown = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    stage.focus()
    run(true)
  }
}
id('letters').onclick = () => type(!letters)
id('play').onclick = () => {
  if (letters) {
    type(false)
    run(true)
  } else run(!playing)
}
function seek(i) {
  type(false)
  run(false)
  frame(i)
}
id('reset').onclick = () => seek(0)
id('scrub').oninput = (e) => seek(Number(e.target.value))
id('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await player.requestFullscreen()
  } catch {
    message('Full screen is unavailable here')
  }
}
stage.onkeydown = (e) => {
  if (e.key === ' ') {
    e.preventDefault()
    id('play').click()
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    seek(pos + (e.shiftKey ? 8 : 1) * (e.key === 'ArrowRight' ? 1 : -1))
  } else if (e.key === 'Home') {
    e.preventDefault()
    seek(0)
  }
}
stage.onpointerdown = (e) => {
  if (e.button !== 0 || letters) return
  stage.focus({ preventScroll: true })
  stage.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, t: pos }
  stage.classList.add('dragging')
  run(false)
}
stage.onpointermove = (e) => {
  if (!drag) return
  frame(drag.t + Math.round(((e.clientX - drag.x) * 256) / stage.clientWidth))
}
stage.onlostpointercapture = stage.onpointercancel = () => {
  drag = null
  stage.classList.remove('dragging')
}
function download(href, name) {
  const a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
}
function label() {
  const params = new URLSearchParams({ word: text, motion: mode, tone })
  return location.href.split('#')[0] + '#' + params.toString()
}
id('copy').onclick = async () => {
  const data = web ? label() : text
  try {
    await navigator.clipboard.writeText(data)
    message(web ? 'Word link copied' : 'Word copied')
  } catch {
    window.prompt(web ? 'Copy this link' : 'Copy your word', data)
  }
}
id('download').onclick = () => download(face, 'Orbit.ttf')
async function embedded() {
  if (!web) return face
  if (loading) return loading
  const res = await fetch(face)
  if (!res.ok) throw Error('Download unavailable')
  const url = await new Promise(async (resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Cannot read the font'))
    try {
      reader.readAsDataURL(new Blob([await res.arrayBuffer()], { type: 'font/ttf' }))
    } catch (e) {
      reject(e)
    }
  })
  loading = url
  return url
}
id('save').onclick = async () => {
  if (!text) return
  const chosen = [text, mode, tone]
  id('save').disabled = true
  try {
    const html = wordProof(chosen[0], await embedded(), chosen[1], chosen[2])
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
    download(url, 'Orbit-' + chosen[0].replace(/[^a-z0-9]/gi, '_') + '.html')
    setTimeout(() => URL.revokeObjectURL(url), 15000)
    message('Exported a script-free page')
  } catch (e) {
    message(e.message)
  } finally {
    id('save').disabled = !text
  }
}
word.value = text
update()
run(playing)
document.onvisibilitychange = resetClock
document.fonts.ready.then(() => {
  if (!document.fonts.check('216px Orbit')) message('This browser could not load Orbit.ttf.')
  resetClock()
  requestAnimationFrame(loop)
})
