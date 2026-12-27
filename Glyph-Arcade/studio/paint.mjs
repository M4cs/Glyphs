import { $, $$, bind, escape, icon, tool, copy, toast, clamp, modal, exitButton, fmt } from './ui.mjs'
import { generateRuins } from '../games/ruins.mjs'
const label = (value, title = value) => `<option value="${escape(value)}">${escape(title)}</option>`
export function options(list) {
  return list.map((v) => label(v)).join('')
}
export function assetName(name, p) {
  if (
    !/^[A-Za-z_]\w{0,47}$/.test(name) ||
    ['__proto__', 'constructor', 'prototype', 'key', 'var', 'table', 'tick', 'draw'].includes(name)
  )
    return 'Use letters, numbers and underscores. Start with a letter.'
  if (['sprites', 'maps', 'images', 'banks'].some((k) => Object.hasOwn(p[k] || {}, name)))
    return 'That name is already in use.'
  return ''
}
function dialogAsset(p, map, onCreate, tw = 8, th = 8) {
  const d = modal(
    `<form class="pane create-asset">
 <div class="modalhead"><h2>New ${map ? 'map' : 'sprite'}</h2>${exitButton.replace('class=', 'type="button" class=')}</div>
 <label>Asset name<input class="field" name="name" required placeholder="${map ? 'garden' : 'pilot'}" autocomplete="off"></label>
 <div class="two-fields">
    <label>${map ? 'Columns' : 'Width'}<input type="number" name="w" min="1" max="${map ? 128 : 256}" class="field" value="16" required></label>
    <label>${map ? 'Rows' : 'Height'}<input type="number" name="h" min="1" max="${map ? 128 : 256}" class="field" value="${map ? 10 : 16}" required></label>
 </div>
 ${
   map
     ? `<div class="two-fields"><label>Tile width<input type="number" name="tw" min="1" max="128" value="${tw}" required class="field"></label>
 <label>Tile height<input type="number" name="th" min="1" max="128" value="${th}" required class="field"></label></div>`
     : ''
 }
 <p class="notice" role="alert"></p>
 <button class="btn accent" type="submit">Create ${map ? 'map' : 'sprite'}</button>
 </form>`,
    'small-modal',
  )
  $('form', d).onsubmit = (e) => {
    e.preventDefault()
    const { name, w, h, tw, th } = Object.fromEntries(new FormData(e.currentTarget))
    const err =
      assetName(name, p) ||
      (map && (w * h > 4096 || w * h * tw * th > 2304000)
        ? 'Use up to 4,096 cells and 2,304,000 pixels.'
        : '')
    if (err) {
      $('.notice', d).textContent = err
      return
    }
    const rows = Array.from({ length: Number(h) }, () => (map ? '-' : '.').repeat(w))
    const item = map ? { tw: +tw, th: +th, solid: '#', tiles: { '-': '.', '#': '.' }, rows } : rows
    d.close()
    onCreate(name, item)
  }
}
function cssHex(col) {
  return typeof col === 'string' && /^#[\da-f]{6}([\da-f]{2})?$/i.test(col) ? col : '#ff00ff'
}
function swatch(p, key) {
  if (key === '.') return null
  const n = Number.parseInt(cssHex(p.palette?.[key]).slice(1).padEnd(8, 'f'), 16)
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
}
function paintPixels(p, canvas, rows) {
  const w = rows[0].length,
    h = rows.length
  if (w > 4096 || h > 4096 || w * h > 3000000) return false
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d'),
    data = c.createImageData(w, h)
  const mark = new Map()
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const key = rows[j][i]
      if (key === '.') {
        continue
      }
      if (!mark.has(key)) mark.set(key, swatch(p, key))
      const ink = mark.get(key)
      if (ink) data.data.set(ink, (j * w + i) * 4)
    }
  c.putImageData(data, 0, 0)
  return true
}
function firstUnused(colors) {
  for (const k of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')
    if (!Object.hasOwn(colors, k)) return k
  for (let i = 0x391; i < 0xd700; i++) {
    const s = String.fromCharCode(i)
    if (!Object.hasOwn(colors, s)) return s
  }
  throw Error('No unused palette entries')
}
function line(a, b, put) {
  const d = Math.max(1, Math.abs(a.x - b.x), Math.abs(a.y - b.y))
  for (let i = 0; i <= d; i++)
    put(Math.round(a.x + ((b.x - a.x) * i) / d), Math.round(a.y + ((b.y - a.y) * i) / d))
}
export function paintPanel(host, p, dirty, memory, map = false) {
  const type = map ? 'maps' : 'sprites',
    title = map ? 'map' : 'sprite'
  let release = () => {}
  const bank = () => p[type] || {}
  const create = () =>
    dialogAsset(
      p,
      map,
      (key, asset) => {
        p[type] ??= {}
        p[type][key] = asset
        memory[type] = key
        if (!map && (!p.palette || !Object.keys(p.palette).length))
          p.palette = { v: '#ff5628', b: '#252445', y: '#ffc842', f: '#fffaf0' }
        dirty()
        render()
      },
      Object.values(p.maps || {})[0]?.tw,
      Object.values(p.maps || {})[0]?.th,
    )
  function render() {
    release()
    const all = bank(),
      names = Object.keys(all)
    let name = memory[type]
    if (!Object.hasOwn(all, name)) name = names[0]
    memory[type] = name
    if (!name) {
      host.innerHTML = `<div class="empty-asset">${icon(map ? 'pin' : 'edit', 42)}<h3>Make a ${title}</h3>
          <p>${map ? 'Paint the layout and mark which tiles block movement.' : 'Draw pixel art and reuse it across levels. For PNG and JPEG files, open Images.'}</p>
          <button class="btn light" data-cmd="create">${icon('plus')} New ${title}</button></div>`
      bind(host, 'create', create)
      return
    }
    const asset = all[name]
    if (map) {
      asset.solid ??= ''
      asset.tiles ??= {}
    }
    const rows = map ? asset.rows : asset
    const H = rows.length,
      W = rows[0].length
    if (!W || !H || W * H > 3000000) throw Error('This asset is too large for the editor.')
    const command = (map ? 'map' : 'sprite') + '(' + name + ', 0, 0)'
    const q = (s) => $(s, host),
      hook = (k, fn) => bind(host, k, fn)
    const compatible = map
      ? Object.entries(p.sprites || {})
          .filter(([, r]) => r.length === asset.th && r[0]?.length === asset.tw)
          .map(([k]) => k)
      : []
    const canRemix =
      map &&
      p.kind === 'ruins' &&
      Array.from({ length: 4 }, (_, i) => p.maps['keep' + i]).every(
        (m) => m?.rows?.[0]?.length === 15 && m.rows.length === 7,
      )
    host.innerHTML = `<div class="asset-head">
     <select class="asset-pick field" aria-label="Select ${title}">${options(names)}</select>
     <span class="mono">${W} × ${H}</span>
     <button class="btn light sm" data-cmd="new">${icon('plus', 16)} New</button>
    </div>
    <div class="paint-tools">
      <div class="segments">${['Pen', 'Fill', map ? 'Pick' : 'Erase'].map((t, i) => `<button data-tool="${i}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
      <button class="link" aria-pressed="true" data-cmd="grid">Grid</button>
      ${map ? '<button class="link" aria-pressed="true" data-cmd="tags">Labels</button>' : ''}
      <span class="flex"></span>
      ${tool('undo', 'undo', 'Undo stroke')}${tool('redo', 'redo', 'Redo stroke')}
    </div>
    <div class="paint-surface"><div class="art-box">
       <canvas aria-label="Editable ${title}. Use the arrows to move and space to paint." tabindex="0" class="drawing"></canvas>
       <div class="art-grid"></div>
    </div></div>
    <div class="paint-caption"><span class="mono coord">${map ? 'Select a tile' : 'Pick a colour'}</span><button class="link copy-code" data-cmd="snippet">${icon('copy', 14)} Copy draw call</button></div>
    <div class="palette ${map ? 'tiles' : ''}" role="group" aria-label="${map ? 'Tile legend' : 'Palette'}"></div>
    <div class="brush"></div>
    ${
      canRemix
        ? `<div class="seed"><label for="seed">Dungeon seed</label><input class="field" id="seed" type="number" min="0" max="999999" value="${escape(p.seed || 0)}">
    <button class="btn sm light" data-cmd="remix">Remix floors</button></div>`
        : ''
    }
    <p class="fine footnote">${map ? 'Walls block movement in walk and chase. Blue labels mark special cells. Red outlines mark solid tiles.' : 'Right-click to sample a colour. Changing a swatch recolours all sprites using it.'} Build to update the font.</p>`
    q('.asset-pick').value = name
    q('.asset-pick').onchange = (e) => {
      memory[type] = e.target.value
      render()
    }
    hook('new', create)
    hook('snippet', () => copy(command, 'Copied ' + command))
    let labels = map,
      grid = true,
      toolIndex = 0,
      brush,
      previous = null,
      stroke = null,
      pointer = null,
      cursor = { x: 0, y: 0 }
    const drawing = q('.drawing'),
      artBox = q('.art-box'),
      guide = q('.art-grid'),
      palette = q('.palette')
    const keyList = () =>
      map
        ? [...new Set([...Object.keys(asset.tiles), ...rows.join('')])]
        : ['.', ...Object.keys(p.palette || {})]
    const keys = keyList()
    const used = new Set([...rows.join('')])
    brush = memory.ink?.[type]
    if (!keys.includes(brush)) brush = keys.find((k) => k !== '.' && used.has(k)) ?? keys[0]
    const undo = [],
      redo = []
    function buttons() {
      q('[data-cmd=undo]').disabled = !undo.length
      q('[data-cmd=redo]').disabled = !redo.length
    }
    const tileCache = new Map()
    function renderArt() {
      if (!map) {
        paintPixels(p, drawing, rows)
      } else {
        const scale = clamp(Math.floor(Math.min(1600 / W, 1080 / H)), 1, 96)
        const tw = Math.max(1, Math.round(scale * Math.min(1, asset.tw / asset.th)))
        const th = Math.max(1, Math.round(scale * Math.min(1, asset.th / asset.tw)))
        drawing.width = W * tw
        drawing.height = H * th
        const ctx = drawing.getContext('2d')
        ctx.imageSmoothingEnabled = false
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const key = rows[y][x],
              tile = asset.tiles[key]
            if (tile && p.sprites?.[tile] && Array.isArray(p.sprites[tile])) {
              if (!tileCache.has(tile)) {
                const sprite = document.createElement('canvas')
                paintPixels(p, sprite, p.sprites[tile])
                tileCache.set(tile, sprite)
              }
              ctx.drawImage(tileCache.get(tile), x * tw, y * th, tw, th)
            } else {
              ctx.fillStyle = asset.solid.includes(key) ? '#4c4861' : '#efebde'
              ctx.fillRect(x * tw, y * th, tw, th)
            }
            if (!labels) continue
            if (asset.solid.includes(key)) {
              ctx.strokeStyle = '#ff544e'
              ctx.lineWidth = Math.max(1, tw / 19)
              ctx.strokeRect(x * tw + 2, y * th + 2, tw - 4, th - 4)
            }
            if (!'-#.+~'.includes(key) || !tile || tile === '.') {
              const d = Math.min(tw, th)
              ctx.fillStyle = '#15315eea'
              ctx.beginPath()
              ctx.arc((x + 0.5) * tw, (y + 0.5) * th, d * 0.365, 0, Math.PI * 2)
              ctx.fill()
              ctx.fillStyle = '#fff'
              ctx.font = 'bold ' + Math.round(d * 0.47) + 'px monospace'
              ctx.textAlign = 'center'
              ctx.textBaseline = 'middle'
              ctx.fillText(key, (x + 0.5) * tw, (y + 0.527) * th)
            }
          }
      }
      const ratio = drawing.width / drawing.height
      artBox.style.width = 'min(100%,' + Math.min(920, ratio * (map ? 315 : 300)) + 'px)'
      artBox.style.aspectRatio = String(ratio)
      guide.style.backgroundSize = 100 / W + '% ' + 100 / H + '%'
      guide.hidden = !grid || W > 110 || H > 85
      buttons()
    }

    function selectTool(i) {
      toolIndex = i
      $$('[data-tool]', host).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
    }
    function choose(k) {
      brush = k
      memory.ink ??= {}
      memory.ink[type] = brush
      if (toolIndex === 2) selectTool(0)
      for (const [i, b] of [...palette.children].entries())
        b.setAttribute('aria-pressed', String(keys[i] === brush))
      const group = q('.brush')
      if (map) {
        group.innerHTML = `<span class="mono">Tile ${escape(k)}</span>
             <select class="field" aria-label="Tile sprite">${label('.', 'Empty') + options(compatible)}</select>
             <label class="toggle"><input type="checkbox"> Wall</label>
             <button class="link" data-cmd="add">${icon('plus', 16)} Add tile</button>`
        const select = $('select', group)
        select.value = asset.tiles[k] || '.'
        select.onchange = () => {
          asset.tiles[k] = select.value
          dirty()
          renderArt()
        }
        const solid = $('input', group)
        solid.checked = asset.solid.includes(k)
        solid.onchange = () => {
          asset.solid = solid.checked ? asset.solid + k : asset.solid.replaceAll(k, '')
          dirty()
          renderArt()
        }
        hook('add', () => {
          const next = firstUnused(Object.fromEntries(keys.map((t) => [t, t])))
          keys.push(next)
          asset.tiles[next] = '.'
          dirty()
          swatches()
          choose(next)
        })
      } else {
        const col = cssHex(p.palette?.[k])
        group.innerHTML = `<span class="mono">${k === '.' ? 'Clear' : escape(k)}</span>
            <input type="color" value="${col.slice(0, 7)}" aria-label="Change palette colour" ${k === '.' ? 'disabled' : ''}>
            <input class="field hex" value="${k === '.' ? 'Transparent' : col}" aria-label="Hex colour with optional alpha" ${k === '.' ? 'disabled' : ''}>
            <button class="link" data-cmd="add">${icon('plus', 16)} Add colour</button>`
        const color = q('.brush [type=color]'),
          hex = q('.hex')
        function setColor(v) {
          if (k === '.') return
          if (!/^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$/.test(v)) {
            hex.value = p.palette[k]
            toast('Use #RRGGBB or #RRGGBBAA.', true)
            return
          }
          p.palette[k] = v
          hex.value = v
          color.value = v.slice(0, 7)
          palette.children[keys.indexOf(k)].style.backgroundColor = v
          dirty()
          renderArt()
        }
        color.oninput = () => setColor(color.value + (p.palette[k]?.slice(7) || ''))
        hex.onchange = () => setColor(hex.value.trim())
        hook('add', () => {
          p.palette ??= {}
          const next = firstUnused(p.palette)
          keys.push(next)
          p.palette[next] = '#ff5628'
          dirty()
          swatches()
          choose(next)
          q('.brush [type=color]').focus()
        })
      }
    }
    function swatches() {
      palette.replaceChildren()
      for (const k of keys) {
        const el = document.createElement('button')
        el.type = 'button'
        if (map) el.textContent = k
        else if (k === '.') el.className = 'eraser'
        else el.style.backgroundColor = cssHex(p.palette[k])
        el.title = map
          ? k + ' · ' + (asset.tiles[k] || 'empty')
          : k === '.'
            ? 'Transparent'
            : k + ' · ' + p.palette[k]
        el.setAttribute('aria-label', el.title)
        el.onclick = () => choose(k)
        palette.append(el)
      }
    }
    const restore = (stack, to) => {
      if (!stack.length) return
      to.push(rows.slice())
      rows.splice(0, rows.length, ...stack.pop())
      dirty()
      renderArt()
    }
    function coords(e) {
      const box = drawing.getBoundingClientRect()
      return {
        x: clamp(Math.floor(((e.clientX - box.left) * W) / box.width), 0, W - 1),
        y: clamp(Math.floor(((e.clientY - box.top) * H) / box.height), 0, H - 1),
      }
    }
    function update(point) {
      cursor = point
      q('.coord').textContent = 'X ' + point.x + '   Y ' + point.y + '   ·   ' + rows[point.y][point.x]
    }
    function put(x, y) {
      const v = !map && toolIndex === 2 ? '.' : brush
      if (rows[y][x] === v) return
      rows[y] = rows[y].slice(0, x) + v + rows[y].slice(x + 1)
    }
    function fill(x, y) {
      const target = rows[y][x]
      if (target === brush) return
      const arr = rows.map((r) => r.split(''))
      const list = [x + y * W]
      arr[y][x] = brush
      for (let i = 0; i < list.length; i++) {
        const a = list[i] % W,
          b = Math.floor(list[i] / W)
        for (const [c, d] of [
          [a - 1, b],
          [a + 1, b],
          [a, b - 1],
          [a, b + 1],
        ])
          if (arr[d]?.[c] === target) {
            arr[d][c] = brush
            list.push(c + d * W)
          }
      }
      for (let i = 0; i < H; i++) rows[i] = arr[i].join('')
    }
    function stop() {
      previous = null
      pointer = null
      if (stroke && stroke.some((r, i) => r !== rows[i])) {
        undo.push(stroke)
        if (undo.length > 64) undo.shift()
        redo.length = 0
        dirty()
        buttons()
      }
      stroke = null
    }
    drawing.onpointerdown = (e) => {
      e.preventDefault()
      if (pointer !== null) return
      const point = coords(e)
      if (e.button === 2 || e.altKey || (map && toolIndex === 2)) {
        choose(rows[point.y][point.x])
        return
      }
      stroke = rows.slice()
      pointer = e.pointerId
      previous = point
      drawing.setPointerCapture(pointer)
      drawing.focus({ preventScroll: true })
      if (toolIndex === 1) {
        fill(point.x, point.y)
        stop()
      } else put(point.x, point.y)
      update(point)
      renderArt()
    }
    drawing.onpointermove = (e) => {
      const point = coords(e)
      update(point)
      if (!previous || pointer !== e.pointerId || (point.x === previous.x && point.y === previous.y))
        return
      line(previous, point, put)
      previous = point
      renderArt()
    }
    drawing.onpointerup =
      drawing.onpointercancel =
      drawing.onlostpointercapture =
        (e) => {
          if (e.pointerId === pointer) stop()
        }
    drawing.oncontextmenu = (e) => e.preventDefault()
    drawing.onkeydown = (e) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault()
          if (e.shiftKey) restore(redo, undo)
          else restore(undo, redo)
        }
        return
      }
      const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (a) {
        e.preventDefault()
        update({ x: clamp(cursor.x + a[0], 0, W - 1), y: clamp(cursor.y + a[1], 0, H - 1) })
      } else if (e.key === ' ') {
        e.preventDefault()
        stroke = rows.slice()
        if (toolIndex === 1) fill(cursor.x, cursor.y)
        else if (map && toolIndex === 2) choose(rows[cursor.y][cursor.x])
        else put(cursor.x, cursor.y)
        stop()
        renderArt()
        update(cursor)
      }
    }
    $$('[data-tool]', host).forEach((b) => (b.onclick = () => selectTool(Number(b.dataset.tool))))
    hook('undo', () => restore(undo, redo))
    hook('redo', () => restore(redo, undo))
    hook('grid', (e) => {
      grid = !grid
      e.currentTarget.setAttribute('aria-pressed', String(grid))
      renderArt()
    })
    hook('tags', (e) => {
      labels = !labels
      e.currentTarget.setAttribute('aria-pressed', String(labels))
      renderArt()
    })
    hook('remix', () => {
      const field = q('#seed')
      if (!field.checkValidity()) {
        field.reportValidity()
        return
      }
      const seed = field.valueAsNumber === p.seed ? (p.seed + 1) % 1000000 : field.valueAsNumber
      if (!Number.isInteger(seed)) return
      const d = modal(
        `<div class="pane"><div class="modalhead"><h2>Remix the dungeon?</h2>${exitButton}</div><p>This replaces the first four floors with a new layout from seed ${seed}. The recorded route will be cleared.</p>
        <div class="dialog-actions"><button class="btn light" data-dismiss>Cancel</button>
        <button class="btn accent" data-cmd="apply">Remix</button></div></div>`,
        'small-modal',
      )
      bind(d, 'apply', () => {
        for (let i = 0; i < 4; i++) p.maps['keep' + i].rows = generateRuins(seed, i)
        p.seed = seed
        p.demo = p.start
        memory.maps = 'keep0'
        d.close()
        dirty()
        render()
      })
    })
    swatches()
    choose(brush)
    renderArt()
    release = stop
  }
  render()
  return { destroy: () => release() }
}
