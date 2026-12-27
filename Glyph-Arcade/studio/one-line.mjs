import { sourceView } from './portable.mjs'
import { feature, loadGame } from './data.mjs'
import { $, fmt, icon, modal, size } from './ui.mjs'
import { replayHTML } from '../glyph/replay.mjs'
import { filename } from '../glyph/plain.mjs'

// Show the exact file the reader can take away. No script permission is
// granted to the frame. Its CSP also restricts the font to embedded data.
export function oneLine() {
  let gone = false,
    url
  const d = modal(
    `<div class="one-head">
   <button data-dismiss class="link">${icon('back', 17)} Back</button>
   <span>${fmt(feature.demo.length)} letters · CSS playback</span>
   <div class="one-actions">
     <button class="link" data-cmd="tiny" hidden>${icon('code', 17)} 2 KB example</button>
     <a class="link" hidden>${icon('download', 17)} Save HTML</a>
   </div>
 </div>
 <div class="one-file">
  <div class="one-progress" role="status">Opening the font…</div>
  <iframe sandbox="" title="Script-free Recursor II player" hidden></iframe>
 </div>`,
    'one',
    () => {
      gone = true
      if (url) URL.revokeObjectURL(url)
    },
  )
  d.setAttribute('aria-label', 'One line of text, CSS and a font')
  const message = $('.one-progress', d),
    frame = $('iframe', d),
    a = $('a', d)
  loadGame(feature.id, (n) => (message.textContent = 'Opening the font… ' + Math.round(n * 100) + '%'))
    .then((g) => {
      if (gone) return
      const html = replayHTML(feature, g.bytes)
      const file = new Blob([html], { type: 'text/html;charset=utf-8' })
      url = URL.createObjectURL(file)
      a.href = url
      a.download = filename(feature) + '-CSS.html'
      a.hidden = false
      const button = $('[data-cmd=tiny]', d)
      button.hidden = false
      button.onclick = () => sourceView(feature, g)
      a.title = 'Save the exact standalone file · ' + size(file.size)
      frame.onload = () => {
        if (gone) return
        message.hidden = true
        frame.hidden = false
      }
      message.textContent = 'Opening the script-free page…'
      frame.src = url
    })
    .catch((e) => {
      if (!gone) message.textContent = e.message
    })
}
