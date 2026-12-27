import { config, feature, loadGame, cover, soundSource, objectURL } from './data.mjs'
import { $, bind, clock, escape, fail, fitFrame, icon, modal, slider, tool, tooltip } from './ui.mjs'
import { projection } from './projection.mjs'
import { movieText } from './tape.mjs'
import { keyOf } from './player.mjs'
import reveal from '../movie2/movie.css'
import proofCSS from './proof.css'
const duration = 50
const stageStyles =
  proofCSS +
  '\n' +
  reveal.replace(/@font-face\s*\{[^}]*\}\s*/g, '').replace(/\bbody\b/g, '.projecting') +
  '.projecting{position:absolute;left:0;top:0;text-align:left;transform-origin:0 0;letter-spacing:0}'
// This is the same stage that produced the captures for the MP4.
// Live mode contains one game text node and an audio clock. It never loads the video.
export function theater({ mode = 'live', take, proof, start = 0 }) {
  const live = mode === 'live'
  let ready = false,
    dead = false,
    paused = false,
    handle,
    url = null,
    last = -1,
    projectionAPI,
    ro
  let seekTime = start,
    manual = false,
    origin = 0
  const abort = new AbortController()
  const cleanup = () => {
    if (dead) return
    dead = true
    abort.abort()
    media?.pause()
    cancelAnimationFrame(handle)
    if (media) {
      media.removeAttribute('src')
      media.load()
    }
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
    ro?.disconnect()
  }
  const d = modal(
    `<div class="cinema">
  <div class="cinema-top">
    <span class="mono"><i></i>${live ? 'Live font' : 'Film'}<b>/</b>Recursor II</span>
    <button class="ico" data-dismiss aria-label="Close trailer">${icon('cross', 24)}</button>
  </div>
  <div class="moviebox">
   <div class="surface"></div>
   <div class="cinema-loading"><img alt="" src="${cover('recursorii')}">
     <div class="loadcard"><div><b>${live ? 'Loading the font' : 'Opening the film'}</b><span></span></div><progress max="100"></progress></div>
   </div>
   <div class="cinema-summary" hidden>
     <h2>Try the last letter.</h2>
     <div><button class="btn accent" data-cmd="switch">${icon('letters')} Change the font</button><button class="btn light" data-cmd="replay">${icon('restart')} Replay</button></div>
   </div>
  </div>
  <div class="cinema-bar">
     ${tool('play', 'pause', 'Pause')}
     <input class="scrub" type="range" min="0" max="50" step="0.001" aria-label="Trailer position">
     <span class="chrono">00:00 / 00:50</span>
     ${tool('sound', 'sound', 'Mute')}
     ${tool('full', 'expand', 'Fullscreen')}
     <button class="btn accent grab" data-cmd="grab">${icon('game', 22)} Take over</button>
  </div>
 </div>`,
    'theater',
    cleanup,
  )
  const q = (s) => $(s, d),
    box = q('.moviebox'),
    curtain = q('.cinema-loading'),
    surface = q('.surface'),
    bar = q('.scrub')
  const media = document.createElement(live ? 'audio' : 'video')
  media.preload = 'auto'
  media.playsInline = true
  media.muted = false
  if (!live) {
    media.poster = cover('recursorii')
    surface.append(media)
  }
  // Blob URLs keep precise seeking available even on a static server
  // that does not implement byte ranges. Download only the chosen medium.
  async function materialize() {
    if (live && !config.sound) {
      manual = true
      return
    }
    if (config.offline) url = live ? soundSource() : objectURL('film', 'video/mp4')
    else {
      const r = await fetch(live ? config.sound : config.film, { signal: abort.signal })
      if (!r.ok) throw Error('The media could not be loaded.')
      const type = live ? 'audio/mp4' : 'video/mp4'
      const parts = []
      if (!r.body) parts.push(await r.arrayBuffer())
      else {
        const reader = r.body.getReader()
        let total = 0
        const n = Number(r.headers.get('content-length'))
        for (;;) {
          const item = await reader.read()
          if (item.done) break
          total += item.value.length
          if (!live && n) {
            const progress = Math.round((100 * total) / n)
            $('progress', curtain).value = progress
            $('span', curtain).textContent = progress + '%'
          }
          parts.push(item.value)
        }
      }
      if (dead) return
      url = URL.createObjectURL(new Blob(parts, { type }))
    }
    if (!dead) media.src = url
  }
  const getTime = () =>
    !ready || paused
      ? seekTime
      : manual
        ? Math.min(50, (performance.now() - origin) / 1000)
        : media.currentTime
  const playBtn = bind(d, 'play', toggle),
    speaker = bind(d, 'sound', () => {
      if (manual) return
      media.muted = !media.muted
      speaker.innerHTML = icon(media.muted ? 'mute' : 'sound')
      tooltip(speaker, media.muted ? 'Unmute' : 'Mute')
    })
  function chrome() {
    const atEnd = getTime() >= duration - 0.009
    playBtn.innerHTML = icon(atEnd ? 'restart' : paused ? 'play' : 'pause')
    tooltip(playBtn, atEnd ? 'Replay' : paused ? 'Play' : 'Pause')
    q('.cinema-summary').hidden = !atEnd
    d.classList.toggle('paused', paused)
  }
  function render() {
    if (dead || !ready) return
    const t = getTime(),
      f = Math.min(2999, Math.floor(t * 60 + 0.0001))
    if (f !== last || t === duration) {
      if (live && (f >= 2280 || Math.floor(last / 2) !== Math.floor(f / 2))) projectionAPI.frame(f)
      last = f
      slider(bar, t, duration)
      q('.chrono').textContent = clock(t) + ' / 00:50'
    }
  }
  function loop() {
    if (dead || !ready) return
    render()
    if (getTime() >= duration - 0.004 || media.ended) {
      pause()
      seek(duration)
      return
    }
    if (!paused) handle = requestAnimationFrame(loop)
  }
  function pause() {
    seekTime = getTime()
    paused = true
    cancelAnimationFrame(handle)
    media.pause()
    render()
    chrome()
  }
  function seek(n) {
    const t = Math.max(0, Math.min(n, duration))
    seekTime = t
    origin = performance.now() - t * 1000
    if (ready && !manual) media.currentTime = t
    render()
    chrome()
  }
  function play() {
    if (dead) return
    cancelAnimationFrame(handle)
    if (getTime() >= duration - 0.01) seek(0)
    paused = false
    origin = performance.now() - seekTime * 1000
    chrome()
    if (ready) {
      if (!manual)
        media.play().catch((e) => {
          if (dead || paused || e.name === 'AbortError') return
          if (live && e.name === 'NotSupportedError') silent()
          else pause()
        })
      handle = requestAnimationFrame(loop)
    }
  }
  function silent() {
    if (!live) return
    seekTime = getTime()
    manual = true
    speaker.disabled = true
    speaker.innerHTML = icon('mute')
    speaker.title = 'Audio unavailable'
    if (!paused) play()
  }
  function toggle() {
    if (paused) play()
    else pause()
  }
  function exitWith(cb, key) {
    const t = getTime()
    const text = movieText(feature.demo, Math.floor(t * 60 + 0.0001) / 60)
    pause()
    cleanup()
    d.close()
    cb(text, key)
  }
  q('.cinema-summary').onclick = (e) => e.stopPropagation()
  bar.oninput = () => {
    const t = bar.valueAsNumber
    pause()
    seek(t)
  }
  bind(d, 'grab', () => exitWith(take))
  bind(d, 'switch', () => exitWith(proof))
  bind(d, 'replay', () => {
    seek(0)
    play()
  })
  bind(d, 'full', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await d.querySelector('.cinema').requestFullscreen()
    } catch {
      d.classList.toggle('fill')
    }
  })
  box.onclick = () => {
    if (ready) toggle()
  }
  d.addEventListener('keydown', (e) => {
    if (e.target.closest('input') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    if (e.key === ' ') {
      e.preventDefault()
      toggle()
      return
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      pause()
      seek(getTime() + (e.key === 'ArrowLeft' ? -1 : 1) / 30)
      return
    }
    const k = keyOf(e, feature)
    if (k && !e.repeat) {
      e.preventDefault()
      exitWith(take, k)
    }
  })
  media.onended = () => {
    if (!dead) {
      pause()
      seek(50)
    }
  }
  const readyToPlay = () => {
    if (dead || ready) return
    ready = true
    curtain.hidden = true
    seek(seekTime)
    render()
    if (!paused) play()
  }
  function broken(e) {
    if (dead) return
    paused = true
    chrome()
    curtain.hidden = false
    $('.loadcard', curtain).innerHTML =
      `<b>${escape(e.message || e)}</b><button class="btn light">${live && config.film ? 'Watch the film' : 'Close'}</button>`
    $('button', curtain).onclick = () => {
      d.close()
      if (live && config.film) theater({ mode: 'film', take, proof, start: getTime() })
    }
  }
  if (!live) {
    media.onloadeddata = readyToPlay
    media.onerror = () => {
      if (!dead) broken('The film could not be loaded.')
    }
    materialize().catch(broken)
  } else {
    media.onerror = () => {
      if (!dead) silent()
    }
    Promise.all([
      loadGame(feature.id, (n) => {
        $('progress', curtain).value = n * 100
        $('span', curtain).textContent = Math.round(n * 100) + '%'
      }),
      materialize().catch(() => {
        if (!dead) silent()
      }),
      document.fonts.load('700 40px "Space Grotesk"'),
      document.fonts.load('500 25px "IBM Plex Mono"'),
    ])
      .then(async ([g]) => {
        if (dead) return
        const shadow = surface.attachShadow({ mode: 'open' })
        shadow.innerHTML = '<style>' + stageStyles + '</style><div class="projecting"></div>'
        const root = $('.projecting', shadow)
        ro = new ResizeObserver(() => {
          root.style.transform = 'scale(' + surface.clientWidth / 1920 + ')'
        })
        root.style.transform = 'scale(' + surface.clientWidth / 1920 + ')'
        ro.observe(surface)
        projectionAPI = projection(root, feature.demo, g.family)
        await projectionAPI.ready
        readyToPlay()
      })
      .catch(broken)
  }
  return d
}
