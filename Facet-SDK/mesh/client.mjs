// Model data are ASCII. No drawing API, projection math or scene graph.
const stage = $('stage'),
  display = $('display'),
  player = $('player')
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
let current,
  faces,
  mesh,
  camera,
  pose,
  index,
  faceIndex = 0,
  spinning = false,
  unsaved = false
let history = [],
  bookmarks = new Map(),
  drag,
  indicator = 0
const roundDegrees = (n) => Math.round((turn(n) * 360) / 256)
const pad = (n) => String(n).padStart(2, '0')
const safeName = () => current.name.replace(/[^a-zA-Z0-9_-]/g, '') || 'Mesh'
function updateControl(i, value) {
  const el = $('range' + i)
  el.value = value
  el.style.setProperty('--at', (100 * (+el.value - el.min)) / (el.max - el.min) + '%')
  $('read' + i).textContent = i === 3 ? value : roundDegrees(value) + '°'
}
function progress() {
  const style = getComputedStyle(display)
  if (style.animationName === 'bitTurn')
    return Math.max(0, Number(style.getPropertyValue('--tick')) - (pose.length - 1))
  const axis = style.fontVariationSettings.match(/"PLAY"\s+([\d.]+)/)
  return axis ? Math.max(0, Math.round(+axis[1] - (pose.length - 1))) : 0
}
function measure() {
  if (!spinning) return
  updateControl(0, turn(camera[0] + progress()))
}
function typeset() {
  const animating = spinning
  display.style.setProperty('--a', pose.length - 1)
  display.textContent = pose + (animating ? 'b'.repeat(256) : '') + mesh
  player.classList.toggle('spinning', animating)
  active($('play'), animating)
  $('play').setAttribute('aria-label', animating ? 'Pause spin' : 'Spin')
  $('amount').textContent = display.textContent.length.toLocaleString('en-US')
  if (!unsaved) $('stream').value = display.textContent
  for (let i = 0; i < 4; i++) updateControl(i, camera[i])
  clearInterval(indicator)
  if (animating) indicator = setInterval(measure, 130)
}
function stop() {
  if (!spinning) return
  camera[0] = turn(camera[0] + progress())
  spinning = false
  player.classList.remove('spinning')
  pose = controls(camera)
  typeset()
}
function togglePlay() {
  if (spinning) {
    stop()
    return
  }
  pose = controls(camera)
  spinning = true
  showLetters(false)
  typeset()
}
function setCamera(v) {
  stop()
  camera = [turn(v[0]), turn(v[1]), turn(v[2]), clamp(Math.round(v[3]), 180, 380)]
  pose = controls(camera)
  typeset()
}
function makeSliders() {
  ;['Yaw', 'Pitch', 'Roll', 'Distance'].forEach((name, i) => {
    const row = document.createElement('div')
    const id = 'range' + i
    row.innerHTML = `<label class="range-row" for="${id}">${name}<output id="read${i}" for="${id}"></output></label><input id="${id}" type="range" min="${i === 3 ? 180 : -128}" max="${i === 3 ? 380 : 127}" step="1">`
    $('sliders').append(row)
    const el = $(id)
    el.addEventListener('pointerdown', stop)
    el.oninput = () => {
      const n = +el.value
      stop()
      camera[i] = n
      setCamera(camera)
    }
  })
}
function setPanel(name) {
  for (const b of $('tabs').children) {
    const selected = b.dataset.panel === name
    active(b, selected)
    $(b.dataset.panel).hidden = !selected
  }
  if (name === 'mesh') stop()
}
for (const b of $('tabs').children) b.onclick = () => setPanel(b.dataset.panel)
function refreshEditor() {
  $('idx').max = faces.length
  $('idx').value = faceIndex + 1
  $('total').textContent = '/ ' + faces.length
  $('paint').value = faces[faceIndex].material
  $('tag').textContent = faces.length + (faces.length === 1 ? ' TRIANGLE' : ' TRIANGLES')
  $('undo').disabled = !history.length
  $('restore').disabled = mesh === current.mesh
  $('editor-status').hidden = true
  for (const [i, p] of faces[faceIndex].points.entries())
    for (let j = 0; j < 3; j++) $('g' + i + j).value = p[j]
}
function selectScene(n, spin = !reduced) {
  stop()
  if (index !== undefined) bookmarks.set(index, { mesh, history: [...history], faceIndex })
  current = models[n]
  index = n
  const saved = bookmarks.get(n)
  mesh = saved?.mesh || current.mesh
  faceIndex = saved?.faceIndex || 0
  history = saved?.history || []
  faces = decode('x' + mesh).faces
  camera = [...current.view]
  pose = current.pose || controls(camera)
  spinning = spin
  unsaved = false
  $('error').hidden = true
  $('caption').textContent = current.name.slice(0, 32).toUpperCase()
  $('title').textContent = current.name
  $('idno').textContent = pad(index + 1)
  $('desc').textContent = current.description
  for (const [ix, b] of Array.from($('thumbs').children).entries()) active(b, n === ix)
  showLetters(false)
  setPanel('camera')
  typeset()
  refreshEditor()
}
function renderCards() {
  $('thumbs').replaceChildren()
  models.forEach((item, i) => {
    const b = document.createElement('button')
    b.className = 'card'
    b.innerHTML =
      '<span class="thumb" aria-hidden="true"><span class="render" spellcheck="false" translate="no"></span></span><span class="legend"><span></span><code></code></span>'
    b.querySelector('.render').textContent = (item.pose || controls(item.view)) + item.mesh
    b.querySelector('.legend span').textContent = item.name.slice(0, 14)
    b.querySelector('code').textContent = item.faces + ' △'
    b.title = item.name + ' · ' + item.faces + ' triangles'
    b.onclick = () => selectScene(i, spinning)
    $('thumbs').append(b)
  })
}
function replaceMesh(after, undo = true) {
  if (undo) {
    history.push(mesh)
    if (history.length > 48) history.shift()
  }
  stop()
  faces = after
  mesh = encode(faces)
  faceIndex = Math.min(faceIndex, faces.length - 1)
  pose = controls(camera)
  refreshEditor()
  typeset()
}
function editVertex(i, j, value) {
  const a = faces[faceIndex].points[i]
  const b = a.map((n, ix) => (ix === j ? value : n))
  const welded = $('weld').checked
  const out = faces.map((f, k) => {
    const points = f.points.map((p, r) =>
      (k === faceIndex && r === i) || (welded && p.every((v, x) => v === a[x])) ? b : p,
    )
    if (!points.includes(b)) return f
    return face(points, f.material)
  })
  replaceMesh(out)
}
function editGrid() {
  $('grid').innerHTML = '<span></span><span>X</span><span>Y</span><span>Z</span>'
  for (let i = 0; i < 3; i++) {
    const p = 'ABC'[i]
    $('grid').insertAdjacentHTML('beforeend', '<span>' + p + '</span>')
    for (let j = 0; j < 3; j++) {
      const field = document.createElement('input')
      field.setAttribute('aria-label', 'Vertex ' + p + ' ' + 'XYZ'[j])
      field.type = 'number'
      field.step = 1
      field.min = -127
      field.max = 127
      field.id = 'g' + i + j
      field.onchange = () => {
        try {
          editVertex(i, j, field.valueAsNumber)
        } catch (e) {
          refreshEditor()
          $('editor-status').textContent = e.message
          $('editor-status').hidden = false
        }
      }
      field.onkeydown = (e) => {
        if (e.key === 'Enter') field.blur()
      }
      $('grid').append(field)
    }
  }
  materials.forEach((name, i) => $('paint').add(new Option(name, String(i))))
  $('paint').onchange = () =>
    replaceMesh(faces.map((f, i) => (i === faceIndex ? { ...f, material: +$('paint').value } : f)))
  const chooseFace = (n) => {
    faceIndex = clamp(Math.round(n) || 0, 0, faces.length - 1)
    refreshEditor()
  }
  $('idx').onchange = () => chooseFace(+$('idx').value - 1)
  on('prev', () => chooseFace((faceIndex + faces.length - 1) % faces.length))
  on('next', () => chooseFace((faceIndex + 1) % faces.length))
  on('flip', () =>
    replaceMesh(
      faces.map((f, i) =>
        i === faceIndex
          ? { ...f, points: [f.points[1], f.points[0], f.points[2]], normal: f.normal.map((n) => -n) }
          : f,
      ),
    ),
  )
  on('undo', () => {
    if (history.length) replaceMesh(decode('x' + history.pop()).faces, false)
  })
  on('restore', () => replaceMesh(decode('x' + current.mesh).faces))
}
function reset() {
  showLetters(false)
  setCamera([...current.view])
}
function place() {
  stage.focus({ preventScroll: true })
  if (stage.getBoundingClientRect().bottom > innerHeight || stage.getBoundingClientRect().top < 0)
    player.scrollIntoView({ block: 'nearest' })
}
function importScene(item) {
  if (models.length > 4) bookmarks.delete(4)
  if (index === 4) index = undefined
  models[4] = item
  renderCards()
  selectScene(4, false)
  place()
}
function source() {
  $('raw').open = true
  $('raw').scrollIntoView({ block: 'nearest' })
  $('stream').focus({ preventScroll: true })
}
$('stream').oninput = () => {
  unsaved = true
  $('error').hidden = true
}
on('apply', () => {
  try {
    const { pose, view, faces, mesh } = decode($('stream').value)
    importScene({ name: 'Custom', description: 'Edited text', pose, view, faces: faces.length, mesh })
    tell('Text applied. Use Spin to orbit your mesh.')
  } catch (e) {
    $('error').textContent = e.message
    $('error').hidden = false
  }
})
on('revert', () => {
  unsaved = false
  $('error').hidden = true
  $('stream').value = display.textContent
})
on('copy', () => copyText($('stream').value))
on('source', source)
on('save', () => download(display.textContent, safeName() + '.txt'))
on('obj', () => download(toObj(faces), safeName() + '.obj'))
on('ttf', () => fontDownload('Facet'))
on('proof', async () => {
  try {
    const item = { name: safeName(), mesh, pose: controls(camera), faces: faces.length }
    download(
      nameProof(outputProof(item, await embedFont()), 'Facet'),
      item.name + '-noJS.html',
      'text/html;charset=utf-8',
    )
    tell('Exported the mesh, font and a CSS spin.')
  } catch (e) {
    tell(e.message)
  }
})
on('import', () => {
  $('import-error').hidden = true
  $('files').showModal()
})
on('browse', () => $('choose').click())
on('close', () => $('files').close())
$('choose').onchange = async () => {
  const file = $('choose').files[0]
  if (!file) return
  $('choose').value = ''
  try {
    if (file.size > 524288) throw Error('Use an OBJ or Facet text file under 512 KB.')
    const text = await file.text()
    const name = file.name.replace(/\.(obj|txt)$/i, '').slice(0, 20) || 'Imported'
    let item
    if (/^x/.test(text.trim())) {
      const { pose, mesh, view, faces } = decode(text)
      item = { name, description: 'Imported text', pose, view, faces: faces.length, mesh }
    } else item = { name, ...obj(text) }
    $('files').close()
    importScene(item)
    tell('Imported ' + item.faces + ' triangles from ' + file.name)
  } catch (e) {
    $('import-error').textContent = e.message
    $('import-error').hidden = false
  }
}

