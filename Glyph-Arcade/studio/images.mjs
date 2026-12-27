import {
  $,
  $$,
  escape,
  clamp,
  bind,
  copy,
  download,
  icon,
  tool,
  modal,
  exitButton,
  fail,
  toast,
  fmt,
  size,
  slider,
} from './ui.mjs'
import { base64 } from '../glyph/plain.mjs'
import { bytes64 } from './data.mjs'
import { assetName } from './paint.mjs'
const enc = (c, format) => c.toDataURL(format, 0.9).split(',')[1]
const read = async (s) => {
  if (typeof s !== 'string' || s.length > 12000000 || (!s.startsWith('iVBOR') && !s.startsWith('/9j/')))
    throw Error('Expected a PNG or JPEG tile.')
  return createImageBitmap(
    new Blob([bytes64(s)], { type: s.startsWith('iVBOR') ? 'image/png' : 'image/jpeg' }),
  )
}
// Group the tiles of an art macro for the asset browser. This only
// understands fixed source coordinates, never the game's tick or draw.
export function groupsFor(p) {
  const groups = [],
    banks = p.banks || {},
    images = p.images || {},
    done = new Set()
  function add(name, parts, count, call) {
    if (!parts.length || !count) return
    if (parts.some((t) => (t.key ? !Object.hasOwn(images, t.key) : !Array.isArray(banks[t.bank])))) return
    groups.push({ name, parts, count, call })
    for (const part of parts) if (part.bank) done.add(part.bank)
  }
  if ([...Array(3)].every((_, n) => banks['courtyard' + n]?.length % 16 === 0)) {
    const a = []
    for (let y = 0; y < 3; y++)
      for (let j = 0; j < 16; j++)
        a.push({ bank: 'courtyard' + y, x: 192 * j, y: y * 144, stride: 16, add: j })
    add('courtyard · 360°', a, banks.courtyard0.length / 16, 'courtyard(6, 0)')
  }
  for (const match of p.code.matchAll(/\bfn\s+(\w+)\s*\(([^(){}]*)\)\s*\{([^{}]*)\}/g)) {
    const [, name, args, body] = match,
      parts = []
    for (const line of body.trim().split('\n')) {
      const a =
        /^\s*anim\((\w+),\s*(?:frame|pose),\s*(?:left\s*\+\s*)?(\d+),\s*(?:top\s*\+\s*)?(\d+)\)\s*$/.exec(
          line,
        )
      const b = /^\s*sprite\((\w+),\s*(?:left\s*\+\s*)?(\d+),\s*(?:top\s*\+\s*)?(\d+)\)\s*$/.exec(line)
      if (!a && !b) {
        parts.length = 0
        break
      }
      const [, id, x, y] = a || b
      parts.push({ [a ? 'bank' : 'key']: id, x: +x, y: +y })
    }
    const count = parts.length ? (parts[0].bank ? banks[parts[0].bank]?.length : 1) : 0
    add(
      name,
      parts,
      count,
      name +
        '(' +
        args
          .split(',')
          .map(() => '0')
          .join(', ') +
        ')',
    )
  }
  for (const [name, list] of Object.entries(banks)) {
    if (done.has(name) || !list.length || !images[list[0]]) continue
    add(name, [{ x: 0, y: 0, bank: name }], list.length, 'anim(' + name + ', 0, 0, 0)')
  }
  const raw = Object.keys(images)
  if (raw.length)
    groups.push({ name: 'All image glyphs', parts: [{ raw, x: 0, y: 0 }], count: raw.length })
  return groups
}
const keyFor = (p, t, i) =>
  t.raw ? t.raw[i] : t.key || p.banks[t.bank][i * (t.stride || 1) + (t.add || 0)]
