import { tinyHTML } from '../glyph/tiny.mjs'
import { proofZip } from '../glyph/package.mjs'
import { filename } from '../glyph/plain.mjs'
import { $, bind, copy, download, escape, exitButton, fmt, icon, modal, size, waitFrame } from './ui.mjs'

export function saveProof(project, bytes) {
  download(proofZip(project, bytes), filename(project) + '-proof.zip', 'application/zip')
}

export function sourceView(p, game) {
  const source = tinyHTML(p)
  const [head, tail] = source.split(p.demo)
  const count = new TextEncoder().encode(source).length
  const file = filename(p)
  const code = escape(head).replace(/(&quot;PLAY&quot; \d+|steps\(\d+\)|RecursorII\.ttf)/g, '<b>$1</b>')
  const d = modal(
    `<div class="pane">
   <div class="modalhead"><h2>The 2 KB player</h2>${exitButton}</div>
   <p class="lead">The highlighted line plays all three games. CSS moves the font’s <code>PLAY</code> axis.</p>
   <div class="proof-bar"><b>${file}-tiny.html</b><span>${fmt(count)} bytes</span>
      <button class="link jump-run" data-cmd="jump">Letters ↓</button>
      <button class="link" data-cmd="copy-code">${icon('copy', 16)} Copy</button>
   </div>
   <pre tabindex="0" aria-label="Full HTML source"><code>${code}<mark>${p.demo}</mark>${escape(tail)}</code></pre>
   <div class="proof-out">
     <div><strong>${file}.ttf + HTML</strong><div class="fine">Unzip both files together and open the HTML.</div></div>
     <button data-cmd="pack" class="btn accent sm">${icon('download', 17)} Get ZIP · ${size(game.bytes.byteLength + count)}</button>
   </div>
   <p role="status" class="fine"></p>
 </div>`,
    'minimal',
  )
  const view = $('pre', d),
    mark = $('mark', view)
  const jump = bind(d, 'jump', () => {
    const letters = mark.getBoundingClientRect().top - view.getBoundingClientRect().top
    view.scrollTop = letters < view.clientHeight - 32 ? 0 : view.scrollTop + letters - 30
  })
  const update = () => {
    const y = mark.getBoundingClientRect().top - view.getBoundingClientRect().top
    jump.hidden = view.scrollHeight <= view.clientHeight
    jump.textContent = y < view.clientHeight - 32 ? 'Code ↑' : 'Letters ↓'
  }
  const watcher = new ResizeObserver(update)
  watcher.observe(view)
  view.onscroll = update
  d.addEventListener('close', () => watcher.disconnect(), { once: true })
  update()
  bind(d, 'copy-code', () => copy(source, 'HTML copied'))
  const button = bind(d, 'pack', async () => {
    button.disabled = true
    const note = $('[role="status"]', d)
    note.textContent = 'Preparing the two files…'
    try {
      await waitFrame()
      saveProof(p, game.bytes)
      note.textContent = 'Use Chrome or Edge. Check Play, then Letters. Click the screen to edit the run.'
    } catch (e) {
      note.textContent = e.message
    } finally {
      button.disabled = false
    }
  })
}
