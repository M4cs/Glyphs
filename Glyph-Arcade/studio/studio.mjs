import { catalog, find, feature, cover, install, projectFor, editable } from './data.mjs'
import {
  $,
  $$,
  bind,
  escape,
  fmt,
  icon,
  exitButton,
  tool,
  modal,
  size,
  download,
  toast,
  copy,
  fail,
  waitFrame,
} from './ui.mjs'
import { maxFont } from '../glyph/source.mjs'
import { saveProof } from './portable.mjs'
import { replayHTML } from '../glyph/replay.mjs'
import { filename, plainHTML } from '../glyph/plain.mjs'
import { normalize } from './tape.mjs'
import { createPlayer } from './player.mjs'
import { typeTester } from './tester.mjs'
import { help } from './arcade.mjs'
import { engine, getDraft, saveDraft, listDrafts, forgetDraft, checkShape } from './runtime.mjs'
import { editor } from './editor.mjs'
import { paintPanel } from './paint.mjs'
import { imagePanel } from './images.mjs'
import { settings } from './settings.mjs'
import { reference } from './reference.mjs'
import { inspector } from './inspector.mjs'
const panels = ['Code', 'Map', 'Sprites', 'Images', 'Game', 'Guide']
const choices = [
  'firststeps',
  'bramble',
  'dungeonii',
  'relay',
  'recursor',
  'recursorii',
  'sunvault',
  'afterburn',
  'crownfall',
]
let stash = null
function playerInfo(p, stats, reader, version) {
  const { title, width, height, description, keys, rate, clock, start, tips, demo } = p
  const meta = {
    title,
    width,
    height,
    description,
    keys: { ...keys },
    rate,
    clock,
    start,
    tips: tips?.slice(),
    demo: demo || start,
    stats,
    bitmap: stats.bitmap,
    version,
  }
  if (
    stats.bitmap &&
    Array.isArray(p.chapters) &&
    p.chapters.length === 6 &&
    p.chapters.every((c, i) => c?.at === feature.chapters[i].at) &&
    p.demo === feature.demo
  ) {
    if (reader?.variables === 60 && Object.keys(p.keys).join('') === Object.keys(feature.keys).join('')) {
      meta.id = 'recursorii'
      meta.reader = reader
      meta.chapters = p.chapters
      meta.clock ??= 't'
    }
  }
  return meta
}
function parseReplay(p) {
  if (p.demo) normalize(p, p.demo)
  if (p.clock && !Object.hasOwn(p.keys, p.clock)) throw Error('Choose a valid automatic step in Game.')
  if (p.rate != null && (!Number.isInteger(p.rate) || p.rate < 1 || p.rate > 60))
    throw Error('Set a playback rate of 1–60 in Game.')
}
async function chooseProject(select) {
  const d = modal(
    `<div class="pane">
  <div class="modalhead"><h2>Open a project</h2>${exitButton}</div>
  <div class="chooser-actions">
   <button class="btn accent sm" data-cmd="import">${icon('upload', 17)} Import file</button>
   <input type="file" hidden accept=".glyph,.ttf,.json">
   <span class="fine">Open a .glyph, a matching example font or a .ttf with source included.</span>
  </div>
  <div class="notice" role="alert"></div>
  <h3>Examples</h3>
  <div class="choices">${choices
    .map((id) => {
      const m = find(id)
      return `<button data-id="${id}"><img src="${cover(id)}" alt=""><span><b>${escape(m.title)}</b><small>${escape(m.genre)} · ${size(m.stats.bytes)}</small></span></button>`
    })
    .join('')}</div>
  <h3>Local drafts</h3><div class="drafts"></div>
 </div>`,
    'chooser',
  )
  const note = $('.notice', d),
    file = $('input[type=file]', d)
  bind(d, 'import', () => file.click())
  file.onchange = async () => {
    const f = file.files[0]
    if (!f) return
    try {
      if (f.size > maxFont) throw Error('Choose a file up to 144 MiB.')
      note.textContent = 'Opening ' + f.name + '…'
      const project = checkShape(await editable(new Uint8Array(await f.arrayBuffer())))
      if (!d.open) return
      d.close()
      select({ project })
    } catch (e) {
      note.textContent = e.message
      file.value = ''
    }
  }
  for (const b of $$('[data-id]', d))
    b.onclick = () => {
      d.close()
      select({ id: b.dataset.id })
    }
  const drafts = $('.drafts', d)
  async function refresh() {
    try {
      const entries = await listDrafts()
      drafts.innerHTML = entries.length
        ? entries
            .map(
              (item, i) => `<div class="draft">
           <button class="draft-open" data-i="${i}">${icon('folder')} <span><b>${escape(item.name)}</b>
           <small>${escape(new Date(item.time).toLocaleString())}</small></span></button>
           <button class="link" data-del="${i}">Remove</button>
       </div>`,
            )
            .join('')
        : '<p class="fine">Use Save draft to store a project in this browser.</p>'
      for (const b of $$('[data-i]', d))
        b.onclick = async () => {
          try {
            const { id } = entries[+b.dataset.i],
              p = checkShape(await getDraft(id))
            d.close()
            select({ draft: id, project: p })
          } catch (e) {
            note.textContent = e.message
          }
        }
      for (const b of $$('[data-del]', d))
        b.onclick = async () => {
          if (!b.dataset.confirm) {
            b.dataset.confirm = 'yes'
            b.textContent = 'Remove permanently?'
            setTimeout(() => {
              delete b.dataset.confirm
              b.textContent = 'Remove'
            }, 3400)
            return
          }
          await forgetDraft(entries[+b.dataset.del].id)
          refresh()
        }
    } catch {
      drafts.innerHTML =
        '<p class="fine">Local storage is unavailable here. Export your .glyph to keep a copy.</p>'
    }
  }
  refresh()
}
function projectText(p) {
  return JSON.stringify(p, null, 2)
}
function exportPanel(session, game, compiler, text, clean) {
  const p = session.p,
    name = filename(p) || 'Project'
  const d = modal(
    `<div class="pane">
  <div class="modalhead"><h2>Export</h2>${exitButton}</div>
  <p class="lead">${escape(p.title)}</p>
  ${
    clean
      ? `<label class="toggle source-toggle"><input type="checkbox" class="embed"> Include source inside the .ttf</label>
  <p class="fine">The extra table lets you reopen the font in Studio. Leave the box clear for a smaller release.</p>`
      : '<p class="notice">Build the current project to enable font and HTML export. You can always download the source.</p>'
  }
  <div class="download-list">
    <button data-cmd="font" ${clean ? '' : 'disabled'}>${icon('download')}<span><strong>${escape(name)}.ttf</strong><small>${clean ? size(game.bytes.length) + ' · ' : ''}Colour TrueType game</small></span></button>
    ${p.playhead && p.demo?.length > 1 ? '<button data-cmd="css" ' + (clean ? '' : 'disabled') + '>' + icon('play') + '<span><strong>One-line player</strong><small>Play the entire replay with CSS · No JavaScript</small></span></button>' : ''}
    ${p.playhead && p.demo?.length > 1 ? '<button data-cmd="proof" ' + (clean ? '' : 'disabled') + '>' + icon('code') + '<span><strong>Two-file proof</strong><small>ZIP · TrueType font and a tiny HTML player</small></span></button>' : ''}
    <button data-cmd="html" ${clean ? '' : 'disabled'}>${icon('code')}<span><strong>Script-free HTML</strong><small>Includes a playable font and the recorded example</small></span></button>
    <button data-cmd="current" ${clean ? '' : 'disabled'}>${icon('pin')}<span><strong>Playable checkpoint</strong><small>Script-free HTML starting at the current position</small></span></button>
    <button data-cmd="glyph">${icon('edit')}<span><strong>${escape(name)}.glyph</strong><small>Source, assets, controls and saved replay</small></span></button>
    <button data-cmd="run" ${clean ? '' : 'disabled'}>${icon('letters')}<span><strong>Save preview text</strong><small>Recreate the current position with this line</small></span></button>
  </div><p class="download-msg" role="status"></p>
 </div>`,
    'downloads',
  )
  const note = $('.download-msg', d)
  const exportFile = (id, fn) =>
    bind(d, id, async (e) => {
      const b = e.currentTarget
      b.disabled = true
      note.textContent = 'Preparing download…'
      try {
        await waitFrame()
        const msg = await fn()
        note.textContent = msg || 'Download ready.'
      } catch (e) {
        note.textContent = e.message
      } finally {
        b.disabled = false
      }
    })
  exportFile('font', async () => {
    const bytes = $('.embed', d)?.checked ? (await compiler.run('embed')).bytes : game.bytes
    download(bytes, name + '.ttf', 'font/ttf')
    return fmt(bytes.length) + ' bytes · ' + name + '.ttf'
  })
  exportFile('glyph', () => download(projectText(p), name + '.glyph', 'application/json'))
  exportFile('proof', async () => {
    const bytes = $('.embed', d)?.checked ? (await compiler.run('embed')).bytes : game.bytes
    saveProof(p, bytes)
    return 'Extract both files together and open the HTML in Chrome or Edge.'
  })
  exportFile('css', () => download(replayHTML(p, game.bytes), name + '-CSS.html', 'text/html'))
  exportFile('html', () => download(plainHTML(p, game.bytes), name + '-plain.html', 'text/html'))
  exportFile('current', () =>
    download(plainHTML(p, game.bytes, text), name + '-checkpoint.html', 'text/html'),
  )
  exportFile('run', () => download(text, name + '-save.txt', 'text/plain'))
}
export function studio(root, id) {
  const signal = new AbortController()
  let alive = true,
    serial = 0,
    session = null,
    built = -1,
    busy = false,
    panel,
    player,
    inspectorAPI,
    compiler,
    game,
    job,
    error = null
  const q = (s) => $(s, root)
  const hook = (k, fn) => bind(root, k, fn)
  root.innerHTML = `<div class="studio-wrap">
   <div class="studio-toolbar">
     <h1>Glyph <em>Studio</em></h1>
     <div class="toolbar-group">
       <button class="link" data-cmd="new">${icon('plus', 17)} New</button>
       <button class="link" data-cmd="open">${icon('folder', 17)} Open</button>
       <button class="link" data-cmd="draft">${icon('save', 17)} Save draft</button>
     </div>
     <span class="flex"></span>
     <div class="toolbar-group main-actions">
       <button class="btn accent sm" data-cmd="build" title="Compile the game · Ctrl + Enter">${icon('play', 16)} Build</button>
       <button class="btn light sm" data-cmd="export">${icon('download', 17)} Export</button>
     </div>
   </div>
   <div class="workspace">
    <div class="source-panel">
     <div class="work-title">
      <button data-cmd="pick" class="open-name">${icon('folder', 19)} <span>Opening…</span> ${icon('chev', 15)}</button>
      <span class="save-state mono"></span>
     </div>
     <div class="switches panel-tabs">${panels.map((x) => `<button data-panel="${x}" aria-pressed="false">${x}</button>`).join('')}</div>
     <section class="tools"></section>
    </div>
    <div class="studio-right">
      <div class="build-state" aria-live="polite"></div>
      <div class="work-game"></div>
      <div class="preview-actions" hidden>
         <button class="link" data-cmd="demo">${icon('play', 14)} Run example</button>
         <button class="link" data-cmd="copy">${icon('copy', 15)} Copy letters</button>
         <button class="link" data-cmd="tester">${icon('letters', 16)} Type tester</button>
      </div>
      <div class="inspect"></div>
    </div>
   </div>
 </div>`
  const tabs = $$('.panel-tabs button', root),
    tools = q('.tools'),
    preview = q('.work-game'),
    state = q('.build-state'),
    previewActions = q('.preview-actions')
  const btn = (k) => q('[data-cmd="' + k + '"]')
  const clean = () => !!session && !!game && built === session.revision
  const current = () => player?.tape.text || session.p.start
  function title() {
    if (!session) return
    $('.open-name span', root).textContent = (session.p.title || 'Untitled') + '.glyph'
    const s = q('.save-state')
    s.textContent = session.modified
      ? 'Unsaved'
      : session.draft
        ? 'Saved locally'
        : session.id
          ? 'Example'
          : 'Imported'
    s.classList.toggle('changed', session.modified)
  }
  function status(text, mode = '') {
    state.className = 'build-state ' + mode
    state.replaceChildren()
    const s = document.createElement('span')
    s.textContent = text
    state.append(s)
  }
  function dirty() {
    if (!session || !alive) return
    session.modified = true
    session.revision++
    title()
    if (!busy)
      status(game ? 'Edited · Build to update the preview' : 'Build to preview this project', 'stale')
  }
  function select(name, line = 0, col = 1) {
    if (!session) return
    session.tab = name
    const { p, memory } = session
    panel?.destroy?.()
    panel = null
    tools.replaceChildren()
    tools.dataset.panel = name
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.panel === name)))
    try {
      if (name === 'Code') {
        panel = editor(tools, p, dirty, memory)
        if (error?.line) panel.errorLine(error.line)
        if (line) panel.jump(line, col)
      }
      if (name === 'Map' || name === 'Sprites')
        panel = paintPanel(tools, p, dirty, memory, name === 'Map')
      if (name === 'Images') panel = imagePanel(tools, p, dirty, memory)
      if (name === 'Game') panel = settings(tools, p, dirty, current)
      if (name === 'Guide') panel = reference(tools)
    } catch (e) {
      tools.textContent = e.message
    }
  }
  tabs.forEach(
    (b) =>
      (b.onclick = () => {
        player?.pause()
        select(b.dataset.panel)
      }),
  )
  const jump = (line, col = 1) => {
    select('Code', line, col)
    tools.scrollIntoView({ block: 'nearest' })
  }
  function setBusy(b) {
    busy = b
    btn('build').innerHTML = icon(b ? 'stop' : 'play', 16) + (b ? ' Cancel' : ' Build')
    btn('build').title = b ? 'Stop this build' : 'Compile the game · Ctrl + Enter'
  }

  function disposeGame() {
    player?.destroy()
    player = null
    inspectorAPI?.destroy()
    inspectorAPI = null
    compiler?.close()
    compiler = null
    game?.remove()
    game = null
    q('.inspect').replaceChildren()
    previewActions.hidden = true
    preview.replaceChildren()
    built = -1
  }
  function tester() {
    if (!player) return
    player.pause()
    typeTester({
      game,
      text: current(),
      history: player.tape.line,
      apply: (s, line) => player.load(s, line),
    })
  }
  function mount(g, runtime, result, revision) {
    const { stats, variables, version } = result
    const oldText = player?.tape.text || session.history
    disposeGame()
    game = g
    compiler = runtime
    const p = g.meta
    let initial = p.start
    if (oldText)
      try {
        initial = normalize(p, oldText)
      } catch {}
    player = createPlayer(preview, {
      project: p,
      initial,
      eager: true,
      requestGame: () => g,
      onChange: (text) => {
        if (!alive) return
        session.history = text
        inspectorAPI?.changed()
      },
      onText: tester,
      onHelp: (_, act) => help(p, act),
      active: () =>
        !document.activeElement.closest('.source-panel, .studio-toolbar') &&
        preview.getBoundingClientRect().bottom > 0,
    })
    previewActions.hidden = false
    btn('demo').disabled = !p.demo || p.demo.length <= 1
    built = revision
    inspectorAPI = inspector(q('.inspect'), {
      compiler,
      meta: p,
      version,
      vars: variables,
      getText: current,
      jump,
      pause: () => player.pause(),
    })
    if (clean()) {
      status('Built in ' + fmt(stats.ms) + ' ms', 'success')
      const note = document.createElement('span')
      note.className = 'fine'
      note.textContent = fmt(stats.glyphs) + ' glyphs · ' + size(stats.bytes)
      state.append(note)
    } else status('Edited during build · Build again to update', 'stale')
  }
  function cancel() {
    serial++
    job?.close()
    job = null
    setBusy(false)
    status('Build cancelled', 'stale')
  }
  async function build() {
    if (!session) return
    if (busy) {
      cancel()
      return
    }
    const run = ++serial,
      { p, revision } = session
    setBusy(true)
    player?.pause()
    status('Compiling ' + (filename(p) || 'Game') + '.ttf…', 'pending')
    error = null
    panel?.errorLine?.(0)
    let worker
    try {
      checkShape(p)
      parseReplay(p)
      worker = job = engine()
      // Snapshot the inputs used by the player separately from the editable source.
      const snapshot = { ...p, keys: { ...p.keys }, tips: p.tips?.slice() }
      const result = await worker.run('build', { project: p })
      if (run !== serial || !alive) {
        worker.close()
        return
      }
      const g = await install(
        result.bytes,
        playerInfo(snapshot, result.stats, result.reader, result.version),
      )
      if (run !== serial || !alive) {
        g.remove()
        worker.close()
        return
      }
      mount(g, worker, result, revision)
    } catch (e) {
      worker?.close()
      if (run !== serial || !alive) return
      error = e
      status(e.message, 'bad')
      const button = document.createElement('button')
      if (e.line) {
        button.className = 'link'
        button.textContent = 'Go to line ' + e.line
        button.onclick = () => jump(e.line, e.col)
        state.append(button)
        panel?.errorLine?.(e.line)
      }
      if (game) {
        const detail = document.createElement('small')
        detail.textContent = 'Showing the last successful build.'
        state.append(detail)
      }
    } finally {
      if (run === serial && alive) {
        job = null
        setBusy(false)
      }
    }
  }
  async function save() {
    if (!session) return
    const s = session,
      rev = s.revision
    const button = btn('draft')
    button.disabled = true
    try {
      const id = await saveDraft(s.p, s.draft)
      s.draft = id
      if (s.revision === rev) s.modified = false
      if (alive) {
        title()
        toast('Draft saved on this device.')
      }
    } finally {
      button.disabled = false
    }
  }
  function safeSwitch(next) {
    if (!session?.modified) {
      next()
      return
    }
    const d = modal(
      `<div class="pane"><div class="modalhead"><h2>Keep your changes?</h2>${exitButton}</div>
       <p>${escape(session.p.title || 'This project')} has unsaved edits. Save a local draft before switching projects.</p>
       <div class="dialog-actions">
          <button class="link" data-cmd="discard">Discard edits</button><button class="btn light sm" data-dismiss>Cancel</button>
          <button class="btn accent sm" data-cmd="save">Save draft</button>
       </div><p class="notice"></p></div>`,
      'small-modal',
    )
    bind(d, 'discard', () => {
      d.close()
      next()
    })
    bind(d, 'save', async (e) => {
      const button = e.currentTarget
      button.disabled = true
      try {
        await save()
        if (d.open) {
          d.close()
          next()
        }
      } catch (e) {
        $('.notice', d).textContent = e.message
        button.disabled = false
      }
    })
  }
  async function load(info) {
    const token = ++serial
    if (busy) {
      job?.close()
      job = null
      setBusy(false)
    }
    player?.pause()
    try {
      const { id, draft, project, resume } = info
      const data =
        resume?.p ||
        project ||
        (await projectFor(id, (n) => {
          if (alive && token === serial)
            status('Reading embedded artwork… ' + Math.round(n * 100) + '%', 'pending')
        }))
      if (!alive || token !== serial) return
      checkShape(data)
      panel?.destroy?.()
      panel = null
      disposeGame()
      error = null
      session = resume || { p: data, id, draft, modified: false, revision: 0, memory: {}, tab: 'Code' }
      stash = session
      if (!resume && info.fresh) {
        session.p.title = 'My Game'
        session.id = null
        session.modified = true
      }
      if (session.id && location.hash.startsWith('#studio'))
        history.replaceState(null, '', '#studio/' + session.id)
      else if (location.hash.startsWith('#studio/')) history.replaceState(null, '', '#studio')
      title()
      select(session.tab)
      await build()
    } catch (e) {
      if (alive && token === serial) status(e.message, 'bad')
    }
  }
  function open(key) {
    if (!choices.includes(key)) return
    if (key === session?.id) return
    safeSwitch(() => load({ id: key }))
  }
  function choose() {
    player?.pause()
    chooseProject((info) => {
      if (alive) safeSwitch(() => load(info))
    })
  }
  hook('pick', choose)
  hook('open', choose)
  hook('new', () => {
    player?.pause()
    safeSwitch(() => load({ id: 'firststeps', fresh: true }))
  })
  hook('draft', () => save().catch(fail))
  hook('build', build)
  hook('demo', () => {
    if (!player) return
    player.demo()
    player.focus()
  })
  hook('copy', () => copy(current(), 'Preview letters copied'))
  hook('tester', tester)
  hook('export', () => {
    if (!session) return
    player?.pause()
    exportPanel(session, game, compiler, current(), clean())
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (!$('dialog[open]') && (e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.key === 'Enter') {
          e.preventDefault()
          if (!busy) build()
        }
        if (e.key.toLowerCase() === 's') {
          e.preventDefault()
          save().catch(fail)
        }
      }
    },
    { signal: signal.signal },
  )
  if (stash) {
    if (!id || id === stash.id || !choices.includes(id)) load({ resume: stash })
    else if (stash.modified) {
      load({ resume: stash })
      open(id)
    } else load({ id })
  } else load({ id: choices.includes(id) ? id : 'bramble' })
  return {
    open,
    destroy() {
      alive = false
      serial++
      signal.abort()
      panel?.destroy?.()
      job?.close()
      if (session) stash = session
      disposeGame()
    },
  }
}
export function hasUnsaved() {
  return !!stash?.modified
}
