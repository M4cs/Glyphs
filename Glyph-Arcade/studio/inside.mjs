// A detachable loupe for Recursor II. HarfBuzz shapes the actual input.
// The only artwork in this dialog is read from that typeface's sbix strike.
import { imageReader } from '../glyph/source.mjs'
import { compilerWorker, feature, loadGame } from './data.mjs'
import {
  $,
  $$,
  bind,
  clamp,
  escape,
  exitButton,
  fitFrame,
  fmt,
  icon,
  modal,
  slider,
  tool,
} from './ui.mjs'

const chapters = [
  ['Sun Vault', 17],
  ['Afterburn', 451],
  ['Crownfall', 963],
  ['Recursion', 1141],
]
const zero = (n) => String(n).padStart(2, '0')
const colors = ['#ffad7d', '#76e8ed', '#fcd968', '#b7acff', '#fe98df', '#b0ed7e', '#ff8061']
export function lookInside({ text = feature.demo.slice(0, 17), history, apply } = {}) {
  const p = feature
  let line = history?.startsWith(text) ? history : p.demo.startsWith(text) ? p.demo : text
  const original = line,
    origin = text.length
  let at = origin,
    dead = false,
    initialized = false,
    worker,
    pixels,
    dispose,
    section = '',
    grouped = [],
    raf
  let next = 0,
    shown = 0,
    busy = false,
    requested = null
  let urls = new Map(),
    tiles = false,
    spread = 0
  const presets = [...chapters]
  if (line !== p.demo || !presets.some(([, i]) => i === origin)) presets.unshift(['Your frame', origin])
  const d = modal(
    `<div class="inside">
   <div class="is-head"><div class="eyebrow"><i></i> Recursor II.ttf</div>${exitButton}</div>
   <div class="is-top">
     <h2>Inside the font</h2>
     <div class="filters" role="group" aria-label="Pick a scene">${presets.map(([name], i) => `<button data-focus="${i}" aria-pressed="false">${name}</button>`).join('')}</div>
   </div>
   <div class="is-face">
    <div class="is-view">
      <div class="is-window"><div class="is-stage"></div>
        <div class="is-notice" role="status">Opening the font…</div>
      </div>
      <div class="is-tools">
        <button data-cmd="stack" class="is-endpoint">Together</button>
        <input class="scrub depth" type="range" min="0" max="100" value="0" aria-label="Separate the layers">
        <button data-cmd="spread" class="is-endpoint">Apart</button>
        <button data-cmd="tiles" class="is-tiles" aria-pressed="false">${icon('grid', 16)} Glyph edges</button>
      </div>
    </div>
    <div class="is-panel">
     <div class="is-groups"><div class="is-count"><b>Layers</b><span class="mono">Glyphs</span></div><div class="is-list"></div></div>
     <div class="is-caption"></div>
    </div>
   </div>
   <div class="is-transport">
    <div class="is-frame">
     ${tool('prev', 'prev', 'One letter back')}${tool('next', 'next', 'One letter forward')}
     <input class="scrub position" type="range" min="0" max="1" aria-label="Frame in the line">
     <output class="mono"></output>
    </div>
    <button class="btn dark sm" data-cmd="apply">${icon('game', 20)} Play this frame</button>
   </div>
   <div class="is-detail">
     <div class="is-foot"><h3>Glyphs in this frame</h3><span class="mono"></span></div>
     <p>These are the actual PNG and JPEG pieces in the font. Select a layer to isolate it. Choose a glyph to see its size and position.</p>
     <div class="is-bits"></div>
   </div>
 </div>`,
    'cutaway',
    () => {
      dead = true
      cancelAnimationFrame(raf)
      worker?.terminate()
      dispose?.()
      for (const u of urls.values()) URL.revokeObjectURL(u)
    },
  )
  const q = (s) => $(s, d),
    buttons = $$('[data-focus]', d)
  const stage = q('.is-stage'),
    depth = q('.depth'),
    bar = q('.position'),
    card = q('.is-caption'),
    list = q('.is-list'),
    strip = q('.is-bits')
  const signal = q('.is-notice')
  const command = (k, fn) => bind(d, k, fn)
  dispose = fitFrame(q('.is-window'), stage, 1120, 630)
  const titleFor = () => line.slice(0, at)
  command('apply', () => {
    const current = titleFor()
    d.close()
    if (apply) apply(current, line)
    else location.hash = 'play/' + p.id + '/' + current
  })
  function indicate() {
    slider(bar, at - 1, line.length - 1)
    q('output').textContent = fmt(at) + ' / ' + fmt(line.length)
    q('[data-cmd=prev]').disabled = at <= 1
    q('[data-cmd=next]').disabled = at >= line.length
    for (const [i, b] of buttons.entries()) {
      const [name, n] = presets[i]
      b.setAttribute(
        'aria-pressed',
        at === n && (name === 'Your frame' ? line === original : line === p.demo),
      )
    }
  }
  function separate(n) {
    spread = n
    const selected = !!section
    const a = selected ? 0 : n / 100
    slider(depth, n, 100)
    stage.style.setProperty('--line', Math.min(a * 3.4, 1))
    const views = $$('.is-plane', stage)
    for (const [i, el] of views.entries()) {
      const v = i / Math.max(1, views.length - 1) - 0.5
      el.style.transform = `translate(${a * v * 636}px,${a * (9 - v * 97)}px) matrix(${1 - 0.46 * a},${0.172 * a},0,${1 - 0.24 * a},0,0)`
      el.hidden = selected && section !== grouped[i].name
    }
  }
  function tween(to) {
    cancelAnimationFrame(raf)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return separate(to)
    const start = performance.now(),
      from = spread
    function step(now) {
      if (dead) return
      const v = clamp((now - start) / 650, 0, 1)
      separate(from + (to - from) * (v * v * (3 - 2 * v)))
      if (v < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }
  function setTiles() {
    stage.classList.toggle('tiles', tiles)
    q('[data-cmd=tiles]').setAttribute('aria-pressed', String(tiles))
  }
  function swatch(bitmap) {
    const img = new Image()
    img.alt = ''
    img.draggable = false
    img.src = urls.get(bitmap.id)
    return img
  }
  function select(label = '') {
    section = label
    const chosen = grouped.find((g) => g.name === section)
    if (!chosen) section = ''
    for (const [i, b] of $$('button', list).entries())
      b.setAttribute('aria-pressed', i === 0 ? !section : grouped[i - 1].name === section)
    separate(spread)
    const layers = (chosen ? [chosen] : grouped).flatMap((g) => g.items)
    const unique = new Set(layers.map((o) => o.id)).size
    const clear = () => {
      card.innerHTML = `<b>${chosen ? escape(chosen.name) : fmt(unique) + ' distinct glyphs'}</b><p>${chosen ? 'Select another layer or choose All layers to put the frame back together.' : 'The font can place one glyph more than once. Select a layer to see just those pieces.'}</p>`
    }
    clear()
    q('.is-foot h3').textContent = chosen ? chosen.name : 'Glyphs in this frame'
    q('.is-foot span').textContent = unique + ' distinct · ' + layers.length + ' placements'
    strip.replaceChildren()
    for (const item of layers) {
      const b = document.createElement('button')
      const img = swatch(item)
      const span = document.createElement('span')
      span.textContent = '#' + item.id
      b.title = `Glyph ${item.id} at (${item.x}, ${item.y})`
      b.append(img, span)
      b.onclick = () => {
        for (const x of $$('button', strip)) x.setAttribute('aria-pressed', String(x === b))
        const bytes = pixels(item.id)
        const description = `${bytes[0] === 137 ? 'PNG' : 'JPEG'} · ${img.naturalWidth} × ${img.naturalHeight} px · ${fmt(bytes.length)} B`
        card.innerHTML = `<b>Glyph #${item.id}</b><p>${description}<br>X ${item.x} &nbsp; Y ${item.y} &nbsp; / &nbsp; ${escape(item.group)}</p>`
        q('.is-foot span').textContent = `#${item.id} · ${description} · (${item.x}, ${item.y})`
        for (const el of $$('.is-plane img', stage)) el.classList.toggle('picked', el === item.node)
      }
      strip.append(b)
    }
    for (const e of $$('.is-plane img.picked', stage)) e.classList.remove('picked')
  }

  function show(layers) {
    const needed = new Set(layers.map((i) => i.id))
    for (const [id, url] of urls)
      if (!needed.has(id)) {
        URL.revokeObjectURL(url)
        urls.delete(id)
      }
    grouped = []
    stage.replaceChildren()
    for (const item of layers) {
      const { id, x, y, group } = item
      if (!urls.has(id)) {
        const data = pixels(id)
        urls.set(
          id,
          URL.createObjectURL(new Blob([data], { type: data[0] === 137 ? 'image/png' : 'image/jpeg' })),
        )
      }
      let g = grouped.at(-1)
      if (!g || g.group !== group) {
        const count = grouped.filter((l) => l.group === group).length
        const name = group + (count ? ' ' + (count + 1) : '')
        const el = document.createElement('div')
        el.className = 'is-plane'
        const color = colors[grouped.length % colors.length]
        el.style.setProperty('--tone', color)
        el.innerHTML = `<div></div><span>${zero(grouped.length + 1)}</span>`
        stage.append(el)
        g = { group, name, el, items: [], color }
        grouped.push(g)
      }
      const img = swatch(item)
      img.style.left = x + 'px'
      img.style.top = y + 'px'
      g.el.firstElementChild.append(img)
      item.node = img
      g.items.push(item)
    }
    list.replaceChildren()
    for (const [i, g] of [null, ...grouped].entries()) {
      const row = document.createElement('button')
      row.style.setProperty('--tone', g?.color || '#ffffff')
      row.innerHTML = `<i>${g ? zero(i) : icon('layers', 15)}</i><strong>${g ? escape(g.name) : 'All layers'}</strong><span>${g ? g.items.length : layers.length}</span>`
      row.onclick = () => {
        select(g && g.name !== section ? g.name : '')
      }
      list.append(row)
    }
    select(section)
    if (!shown) tween(100)
    shown++
    signal.hidden = true
  }
  function error(reason) {
    if (dead) return
    signal.hidden = false
    signal.textContent = reason.message || String(reason)
  }
  function flush() {
    if (!worker || busy || !requested || dead) return
    const request = requested
    requested = null
    busy = true
    worker.postMessage(request)
  }
  function redraw() {
    indicate()
    if (!initialized) return
    requested = { type: 'meter', text: titleFor(), ticket: ++next, detail: true }
    flush()
  }
  function go(n) {
    at = clamp(n, 1, line.length)
    redraw()
  }
  for (const [i, b] of buttons.entries())
    b.onclick = () => {
      section = ''
      line = presets[i][0] === 'Your frame' ? original : p.demo
      go(presets[i][1])
    }
  command('prev', () => go(at - 1))
  command('next', () => go(at + 1))
  command('stack', () => {
    if (section) select()
    tween(0)
  })
  command('spread', () => {
    if (section) select()
    tween(100)
  })
  command('tiles', () => {
    tiles = !tiles
    setTiles()
  })
  bar.oninput = () => go(bar.valueAsNumber + 1)
  depth.oninput = () => {
    cancelAnimationFrame(raf)
    if (section) select()
    separate(depth.valueAsNumber)
  }
  d.addEventListener('keydown', (e) => {
    if (e.target.matches('input') || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      go(at + (e.key === 'ArrowRight' ? 1 : -1))
    }
  })
  indicate()
  loadGame(p.id, (f) => (signal.textContent = 'Opening the font… ' + Math.round(f * 100) + '%'))
    .then((g) => {
      if (dead) return
      pixels = imageReader(g.bytes)
      worker = compilerWorker()
      worker.onmessage = ({ data }) => {
        if (dead) return
        busy = false
        if (data.ticket === next) {
          if (data.error) error(data.error)
          else
            try {
              show(data.layers)
            } catch (e) {
              error(e)
            }
        }
        flush()
      }
      worker.onerror = () => error('This browser could not open the font inspector.')
      signal.textContent = 'Reading the glyphs…'
      initialized = true
      requested = {
        type: 'meter',
        text: titleFor(),
        ticket: ++next,
        detail: true,
        bytes: g.bytes,
        maps: p.reader,
      }
      flush()
    })
    .catch(error)
  return d
}
