import { brand, caret, tick } from './brand.mjs'
export function proof(host, { project, face, history, callback }) {
  const root = document.createElement('div')
  root.className = 'proof'
  root.innerHTML = `<div class="pr-header">
   <div class="pr-name">${brand}<span>Type tester</span></div>
   <div class="pr-font"><span class="pr-label">Font</span>
     <button class="pr-switch" type="button" aria-expanded="false"><span></span>${caret}</button>
     <div class="pr-list" hidden>
       <button class="pr-original" type="button">${tick}<b></b></button>
       <button class="pr-mono" type="button">${tick}<b>IBM Plex Mono</b></button>
     </div>
   </div>
   <strong class="pr-count"></strong>
 </div>
 <div class="pr-frame"><div class="pr-screen" dir="ltr" spellcheck="false" translate="no"></div></div>
 <div class="pr-foot"><div class="pr-hint">Change the font</div><div class="pr-hold">Same text</div></div>`
  const $ = (q) => root.querySelector(q)
  const toggle = $('.pr-switch'),
    list = $('.pr-list'),
    screen = $('.pr-screen')
  const label = project.title.replaceAll(' ', '') + '.ttf'
  const mono = $('.pr-mono'),
    game = $('.pr-original')
  game.querySelector('b').textContent = label
  let raw = false
  root.style.setProperty('--game', face)
  screen.style.setProperty('--line', Math.min(648, (1152 * project.height) / project.width) + 'px')
  function showList(b) {
    list.hidden = !b
    toggle.setAttribute('aria-expanded', String(b))
  }
  function setFace(toRaw, notify = true) {
    raw = toRaw
    root.classList.toggle('pr-raw', raw)
    toggle.querySelector('span').textContent = raw ? 'IBM Plex Mono' : label
    mono.classList.toggle('pr-selected', raw)
    game.classList.toggle('pr-selected', !raw)
    showList(false)
    if (callback && notify) callback(raw)
  }
  function setText(text) {
    screen.textContent = text
    root.classList.toggle('pr-long', text.length > 700)
    root.classList.toggle('pr-very-long', text.length > 1200)
    $('.pr-count').textContent =
      text.length.toLocaleString('en-US') + ' character' + (text.length === 1 ? '' : 's')
  }
  toggle.addEventListener('click', () => showList(list.hidden))
  mono.addEventListener('click', () => {
    setFace(true)
    toggle.focus({ preventScroll: true })
  })
  game.addEventListener('click', () => {
    setFace(false)
    toggle.focus({ preventScroll: true })
  })
  root.addEventListener('click', (e) => {
    if (!e.target.closest('.pr-font')) showList(false)
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !list.hidden) {
      showList(false)
      toggle.focus()
      e.stopPropagation()
    }
  })
  setText(history)
  setFace(false, false)
  host.append(root)
  return {
    root,
    screen,
    setText,
    setFace,
    showList,
    get raw() {
      return raw
    },
  }
}
