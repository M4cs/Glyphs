// This player records and replays keys. It never inspects or projects a
// vertex, reads a hitbox, calculates a score or simulates the vehicle.
const display = $('display'),
  stage = $('stage')
const suffix = flight.slice(flight.indexOf('T'))
let original = flight.slice(0, flight.indexOf('T'))
const max = original.length - 1
const zero = (n) => String(n).padStart(3, '0')
let tape = original,
  saved = '',
  tick = 0,
  mode = 'DEMO',
  running = false,
  ended = 0,
  dirty = false
let ready = false,
  raf = 0,
  deadline = 0,
  held = new Set(),
  touch = null
const fps = () => +$('pace').value
const manual = () => $('step').checked
const replay = () => mode !== 'FLYING'
const label = () => {
  const name = ended
    ? ended === 1
      ? 'FINISH'
      : 'CRASH'
    : !ready
      ? 'LOADING'
      : !running
        ? mode === 'FLYING' && manual()
          ? 'STEP'
          : 'PAUSED'
        : mode
  if ($('status').textContent !== name) $('status').textContent = name
  $('status').dataset.state = ended ? 'end' : mode === 'FLYING' ? 'live' : ''
  $('play-name').textContent =
    ended || tick === max ? 'Replay' : mode === 'FLYING' && manual() ? 'Step' : 'Play'
  active($('play'), running)
  $('play').setAttribute('aria-label', running ? 'Pause' : $('play-name').textContent)
  $('mine').disabled = !saved
  $('take').disabled = !!ended || tick >= max || (mode === 'FLYING' && running)
}
function syncText() {
  display.textContent = tape + suffix
  if (!dirty) $('stream').value = display.textContent
  $('length').textContent = (tape.length + suffix.length).toLocaleString('en-US') + ' CHARACTERS'
}
function refresh() {
  // The fixed replay and live keyboard both use the default font instance.
  // The nine stylistic-set bits select a prefix of the unchanged replay.
  let flags = '"rlig" 1,"kern" 1'
  if (+display.dataset.mode) flags += ',"ss0' + display.dataset.mode + '" 1'
  if (replay()) {
    flags += ',"ss03" 1'
    for (let i = 0; i < 9; i++)
      if ((tick >> i) & 1) flags += ',"ss' + String(i + 4).padStart(2, '0') + '" 1'
  }
  if (display.style.fontFeatureSettings !== flags) display.style.fontFeatureSettings = flags
  $('scrub').max = replay() ? tape.length - 1 : Math.max(tape.length - 1, 1)
  $('scrub').value = tick
  $('frames').textContent = zero(tick) + ' / ' + zero(replay() ? tape.length - 1 : max)
  label()
}
$('mode').addEventListener('click', () => refresh())
function stop() {
  running = false
  cancelAnimationFrame(raf)
  label()
}
function pause() {
  stop()
  held.clear()
  touch = null
  highlight('')
}
function tailWidth() {
  if (!ready || $('player').classList.contains('letters')) return 0
  // The font advances its final glyph by 6 or 12 design pixels only
  // when the run ends. The last label itself is drawn by that glyph.
  const width = stage.getBoundingClientRect().width
  if (!width) return 0
  const code = Math.round(((display.getBoundingClientRect().width / width - 1) * 384) / 6)
  return [1, 2].includes(code) ? code : 0
}
function checkEnd() {
  if (!tick || ended) return
  const n = tailWidth()
  if (n) {
    ended = n
    pause()
  }
}
new ResizeObserver(checkEnd).observe(display)
function advance(letter = 'b') {
  if (ended || !ready) return
  if (replay()) {
    if (tick < tape.length - 1) tick++
  } else {
    if (tick >= max) {
      pause()
      return
    }
    tape = tape.slice(0, tick + 1) + letter
    saved = tape
    tick++
    syncText()
  }
  refresh()
  if (tick >= max || (replay() && tick >= tape.length - 1)) pause()
}
function steering() {
  if (touch) return touch
  let dx = 0,
    dy = 0
  for (const k of held) {
    dx += Number('dec'.includes(k)) - Number('aqz'.includes(k))
    dy += Number('zsc'.includes(k)) - Number('qwe'.includes(k))
  }
  return ['qwe', 'abd', 'zsc'][Math.sign(dy) + 1][Math.sign(dx) + 1]
}
function cycle(now) {
  if (!running) return
  if (now >= deadline) {
    const interval = 1000 / fps()
    deadline = Math.max(deadline + interval, now + interval * 0.3)
    advance(steering())
  }
  if (running) raf = requestAnimationFrame(cycle)
}
function start() {
  if (!ready || running || ended) return
  if (!replay() && manual()) {
    label()
    return
  }
  running = true
  deadline = performance.now() + 1000 / fps()
  raf = requestAnimationFrame(cycle)
  label()
}
function setup(source, kind, at = 0, autoplay = true) {
  pause()
  mode = kind
  tape = source
  tick = at
  ended = 0
  dirty = false
  $('error').hidden = true
  showLetters(false)
  syncText()
  refresh()
  if (autoplay) start()
}
function take() {
  if (ended || tick >= max) return
  if (replay()) {
    tape = tape.slice(0, tick + 1)
    saved = tape.length > 1 ? tape : saved
    mode = 'FLYING'
    dirty = false
    syncText()
    refresh()
  }
  showLetters(false)
  start()
}
function begin() {
  setup('x', 'FLYING')
}
function watch() {
  setup(original, 'DEMO')
}
function play() {
  if (!ready) return
  if (running) {
    pause()
    return
  }
  if (ended || tick >= max || (replay() && tick >= tape.length - 1)) {
    setup(tape, mode === 'DEMO' ? 'DEMO' : 'REPLAY')
    return
  }
  if (mode === 'FLYING' && manual()) {
    advance('b')
    return
  }
  showLetters(false)
  start()
}
function seek() {
  pause()
  const n = Math.min(+$('scrub').value, tape.length - 1)
  if (!replay()) {
    saved = tape
    mode = 'REPLAY'
  }
  tick = n
  ended = 0
  showLetters(false)
  refresh()
  requestAnimationFrame(checkEnd)
}
function flyKey(k, pointer = false) {
  if (!ready) return
  if (ended || (replay() && tick >= max)) begin()
  if (replay()) take()
  showLetters(false)
  if (pointer) touch = k
  else held.add(k)
  highlight(steering())
  if (manual()) {
    advance(steering())
    return
  }
  if (!running) start()
  // A very short tap should always make it into the text.
  if (!ended) {
    advance(steering())
    deadline = performance.now() + 1000 / fps()
  }
}
function highlight(k) {
  for (const b of $('pad').children) b.classList.toggle('pressed', b.dataset.key === k)
}
for (const btn of $('pad').children) {
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    btn.setPointerCapture(e.pointerId)
    e.preventDefault()
    flyKey(btn.dataset.key, true)
  })
  btn.addEventListener('lostpointercapture', () => {
    touch = null
    highlight(steering() === 'b' ? '' : steering())
  })
  btn.addEventListener('click', (e) => {
    if (e.detail === 0) {
      flyKey(btn.dataset.key, true)
      touch = null
      highlight('')
    }
  })
}
const commands = {
  arrowup: 'w',
  arrowleft: 'a',
  arrowdown: 's',
  arrowright: 'd',
  a: 'a',
  s: 's',
  d: 'd',
  w: 'w',
  q: 'q',
  e: 'e',
  z: 'z',
  c: 'c',
  b: 'b',
}
document.addEventListener('keydown', (e) => {
  if (typing(e)) return
  const k = e.key.toLowerCase()
  if (k === ' ' && e.target.closest('button,a,summary')) return
  const move = commands[k]
  if (!move && !['r', ' ', 't', 'f'].includes(k)) return
  e.preventDefault()
  if (e.repeat) return
  if (move) flyKey(move)
  else if (k === 'r') begin()
  else if (k === ' ') play()
  else if (k === 't') $('letters').click()
  else $('full').click()
})
document.addEventListener('keyup', (e) => {
  const k = commands[e.key.toLowerCase()]
  if (!k) return
  held.delete(k)
  highlight(held.size || touch ? steering() : '')
})
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
$('step').onchange = () => {
  stage.focus({ preventScroll: true })
  if (manual()) {
    pause()
    if (mode === 'FLYING') label()
    tell('Press a direction or B to advance one step.')
  } else if (!replay() && !ended) start()
}
$('pace').onchange = () => {
  stage.focus({ preventScroll: true })
  deadline = performance.now() + 1000 / fps()
}
$('scrub').oninput = seek
$('scrub').onpointerdown = pause
on('fly', begin)
on('take', take)
on('play', play)
on('reset', begin)
on('demo', watch)
on('mine', () => {
  if (saved) setup(saved, 'REPLAY')
})
on('letters', pause)
on('ttf', () => fontDownload('Slipstream'))
on('save', () => download(tape + suffix, 'Slipstream-flight.txt'))
on('proof', async () => {
  pause()
  try {
    download(
      nameProof(flightProof(tape + suffix, await embedFont(), fps()), 'Slipstream'),
      'Slipstream-noJS.html',
      'text/html;charset=utf-8',
    )
  } catch (e) {
    tell(e.message)
  }
})
on('source', () => {
  pause()
  $('raw').open = true
  $('raw').scrollIntoView({ block: 'nearest' })
  $('stream').focus({ preventScroll: true })
  $('stream').setSelectionRange(1, tape.length)
})
$('stream').oninput = () => {
  dirty = true
  $('error').hidden = true
}
$('raw').ontoggle = () => {
  if ($('raw').open) pause()
}
on('revert', () => {
  dirty = false
  syncText()
  $('error').hidden = true
})
on('coast', () => {
  dirty = true
  $('stream').value = 'x' + 'b'.repeat(160) + suffix
  $('error').hidden = true
})
on('copy', () => copyText($('stream').value))
on('apply', () => {
  const raw = $('stream').value.trim()
  const s = raw.endsWith(suffix) ? raw.slice(0, -suffix.length) : raw
  if (!/^x[awdsqezcb]{1,384}$/.test(s)) {
    $('error').hidden = false
    $('error').textContent =
      'Use x followed by 1–384 lowercase moves. Keep the course from T through H intact or paste just the controls.'
    return
  }
  saved = s
  setup(s, 'REPLAY')
  $('player').scrollIntoView({ block: 'nearest' })
  stage.focus({ preventScroll: true })
})
if (location.hash === '#how') $('how').open = true
setup(original, 'DEMO', 0, false)
document.fonts
  .load('216px Slipstream', 'x')
  .then(() => {
    ready = true
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
    if (!reduced && !document.hidden && location.hash !== '#how') start()
    else label()
  })
  .catch(() => tell('The flight font could not load. Try desktop Chrome or Edge.'))
