import { wordmark, brand } from './brand.mjs'
import { config, licenseText, find, feature } from './data.mjs'
import { $, $$, copy, escape, fail, icon, showText } from './ui.mjs'
import { arcade, mainID } from './arcade.mjs'
import { manual } from './manual.mjs'
import { studio, hasUnsaved } from './studio.mjs'
const home = document.getElementById('app')
const nav = `<header class="mast">
 <div class="page-wrap">
 <a class="brand" href="#play" aria-label="Glyph Arcade home">${wordmark}</a>
 <nav class="main-nav" aria-label="Site">
    <a data-view="play" href="#play">Play</a>
    ${config.minimal ? '' : '<a data-view="library" href="#library">Library</a>'}
    <a data-view="guide" href="#guide">How it works</a>
 </nav>
 ${config.studio ? `<a class="btn dark sm studio-link" href="#studio">${icon('code', 19)}<span><b>Open </b>Studio</span>${icon('go', 16)}</a>` : '<span class="mono byline">By Max Bridgland</span>'}
 </div>
</header>`
const footer = `<footer class="bottom"><div class="page-wrap">
 <div>${brand} <span>Glyph Arcade by <b>Max Bridgland</b></span></div>
 <a href="#guide">How it works</a>
 <button class="link" id="licenses">Credits & licenses</button>
</div></footer>`
home.innerHTML = nav + '<main id="main" tabindex="-1"></main>' + footer
$('#licenses').onclick = async () => {
  try {
    showText(await licenseText(), 'Credits & licenses')
  } catch (e) {
    fail(e)
  }
}
const root = $('#main')
let active = null,
  oldView,
  activeID,
  lastRoute = ''
function navigate() {
  const [next, id, text] = location.hash.slice(1).split('/')
  let route = next || 'play'
  if (
    (route === 'studio' && !config.studio) ||
    (route === 'library' && config.minimal) ||
    !['guide', 'play', 'studio', 'library'].includes(route)
  )
    route = 'play'
  const view = route === 'library' ? 'play' : route
  for (const d of $$('dialog[open]')) d.close()
  active?.player?.pause()
  $$('.main-nav a').forEach((a) =>
    a.setAttribute('aria-current', a.dataset.view === route ? 'page' : 'false'),
  )
  if (view === 'play' && oldView === 'play' && route === 'library') {
    $('#library')?.scrollIntoView({ block: 'start' })
    lastRoute = route
    return
  }
  if (oldView === 'studio' && view === 'studio' && !id && active) {
    window.scrollTo(0, 0)
    return
  }
  if (oldView === 'studio' && view === 'studio' && id && active) {
    active.open(id)
    return
  }
  if (view === 'play' && oldView === 'play' && lastRoute === 'library' && id === activeID && !text) {
    window.scrollTo(0, 0)
    lastRoute = route
    return
  }
  active?.destroy?.()
  root.replaceChildren()
  document.body.dataset.view = view
  activeID = id || mainID
  if (view === 'studio') {
    document.title = 'Glyph Studio · Glyph Arcade'
    active = studio(root, id)
  } else if (view === 'guide') {
    document.title = 'How it works · Glyph Arcade'
    active = manual(root)
  } else {
    const p = find(id)
    const selected = p?.font ? p : feature
    active = arcade(root, { id: selected.id, run: text })
    document.title = selected.title + ' · Glyph Arcade'
  }
  lastRoute = route
  oldView = view
  if (route === 'library') $('#library')?.scrollIntoView({ block: 'start' })
  else window.scrollTo(0, 0)
}
window.addEventListener('hashchange', navigate)
window.addEventListener('beforeunload', (e) => {
  if (hasUnsaved()) {
    e.preventDefault()
    e.returnValue = true
  }
})
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (!a || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  if (a.getAttribute('href') === '#main') {
    e.preventDefault()
    root.focus()
    return
  }
  if (a.getAttribute('href') === location.hash) {
    e.preventDefault()
    if (location.hash === '#library') $('#library')?.scrollIntoView()
    else window.scrollTo(0, 0)
  }
})
navigate()
