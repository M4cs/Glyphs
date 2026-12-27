import { proof } from './proof.mjs'
import { $, bind, copy, escape, exitButton, fitFrame, icon, modal, slider, toast, tool } from './ui.mjs'
import { Tape, normalize } from './tape.mjs'
import { keyOf } from './player.mjs'
export function typeTester({ game, text, history, apply }) {
  const p = game.meta
  const tape = new Tape(p, text)
  if (history?.startsWith(text)) tape.load(text, history)
  let release
  const d = modal(
    `
 <div class="test-head">
   <p>${icon('letters', 22)}<b>Switch fonts.</b> <span>Type a move or paste another run.</span></p>
   ${exitButton}
 </div>
 <div class="test-area"><div class="test-sheet"></div></div>
 <div class="test-controls">
   <div class="letter-row"><span class="mono">Text</span>
     <input class="field" autocapitalize="off" autocomplete="off" spellcheck="false" dir="ltr" aria-label="Editable replay text">
     ${tool('copy', 'copy', 'Copy the current letters')}
   </div>
   <div class="note" role="alert" hidden></div>
   <div class="test-range">
     ${tool('prev', 'prev', 'Delete last letter')}
     <input type="range" min="0" step="1" class="scrub" aria-label="Letters to display">
     ${tool('next', 'next', 'Restore next letter')}
     <button class="link" data-cmd="demo">Load replay</button>
     <button class="btn dark" data-cmd="apply">Play from here ${icon('right', 17)}</button>
   </div>
 </div>`,
    'tester',
    () => release?.(),
  )
  const sheet = $('.test-sheet', d),
    scrub = $('.scrub', d),
    letters = $('.field', d)
  const hint = $('.note', d),
    applyButton = $('[data-cmd="apply"]', d)
  const view = proof(sheet, {
    project: p,
    face: game.family,
    history: text,
    callback: (raw) => {
      $('.pr-hint', d).textContent = raw ? 'One line of text' : 'Change the font'
      $('.pr-hold', d).textContent = raw ? 'Edit below' : 'Type to play'
      view.screen.scrollTop = 0
    },
  })
  if (p.bitmap) {
    view.root.classList.add('bitmap-test')
    view.screen.style.setProperty('--h', p.height + 'px')
    view.screen.style.setProperty('--w', p.width + 'px')
    view.screen.style.setProperty('--fit', String(Math.min(1152 / p.width, 648 / p.height)))
  }
  const mobile = matchMedia('(max-width:720px)')
  let fit
  function resize() {
    fit?.()
    if (mobile.matches) {
      view.root.style.removeProperty('transform')
      const frame = $('.pr-frame', d)
      const ro = new ResizeObserver(() => {
        const w = frame.clientWidth,
          h = (w * p.height) / p.width
        frame.style.height = h + 'px'
        view.screen.style.setProperty('--fit', String(w / p.width))
        view.screen.style.setProperty('--line', h + 'px')
      })
      ro.observe(frame)
      fit = () => ro.disconnect()
    } else {
      $('.pr-frame', d).style.removeProperty('height')
      view.screen.style.setProperty('--line', Math.min(648, (1152 * p.height) / p.width) + 'px')
      view.screen.style.setProperty('--fit', String(Math.min(1152 / p.width, 648 / p.height)))
      fit = fitFrame(sheet, view.root, 1398, 928)
    }
  }
  resize()
  mobile.addEventListener('change', resize)
  release = () => {
    fit?.()
    mobile.removeEventListener('change', resize)
  }
  function error(e) {
    hint.textContent = e?.message || ''
    hint.hidden = !e
    letters.setAttribute('aria-invalid', String(!!e))
    applyButton.disabled = !!e
  }
  function show(follow = true) {
    error()
    view.setText(tape.text)
    if (follow) {
      letters.value = tape.text
      letters.scrollLeft = letters.scrollWidth
    }
    slider(scrub, tape.at, tape.length)
    $('[data-cmd="prev"]', d).disabled = tape.at === 0
    $('[data-cmd="next"]', d).disabled = tape.at === tape.length
  }
  letters.oninput = () => {
    try {
      tape.load(normalize(p, letters.value), tape.line)
      show(false)
    } catch (e) {
      error(e)
    }
  }
  letters.onkeydown = (e) => {
    if (e.key === 'Enter' && !applyButton.disabled) applyButton.click()
  }
  function seek(i) {
    tape.seek(i)
    show()
  }
  bind(d, 'prev', () => seek(tape.at - 1))
  bind(d, 'next', () => seek(tape.at + 1))
  bind(d, 'copy', () => copy(tape.text, 'Letters copied'))
  bind(d, 'demo', () => {
    tape.load(tape.example)
    show()
  })
  scrub.oninput = () => seek(scrub.valueAsNumber)
  applyButton.onclick = () => {
    apply(tape.text, tape.line)
    d.close()
  }
  d.addEventListener('keydown', (e) => {
    if (e.target.closest('input,select,textarea')) return
    if (e.key === 'Backspace') {
      e.preventDefault()
      seek(tape.at + (e.shiftKey ? 1 : -1))
      return
    }
    const k = keyOf(e, p)
    if (k) {
      e.preventDefault()
      try {
        tape.type(k)
        show()
      } catch (e) {
        error(e)
      }
    }
  })
  show()
  $('.pr-switch', d).focus({ preventScroll: true })
  return d
}
