// The compiler worker receives numerical settings. It never receives
// the example model, GPU state or any pixel data.
const routeDraft = standardRoute.map((p) => p.slice())
const labEdition = toolKind === 'lab'
const shippedTape = labEdition ? null : original
const styleSheet = document.createElement('style')
document.head.append(styleSheet)
let customFace,
  serial = 0,
  selectedGate = 0
const shownName = $('ttf').querySelector('.file-label')
const initialDownload = shownName.textContent
function reportBuild(s, kind = '') {
  $('built').textContent = s
  $('built').dataset.kind = kind
}
function noteSettings() {
  if (!$('compile').disabled) reportBuild('Settings changed. Compile to apply them.')
}
$('workshop').addEventListener('input', noteSettings)
function resetTypeface() {
  styleSheet.textContent = ''
  if (customFace) document.fonts.delete(customFace)
  customFace = null
  compiledFile = null
  inlined = null
  shownName.textContent = initialDownload
  $('ttf').title = initialDownload
}
function playEdition(solved) {
  if (labEdition) {
    showLetters(false)
    typeset()
  } else {
    saved = ''
    original = solved
    watch()
  }
  $('player').scrollIntoView({ block: 'nearest' })
}
function gateFocus(n) {
  selectedGate = n
  const [x, y] = routeDraft[n]
  $('gate-number').textContent = String(n + 1).padStart(2, '0')
  $('gate-x').value = x
  $('gate-y').value = y
  for (const [j, b] of Array.from($('gates').children).entries()) active(b, n === j)
  function put(el, p) {
    el.style.left = ((p[0] + 17.5) / 35) * 100 + '%'
    el.style.top = ((p[1] + 8.5) / 17) * 100 + '%'
  }
  $('track-line').setAttribute(
    'points',
    routeDraft.map(([x, y]) => [x + 17.5, y + 8.5].join(',')).join(' '),
  )
  put($('dot'), routeDraft[n])
  for (const [j, p] of routeDraft.entries()) {
    const node = $('target' + j)
    node.hidden = j === n
    put(node, p)
  }
}
function pointAt(x, y) {
  const value = (n, m) => Math.min(m, Math.max(-m, Math.round(+n) || 0))
  routeDraft[selectedGate] = [value(x, 17), value(y, 8)]
  noteSettings()
  gateFocus(selectedGate)
}
if (!labEdition) {
  for (let i = 0; i < 12; i++) {
    const b = document.createElement('button')
    b.textContent = i + 1
    b.onclick = () => gateFocus(i)
    b.setAttribute('aria-label', 'Gate ' + (i + 1))
    $('gates').append(b)
    const p = document.createElement('i')
    p.id = 'target' + i
    p.textContent = i + 1
    $('board').append(p)
  }
  const grid = $('board')
  const place = (e) => {
    const rect = grid.getBoundingClientRect()
    pointAt(
      ((e.clientX - rect.x) / rect.width) * 35 - 17.5,
      ((e.clientY - rect.y) / rect.height) * 17 - 8.5,
    )
  }
  grid.onpointerdown = (e) => {
    grid.setPointerCapture(e.pointerId)
    place(e)
  }
  grid.onpointermove = (e) => {
    if (grid.hasPointerCapture(e.pointerId)) place(e)
  }
  grid.onkeydown = (e) => {
    e.stopPropagation()
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const [x, y] = routeDraft[selectedGate]
    pointAt(
      x + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
      y + Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'),
    )
  }
  for (const id of ['gate-x', 'gate-y'])
    $(id).onchange = () => pointAt($('gate-x').value, $('gate-y').value)
  on('shuffle', () => {
    const rand = (n) => Math.floor(Math.random() * (2 * n + 1)) - n
    for (let i = 0; i < 12; i++) routeDraft[i] = [rand(16), rand(8)]
    gateFocus(0)
    noteSettings()
  })
  gateFocus(0)
} else $('focal').oninput = () => ($('fnumber').textContent = $('focal').value)
function askWorker(config) {
  return new Promise((resolve, reject) => {
    const source = $('compiler-source').textContent
    const uri = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    let w
    const dispose = () => {
      if (w) w.terminate()
      URL.revokeObjectURL(uri)
    }
    try {
      w = new Worker(uri)
      w.onerror = (e) => {
        dispose()
        reject(new Error(e.message || 'Unable to run this browser’s compiler worker.'))
      }
      w.onmessage = (e) => {
        dispose()
        if (e.data.error) reject(Error(e.data.error))
        else resolve(e.data)
      }
      w.postMessage(config)
    } catch (e) {
      dispose()
      reject(e)
    }
  })
}
on('compile', async () => {
  const name = $('custom-name').value.trim()
  const config = {
    name,
    mode: toolKind,
    ...(labEdition
      ? { focal: +$('focal').value, theme: $('theme').selectedIndex, light: $('light').selectedIndex }
      : { route: routeDraft }),
  }
  $('compile').disabled = $('original').disabled = true
  reportBuild('Compiling OpenType rules on this device…')
  if (!labEdition) pause()
  else stop()
  try {
    const { stats, bytes, solution } = await askWorker(config)
    const family = 'LocalBuild' + ++serial
    const readyFace = await new FontFace(family, bytes).load()
    resetTypeface()
    customFace = readyFace
    document.fonts.add(customFace)
    styleSheet.textContent =
      '.thumb .render,.player:not(.letters) .stage .render{font-family:' + family + '}'
    compiledFile = { name: name.replace(/ /g, ''), bytes }
    shownName.textContent = compiledFile.name + '.ttf'
    $('ttf').title = shownName.textContent
    reportBuild(
      name +
        ' · ' +
        stats.glyphs.toLocaleString('en-US') +
        ' glyphs · ' +
        (stats.bytes / 1000000).toFixed(2) +
        ' MB' +
        (labEdition ? '' : ' · Perfect route verified'),
      'success',
    )
    playEdition(solution)
    tell('Your font is running. Download it from the header.')
  } catch (e) {
    reportBuild(e.message, 'bad')
  } finally {
    $('compile').disabled = $('original').disabled = false
  }
})
on('original', () => {
  resetTypeface()
  $('custom-name').value = labEdition ? 'Facet Custom' : 'Slipstream Custom'
  if (labEdition) {
    $('focal').value = '204'
    $('fnumber').textContent = '204'
    $('light').selectedIndex = $('theme').selectedIndex = 0
  } else {
    for (const [i, p] of standardRoute.entries()) routeDraft[i] = p.slice()
    gateFocus(0)
  }
  reportBuild('Original font loaded')
  playEdition(shippedTape)
})
$('workshop').ontoggle = () => {
  if ($('workshop').open) {
    if (labEdition) stop()
    else pause()
  }
}