async function tileMatrix(p, g, index) {
  const layout = []
  let w = 0,
    h = 0,
    bytes = 0
  for (const part of g.parts) {
    const key = keyFor(p, part, index)
    const src = p.images[key]
    const image = await read(src)
    const { x, y } = part
    layout.push({ x, y, key, w: image.width, h: image.height })
    w = Math.max(w, x + image.width)
    h = Math.max(h, y + image.height)
    bytes += Math.ceil(src.length * 0.75)
    image.close()
  }
  if (w > 8192 || h > 4096 || w * h > 8200000) throw Error('Artwork too large for the image browser.')
  return { w, h, bytes, layout }
}
async function picture(p, layout, w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const imgs = await Promise.all(layout.map((t) => read(p.images[t.key])))
  imgs.forEach((img, i) => {
    ctx.drawImage(img, layout[i].x, layout[i].y)
    img.close()
  })
  return c
}
function addLayer(p, cb) {
  const d = modal(
    `<form class="pane import-form">
  <div class="modalhead"><h2>Import frames</h2>${exitButton.replace('<button', '<button type="button"')}</div>
  <p class="fine">Select a PNG or JPEG, or a sequence with identical dimensions. Studio sorts filenames numerically and splits each image into font glyphs.</p>
  <label>Layer name<input name="label" class="field" placeholder="clouds" required autocomplete="off"></label>
  <label>Frames<input type="file" name="files" accept="image/jpeg,image/png" class="field" multiple required></label>
  <label class="toggle"><input name="scale" type="checkbox" checked> Fit inside the game</label>
  <label class="toggle"><input name="include" type="checkbox" checked> Add a call at the end of draw</label>
  <p class="fine">A project with images uses bitmap glyphs. The first frame appears until you bind a variable to the frame argument.</p>
  <p class="notice" role="status"></p>
  <button type="submit" class="btn accent">Import</button>
 </form>`,
    'small-modal',
  )
  const form = $('form', d),
    note = $('.notice', d),
    button = $('[type=submit]', d)
  form.onsubmit = async (e) => {
    e.preventDefault()
    const src = new FormData(form)
    const name = String(src.get('label')).trim()
    const files = src
      .getAll('files')
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
    const err = assetName(name, p)
    if (err || new RegExp('\\b(?:fn|var|table|const)\\s+' + name + '\\b').test(p.code)) {
      note.textContent = err || 'That name is already declared.'
      return
    }
    if (files.length > 512 || files.reduce((a, f) => a + f.size, 0) > 140 * 1024 * 1024) {
      note.textContent = 'Choose up to 512 frames totalling less than 140 MiB.'
      return
    }
    const images = {},
      banks = {},
      lines = []
    let w,
      h,
      ow,
      oh,
      nBytes = 0
    button.disabled = true
    try {
      for (const [i, file] of files.entries()) {
        if (!d.open) return
        note.textContent = 'Tiling ' + (i + 1) + ' of ' + files.length + '…'
        if (!['image/png', 'image/jpeg'].includes(file.type)) throw Error('Choose PNG or JPEG frames.')
        const image = await createImageBitmap(file)
        if (!i) {
          ow = image.width
          oh = image.height
          const k = src.get('scale') ? Math.min(p.width / ow, p.height / oh, 1) : 1
          w = Math.max(1, Math.round(ow * k))
          h = Math.max(1, Math.round(oh * k))
          if (w > p.width * 4 || h > p.height * 4 || w * h > 2304000)
            throw Error('This image is too large. Turn on “Fit inside the game”.')
        }
        if (image.width !== ow || image.height !== oh)
          throw Error('Use identical dimensions for every frame.')
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const ctx = c.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(image, 0, 0, w, h)
        image.close()
        let n = 0
        for (let y = 0; y < h; y += 180)
          for (let x = 0; x < w; x += 180) {
            const tile = document.createElement('canvas')
            const bleed = file.type === 'image/jpeg' ? 2 : 0
            tile.width = Math.min(w - x, 180 + bleed)
            tile.height = Math.min(h - y, 180 + bleed)
            tile.getContext('2d').drawImage(c, -x, -y)
            const tag = name + '_part' + n++,
              id = tag + '_f' + i
            if (p.images?.[id] || p.banks?.[tag] || p.sprites?.[id])
              throw Error('Choose another name for this sequence.')
            const encoded = enc(tile, file.type)
            nBytes += Math.ceil(encoded.length * 0.75)
            if (nBytes > 88 * 1024 * 1024) throw Error('Try a shorter or smaller sequence.')
            images[id] = encoded
            if (files.length > 1) (banks[tag] ??= []).push(id)
            if (!i)
              lines.push(
                '  ' +
                  (files.length > 1 ? 'anim(' + tag + ', pose' : 'sprite(' + id) +
                  ', left + ' +
                  x +
                  ', top + ' +
                  y +
                  ')',
              )
          }
      }
      if (!d.open) return
      const a = files.length > 1
      let program = p.code
      const sample = name + '(' + (a ? '0, ' : '') + '0, 0)'
      if (src.get('include')) {
        const cleaned = program.replace(
          /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g,
          (s) => ' '.repeat(s.length),
        )
        const m = /\bdraw\s*\{/.exec(cleaned)
        if (!m) throw Error('Add a draw block before importing.')
        let j = m.index + m[0].length,
          depth = 1
        for (; j < cleaned.length && depth; j++) {
          if (cleaned[j] === '{') depth++
          if (cleaned[j] === '}') depth--
        }
        if (depth !== 0) throw Error('Close the draw block before importing.')
        program = program.slice(0, j - 1) + '\n  ' + sample + '\n' + program.slice(j - 1)
      }
      program +=
        '\n\nfn ' + name + '(' + (a ? 'pose, ' : '') + 'left, top) {\n' + lines.join('\n') + '\n}\n'
      p.code = program
      p.images = { ...p.images, ...images }
      p.banks = { ...p.banks, ...banks }
      d.close()
      cb(name)
      toast('Added ' + name + '. Build to update the font.')
    } catch (e) {
      note.textContent = e.message
      button.disabled = false
    }
  }
}

export function imagePanel(host, p, dirty, memory) {
  let alive = true,
    serial = 0,
    selected,
    index,
    data = null,
    backup
  const q = (s) => $(s, host),
    hook = (k, fn) => bind(host, k, fn)
  function openImporter() {
    addLayer(p, (name) => {
      memory.image = name
      memory.frame = 0
      dirty()
      render()
    })
  }
  function render() {
    const groups = groupsFor(p)
    if (!groups.length) {
      host.innerHTML = `<div class="empty-asset">${icon('pin', 42)}<h3>Add an image layer</h3>
          <p>Import a PNG, a JPEG or an entire animation. Studio turns the frames into TrueType glyphs.</p>
          <button class="btn light" data-cmd="add">${icon('upload')} Import frames</button></div>`
      hook('add', openImporter)
      return
    }
    host.innerHTML = `<div class="asset-head">
       <select aria-label="Select image layer" class="group field">${groups.map((g, i) => '<option value="' + i + '">' + escape(g.name) + ' · ' + fmt(g.count) + '</option>').join('')}</select>
       <button class="btn light sm" data-cmd="add">${icon('upload', 16)} Import</button>
    </div>
    <div class="paint-surface image-surface"></div>
    <div class="sequence">
       ${tool('prev', 'prev', 'Previous pose')}<input type="range" min="0" step="1" class="scrub" aria-label="Image frame">${tool('next', 'next', 'Next pose')}
       <input aria-label="Frame number" type="number" class="field position" min="0" step="1">
    </div>
    <div class="paint-caption"><span class="attr mono"></span>
      <button data-cmd="sample" class="link">${icon('copy', 14)} Copy draw call</button>
    </div>
    <div class="picture-actions">
       <button class="btn sm light" data-cmd="png">${icon('download', 16)} PNG</button>
       <button class="btn sm light" data-cmd="swap">Replace frame</button>
       <button class="link" data-cmd="revert" disabled>${icon('undo', 16)} Undo</button>
       <input type="file" hidden accept="image/png,image/jpeg">
    </div>
    <div class="art-detail"><b></b><p></p></div>
    <p class="fine">Frame indices start at zero. The preview joins the source tiles at their original positions. Replacement updates every layer that shares these glyphs. Transparent space outside the original tiles stays empty.</p>`
    const output = q('.image-surface'),
      pos = q('.position'),
      bar = q('.scrub'),
      pick = q('.group')
    const list = q('input[type=file]')
    function call() {
      if (selected.raw || selected.parts[0].raw)
        return 'sprite(' + keyFor(p, selected.parts[0], index) + ', 0, 0)'
      if (selected.name === 'courtyard · 360°') return 'courtyard(' + (index * 16 + 6) + ', 0)'
      return selected.count > 1 ? selected.call.replace(/(?<=\(|, )0/, String(index)) : selected.call
    }
    async function show(n) {
      const current = ++serial,
        group = selected
      index = memory.frame = clamp(Math.round(Number(n)) || 0, 0, group.count - 1)
      pos.value = index
      pos.max = group.count - 1
      slider(bar, index, group.count - 1)
      bar.disabled = group.count <= 1
      q('[data-cmd=prev]').disabled = index === 0
      q('[data-cmd=next]').disabled = index === group.count - 1
      q('[data-cmd=swap]').disabled = true
      data = null
      try {
        const { layout, w, h, bytes } = await tileMatrix(p, group, index)
        if (current !== serial || !alive) return
        const canvas = await picture(p, layout, w, h)
        if (current !== serial || !alive) return
        canvas.setAttribute('aria-label', group.name + ' source frame ' + index)
        output.replaceChildren(canvas)
        data = { layout, w, h, canvas }
        q('.attr').textContent =
          w +
          ' × ' +
          h +
          '  /  ' +
          layout.length +
          ' glyph' +
          (layout.length === 1 ? '' : 's') +
          '  /  ' +
          size(bytes)
        q('.art-detail b').textContent = call()
        q('.art-detail p').textContent =
          'Frame ' +
          fmt(index + 1) +
          ' of ' +
          fmt(group.count) +
          '  ·  ' +
          fmt(Object.keys(p.images).length) +
          ' images in project'
        q('[data-cmd=swap]').disabled = false
      } catch (e) {
        if (current === serial) output.textContent = e.message
      }
    }
    function select(n, frame = 0) {
      pick.value = n
      selected = groups[n]
      memory.image = selected.name
      show(frame)
    }
    hook('prev', () => show(index - 1))
    hook('next', () => show(index + 1))
    pick.onchange = () => select(Number(pick.value))
    bar.oninput = () => show(+bar.value)
    pos.onchange = () => show(pos.valueAsNumber)
    hook('sample', () => copy(call(), 'Draw call copied'))
    hook('add', openImporter)
    hook('png', () => {
      if (data) data.canvas.toBlob((b) => download(b, 'frame-' + index + '.png', 'image/png'))
    })
    hook('swap', () => list.click())
    const revert = hook('revert', () => {
      if (backup) {
        Object.assign(p.images, backup)
        backup = null
        dirty()
        show(index)
        revert.disabled = true
      }
    })
    list.onchange = async () => {
      if (!list.files[0] || !data) return
      const current = serial,
        { w, h, layout } = data
      try {
        if (list.files[0].size > 20000000 || !['image/png', 'image/jpeg'].includes(list.files[0].type))
          throw Error('Choose a PNG or JPEG below 20 MB.')
        const im = await createImageBitmap(list.files[0])
        if (current !== serial || !alive) {
          im.close()
          return
        }
        if (im.width !== w || im.height !== h) {
          im.close()
          throw Error('Use a ' + w + ' × ' + h + ' image. Export PNG to get a template.')
        }
        const next = {},
          last = {}
        for (const t of layout) {
          const tile = document.createElement('canvas')
          tile.width = t.w
          tile.height = t.h
          tile.getContext('2d').drawImage(im, -t.x, -t.y)
          last[t.key] = p.images[t.key]
          next[t.key] = enc(tile, last[t.key].startsWith('/9j/') ? 'image/jpeg' : 'image/png')
        }
        im.close()
        Object.assign(p.images, next)
        backup = last
        dirty()
        show(index)
        revert.disabled = false
      } catch (e) {
        fail(e)
      }
      list.value = ''
    }
    select(
      Math.max(
        0,
        groups.findIndex((g) => g.name === memory.image),
      ),
      memory.frame || 0,
    )
  }
  render()
  return {
    destroy: () => {
      alive = false
      serial++
    },
  }
}