function move(dx, dy, roll = 0, zoom = 0) {
  stop()
  const [x, y, r, z] = camera
  setCamera([x + dx, y + dy, r + roll, z + zoom])
}
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !e.isPrimary || player.classList.contains('letters')) return
  stop()
  drag = { x: e.clientX, y: e.clientY, p: [...camera], i: e.pointerId }
  stage.setPointerCapture(e.pointerId)
  stage.classList.add('dragging')
  stage.focus({ preventScroll: true })
})
stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.i) return
  const factor = 244 / stage.clientWidth
  setCamera([
    drag.p[0] + factor * (e.clientX - drag.x),
    drag.p[1] + factor * (e.clientY - drag.y),
    drag.p[2],
    drag.p[3],
  ])
})
stage.onlostpointercapture = () => {
  drag = null
  stage.classList.remove('dragging')
}
stage.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || player.classList.contains('letters')) return
    e.preventDefault()
    move(0, 0, 0, Math.sign(e.deltaY) * Math.min(16, Math.max(2, Math.round(Math.abs(e.deltaY) / 10))))
  },
  { passive: false },
)
on('play', togglePlay)
on('reset', reset)
document.addEventListener('keydown', (e) => {
  if (typing(e)) return
  const k = e.key.toLowerCase(),
    step = e.shiftKey ? 1 : 5
  if (k === ' ' && e.target.closest('button,summary,a')) return
  const f = {
    arrowleft: () => move(-step, 0),
    arrowright: () => move(step, 0),
    arrowup: () => move(0, -step),
    arrowdown: () => move(0, step),
    q: () => move(0, 0, -step),
    e: () => move(0, 0, step),
    '+': () => move(0, 0, 0, -step),
    '=': () => move(0, 0, 0, -step),
    '-': () => move(0, 0, 0, step),
    r: reset,
    ' ': togglePlay,
    t: toggleText,
    f: () => $('full').click(),
    1: () => switchMode(0),
    2: () => switchMode(1),
    3: () => switchMode(2),
  }
  if (Object.hasOwn(f, k)) {
    e.preventDefault()
    f[k]()
  }
})
makeSliders()
editGrid()
renderCards()
selectScene(0)
document.fonts
  .load('216px Facet', 'x')
  .catch(() => tell('The 3D font could not load. Try desktop Chrome or Edge.'))
if (location.hash === '#how') $('how').open = true
if (location.hash === '#raw') $('raw').open = true
