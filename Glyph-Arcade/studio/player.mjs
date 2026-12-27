import { Tape, normalize } from './tape.mjs'
import { $, $$, bind, escape, fail, fitFrame, icon, fmt, slider, toast, tool, tooltip } from './ui.mjs'
import { compilerWorker, find } from './data.mjs'
const controls = ['sunvault', 'afterburn', 'crownfall']
const helpFinish = {
  w: 'Advance',
  a: 'Zoom in',
  s: 'Advance',
  d: 'Zoom out',
  q: 'Town',
  e: 'New loop',
  f: 'Advance',
  r: 'Advance',
  t: 'Advance',
}
const scenes = [0, 0, 1, 1, 2, 3]
const cueAt = (at) => (at < 348 ? 0 : at < 697 ? 1 : at < 1092 ? 2 : 3)
const editable = (e) =>
  e.target.matches(
    'input:not([type="range"]),textarea,select,video,[contenteditable="true"],[contenteditable="plaintext-only"]',
  )
const aliases = { ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd' }
const primaryText = ['Break the locks', 'Pass three rivals', 'Build a city', 'Inside the screen']
const human = (k) => k.toUpperCase()
export function keyOf(e, p) {
  const key = aliases[e.key] || e.key.toLowerCase()
  return !e.ctrlKey && !e.altKey && !e.metaKey && !e.isComposing && Object.hasOwn(p.keys, key)
    ? key
    : null
}
const modeLabels = ['Build', 'Approach', 'Siege', 'Finish', 'Victory', 'Defeat']
function gamepad(p) {
  const keys = Object.keys(p.keys)
  const tiled = keys.length >= 16
  const order =
    keys.length === 9 && [...'qweasdrft'].every((k) => keys.includes(k)) ? [...'wasdqefrt'] : keys
  return `<div class="pad ${tiled ? 'many' : ''} ${keys.length === 9 ? 'nine' : ''}">${order.map((k) => `<button type="button" class="action" data-key="${k}" aria-label="${human(k) + ' · ' + escape(p.keys[k])}"><kbd>${human(k)}</kbd>${tiled ? '' : '<span>' + escape(p.keys[k]) + '</span>'}</button>`).join('')}</div>`
}
export function createPlayer(host, opts) {
  const { project: p, requestGame, onChange, onCue, poster, onText, onHelp } = opts
  const isFeature = !!p.reader
  const tape = new Tape(p, opts.initial)
  const handler = new AbortController(),
    signal = handler.signal
  const listen = (el, event, fn, o) => el.addEventListener(event, fn, { ...o, signal })
  const rate = Math.max(1, Math.min(60, Number(p.rate) || 6))
  const auto = p.clock && Object.hasOwn(p.keys, p.clock)
  let game = null,
    loading = null,
    alive = true,
    meter,
    busy = false,
    pending = false,
    lastMeter = 0,
    meterTimer = 0
  let kind = 'pause',
    stamp = 0,
    raf,
    held = '',
    pointer = null,
    pressTime = 0,
    nextAt = 0,
    didPlay = false,
    opening = false
  let act = -1,
    phase = -1,
    stopResize = () => {},
    seen = '',
    expanding = false
  const q = (s) => $(s, host)
  const btn = (n) => q('[data-cmd="' + n + '"]')
  const click = (n, fn) => bind(host, n, fn)
  const setMode = (key, pressed) => btn(key)?.setAttribute('aria-pressed', String(pressed))
  const keySelect = (k) => q('[data-key="' + k + '"]')
  const pixel = p.bitmap ? 1 : Math.max(1, Math.min(4, Math.round(1040 / p.width)))
  const width = p.width * pixel,
    height = p.height * pixel
  host.classList.add('player')
  host.style.setProperty('--ratio', p.width + '/' + p.height)
  host.style.setProperty('--shape', String(p.width / p.height))
  host.innerHTML = `
 <div class="device">
  <div class="glass" tabindex="0" role="group" aria-label="${escape(p.title)}. Type a game key to play. Backspace rewinds.">
    ${poster ? '<img class="poster" src="' + poster + '" alt="" draggable="false">' : ''}
    <div class="game-line" dir="ltr" translate="no" spellcheck="false" hidden></div>
    <div class="loading" hidden><div class="loadcard"><div><b>Loading the font</b><span></span></div><progress max="100"></progress></div></div>
    <button class="retry" type="button" hidden>Retry font load</button>
  </div>
  <div class="transport">
    ${tool('run', 'play', 'Play the input sequence')}
    ${tool('back', 'prev', 'Undo a letter · Backspace')}
    ${tool('forth', 'next', 'Step forward')}
    <div class="seek">
       <div class="markers"></div>
       <input type="range" min="0" step="1" aria-label="Scrub the text" class="scrub">
    </div>
    <output class="readout"></output>
    ${tool('start', 'restart', 'Restart')}
    ${onText ? tool('text', 'letters', 'View text and change font') : ''}
    ${tool('full', 'expand', 'Enter fullscreen')}
  </div>
 </div>
 <div class="deck">
  <div class="deckhead">
    <div class="live"><i></i><span class="status">Keyboard</span></div>
    <strong class="keyhint"></strong>
    <div class="flex"></div>
    ${auto ? `<button data-cmd="auto" class="link clock-toggle" aria-pressed="false" title="Automatically type ${escape(p.clock)} between moves">${icon('clock', 15)} <span>Auto</span></button>` : ''}
    ${onHelp ? `<button data-cmd="help" class="link">${icon('mark', 15)} How to play</button>` : ''}
  </div>
  ${gamepad(p)}
 </div>`
  const screen = q('.game-line'),
    glass = q('.glass'),
    loadingBox = q('.loading'),
    retry = q('.retry'),
    run = btn('run'),
    scrub = q('.scrub'),
    readout = q('.readout')
  Object.assign(screen.style, { width: width + 'px', height: height + 'px', fontSize: height + 'px' })
  stopResize = fitFrame(glass, screen, width, height)
  const actions = $$('.action', host)
  function controlsFor(index, mode = 0) {
    if (!isFeature || (index === act && mode === phase)) return
    act = index
    phase = mode
    const labels = index === 3 ? helpFinish : { ...find(controls[index])?.keys }
    if (act === 2) {
      if (phase < 2) Object.assign(labels, { e: 'House', f: 'Tower', r: 'Summon' })
      else if (phase === 4) Object.assign(labels, { e: 'Enter', f: 'Wait', r: 'Wait' })
      else Object.assign(labels, { e: 'Wait', f: phase === 5 ? 'Retry' : 'Volley', r: 'Shield' })
    }
    for (const el of actions) {
      const k = el.dataset.key,
        label = labels[k] || p.keys[k]
      $('span', el).textContent = label
      el.setAttribute('aria-label', human(k) + ' · ' + label)
    }
    q('.keyhint').textContent = index === 2 ? modeLabels[phase] || 'Build a city' : primaryText[index]
    onCue?.(act, phase)
  }
  // The only optional readback in the arcade is to label the controls
  // for off-route play. It cannot modify the text or the game screen.
  function readLabels() {
    clearTimeout(meterTimer)
    if (!isFeature || !game || !alive) return
    if (tape.onRoute) {
      controlsFor(cueAt(tape.at), tape.at >= 1082 ? 4 : tape.at >= 859 ? 2 : tape.at >= 839 ? 1 : 0)
      return
    }
    if (!configurable || busy) {
      pending = true
      return
    }
    const left = lastMeter + 110 - performance.now()
    if (left > 0) {
      meterTimer = setTimeout(readLabels, left)
      return
    }
    try {
      const initial = !meter
      if (initial) {
        meter = compilerWorker()
        meter.onmessage = ({ data }) => {
          busy = false
          if (
            data.state &&
            !tape.onRoute &&
            (data.ticket === tape.text ||
              (tape.text.startsWith(data.ticket) && tape.text.length - data.ticket.length < 12))
          )
            controlsFor(scenes[data.state[0]] ?? 0, data.state[0] === 4 ? data.state[37] : 0)
          if (pending) {
            pending = false
            readLabels()
          }
        }
        meter.onerror = () => {
          configurable = false
          meter?.terminate()
          meter = null
        }
      }
      busy = true
      lastMeter = performance.now()
      meter.postMessage({
        ticket: tape.text,
        type: 'meter',
        text: tape.text,
        ...(initial ? { bytes: game.bytes, maps: p.reader } : {}),
      })
    } catch {
      configurable = false
    }
  }
  let configurable = true
  function paint(force = false) {
    if (!alive) return
    const text = tape.text
    if (force || seen !== text) {
      seen = text
      screen.textContent = text
      if (isFeature) readLabels()
      slider(scrub, tape.at, tape.length)
      scrub.setAttribute('aria-valuetext', text.length + ' letters')
      readout.textContent = fmt(text.length) + ' / ' + fmt(tape.length + 1)
      q('.markers').innerHTML =
        isFeature && tape.line === tape.example
          ? [348, 697, 1092].map((n) => '<i style="left:' + (100 * n) / tape.length + '%"></i>').join('')
          : ''
      btn('back').disabled = tape.at === 0
      btn('forth').disabled = tape.at === tape.length
      onChange?.(text, tape)
    }
    if (opening) return
    const word =
      kind === 'run'
        ? 'Replaying'
        : kind === 'auto'
          ? 'Auto'
          : kind === 'hold' || didPlay
            ? 'Playing'
            : game
              ? 'Ready'
              : 'Keyboard'
    if (q('.status').textContent !== word) q('.status').textContent = word
    q('.live').classList.toggle('playing', kind !== 'pause')
  }
  function points(value) {
    const progress = Math.round(value * 100)
    $('span', loadingBox).textContent = progress + '%'
    $('progress', loadingBox).value = progress
  }
  function ensure() {
    if (game) return Promise.resolve(game)
    if (loading) return loading
    opening = true
    retry.hidden = true
    loadingBox.hidden = false
    points(0)
    loading = Promise.resolve()
      .then(() => requestGame(points))
      .then((g) => {
        if (!alive) return g
        game = g
        screen.style.fontFamily = g.family
        screen.hidden = false
        q('.poster')?.remove()
        opening = false
        paint(true)
        return g
      })
      .catch((e) => {
        retry.hidden = false
        loading = null
        opening = false
        pause()
        throw e
      })
      .finally(() => (loadingBox.hidden = true))
    return loading
  }
  const wake = () => {
    ensure().catch(fail)
  }
  retry.onclick = wake
  function changeKind(to) {
    if (to !== kind) {
      kind = to
      const pauseIcon = to === 'run' || to === 'auto'
      run.innerHTML = icon(pauseIcon ? 'pause' : 'play')
      tooltip(
        run,
        pauseIcon ? 'Pause' : tape.at === tape.length ? 'Replay this run' : 'Play the input sequence',
      )
      setMode('auto', kind === 'auto')
      if (auto) $('span', btn('auto')).textContent = kind === 'auto' ? 'Stop auto' : 'Auto'
      paint()
    }
  }
  function pause() {
    release()
    cancelAnimationFrame(raf)
    didPlay = false
    changeKind('pause')
  }
  function play() {
    if (kind === 'run' || kind === 'auto') {
      pause()
      return
    }
    pause()
    if (!tape.length) {
      toast('Press a key to record your first step.')
      return
    }
    tape.startReplay()
    paint(true)
    changeKind('run')
    ensure()
      .then(() => {
        if (!alive || kind !== 'run') return
        stamp = performance.now() - (tape.at * 1000) / rate
        raf = requestAnimationFrame(loop)
      })
      .catch(fail)
  }
  function autoRun() {
    if (!auto) return
    if (kind === 'auto') {
      pause()
      return
    }
    pause()
    changeKind('auto')
    ensure()
      .then(() => {
        if (!alive || kind !== 'auto') return
        stamp = performance.now()
        raf = requestAnimationFrame(loop)
      })
      .catch(fail)
  }
  function type(k) {
    try {
      tape.type(k)
      didPlay = true
      paint()
      return true
    } catch (e) {
      pause()
      fail(e)
      return false
    }
  }
  function loop(now) {
    if (!alive || kind === 'pause') return
    if (kind === 'run') {
      tape.seek(Math.max(tape.at, Math.floor(((now - stamp) * rate) / 1000)))
      paint()
      if (tape.at >= tape.length) {
        pause()
        return
      }
    } else if (kind === 'auto') {
      if (now - stamp >= 1000 / rate) {
        stamp = Math.max(stamp + 1000 / rate, now - 5)
        if (!type(held || p.clock)) return
      }
    } else if (kind === 'hold' && held && now >= nextAt) {
      nextAt = now + 1000 / Math.min(24, rate)
      if (!type(held)) return
    }
    raf = requestAnimationFrame(loop)
  }
  function release() {
    if (held) keySelect(held)?.classList.remove('down')
    held = ''
    pointer = null
    if (kind === 'hold') {
      cancelAnimationFrame(raf)
      changeKind('pause')
    }
  }
  function press(k, id = null) {
    if (!alive || !Object.hasOwn(p.keys, k)) return
    if (kind !== 'auto') pause()
    else release()
    held = k
    pointer = id
    pressTime = performance.now()
    keySelect(k)?.classList.add('down')
    wake()
    if (!type(k)) return
    if (kind === 'auto') {
      stamp = pressTime
      return
    }
    if (p.id === 'relay' || p.id === 'clash' || p.id === 'pip') return
    changeKind('hold')
    nextAt = pressTime + (p.bitmap ? 165 : 330)
    if (game) raf = requestAnimationFrame(loop)
    else
      ensure()
        .then(() => {
          if (alive && held === k && kind === 'hold') raf = requestAnimationFrame(loop)
        })
        .catch(() => {})
  }
  function seek(n) {
    pause()
    tape.seek(n)
    paint(true)
    wake()
  }
  function jump(n) {
    pause()
    tape.jump(n)
    paint(true)
    wake()
  }
  function load(text, line) {
    pause()
    tape.load(normalize(p, text), line)
    paint(true)
    wake()
  }
  function restore() {
    pause()
    tape.restore()
    paint(true)
    wake()
  }
  function demo() {
    jump(0)
    play()
  }
  function focus() {
    glass.focus({ preventScroll: true })
  }
  function allowed() {
    return alive && !document.querySelector('dialog[open]') && (!opts.active || opts.active())
  }

  function fullUI(b) {
    host.classList.toggle('expanded', b)
    document.documentElement.classList.toggle('immersive', b)
    btn('full').innerHTML = icon(b ? 'shrink' : 'expand')
    tooltip(btn('full'), b ? 'Leave fullscreen' : 'Enter fullscreen')
    if (b) {
      wake()
      focus()
    }
  }
  async function full(forceOff = false) {
    if (expanding) return
    expanding = true
    try {
      const b = host.classList.contains('expanded')
      if (document.fullscreenElement === host) await document.exitFullscreen()
      else if (b || forceOff) fullUI(false)
      else {
        fullUI(true)
        try {
          await host.requestFullscreen({ navigationUI: 'hide' })
        } catch {
          /* CSS fullscreen also works on phones. */
        }
      }
    } finally {
      expanding = false
    }
  }
  listen(document, 'fullscreenchange', () => fullUI(document.fullscreenElement === host))
  function leaveFull() {
    if (host.classList.contains('expanded')) return full(true)
    return Promise.resolve()
  }
  listen(window, 'keydown', (e) => {
    if (!allowed() || e.defaultPrevented || editable(e) || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape') {
      pause()
      leaveFull()
      return
    }
    if (e.target === scrub && /^Arrow|^Home|^End/.test(e.key)) return
    if (e.key === 'Backspace') {
      e.preventDefault()
      seek(tape.at + (e.shiftKey ? 1 : -1))
      return
    }
    const k = keyOf(e, p)
    if (k) {
      e.preventDefault()
      if (!e.repeat) press(k)
    } else if (e.key === ' ' && !e.target.closest('button,a,input,summary')) {
      e.preventDefault()
      if (!e.repeat) play()
    }
  })
  listen(window, 'keyup', (e) => {
    if (held && (aliases[e.key] || e.key.toLowerCase()) === held) release()
  })
  listen(window, 'blur', pause)
  listen(document, 'visibilitychange', () => {
    if (document.hidden) pause()
  })
  for (const b of actions) {
    const k = b.dataset.key
    listen(b, 'pointerdown', (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      focus()
      press(k, e.pointerId)
    })
    const off = (e) => {
      if (e.pointerId === pointer) release()
    }
    for (const ev of ['lostpointercapture', 'pointerup', 'pointercancel']) listen(b, ev, off)
    listen(b, 'contextmenu', (e) => e.preventDefault())
    listen(b, 'click', (e) => {
      if (e.detail === 0) {
        press(k)
        release()
      }
    })
  }
  click('run', play)
  click('auto', autoRun)
  click('start', () => {
    pause()
    tape.seek(0)
    paint(true)
    wake()
    focus()
  })
  click('back', () => {
    seek(tape.at - 1)
    focus()
  })
  click('forth', () => {
    seek(tape.at + 1)
    focus()
  })
  click('full', () => full().catch(fail))
  for (const [id, cb] of [
    ['text', onText],
    ['help', onHelp],
  ])
    if (cb)
      click(id, () => {
        pause()
        leaveFull()
          .then(() => cb(tape.text, act))
          .catch(fail)
      })
  listen(scrub, 'input', () => seek(scrub.valueAsNumber))
  listen(glass, 'click', (e) => {
    if (e.target === retry) return
    focus()
    if (!game) wake()
    else if (['run', 'auto'].includes(kind)) pause()
  })
  listen(glass, 'dblclick', () => full().catch(fail))
  if (isFeature) controlsFor(cueAt(tape.at))
  paint(true)
  if (opts.eager) wake()
  return {
    tape,
    glass,
    screen,
    focus,
    pause,
    play,
    autoRun,
    press,
    release,
    seek,
    jump,
    demo,
    load,
    restore,
    ensure,
    full,
    leaveFull,
    step(k) {
      press(k)
      release()
    },
    get game() {
      return game
    },
    get mode() {
      return kind
    },
    get chapter() {
      return act
    },
    destroy() {
      alive = false
      pause()
      stopResize()
      clearTimeout(meterTimer)
      meter?.terminate()
      if (host.classList.contains('expanded')) {
        fullUI(false)
        if (document.fullscreenElement === host) document.exitFullscreen().catch(() => {})
      }
      handler.abort()
      host.replaceChildren()
      host.classList.remove('player')
    },
  }
}
