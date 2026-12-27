import {
  $,
  $$,
  bind,
  clamp,
  copy,
  escape,
  fitFrame,
  fmt,
  icon,
  slider,
  toast,
  tool,
  tooltip,
} from './ui.mjs'
import { feature, config, loadGame, find } from './data.mjs'
import { oneLine } from './one-line.mjs'
import { lookInside } from './inside.mjs'
import { brand } from './brand.mjs'
const cuts = [
  {
    name: 'Sun Vault',
    i: 144,
    end: 365,
    what: 'Skip the first shot at the second guardian. The same walk leaves you behind a locked gate while the original run reaches the race.',
  },
  {
    name: 'Afterburn',
    i: 364,
    end: 668,
    what: 'Hold back on the first boost. At letter 668 one car has crossed the finish line and the other is still chasing three rivals.',
  },
  {
    name: 'Crownfall',
    i: 1007,
    end: 1141,
    what: 'Miss one shield. The dragon destroys a tower and survives the last volley. In the original run your city ends up inside the monitor.',
  },
]
export function divergence(root) {
  let cut = cuts[2],
    at = cut.end,
    pos = cut.i,
    replacement = 't'
  const p = feature,
    source = p.demo
  const q = (s) => $(s, root)
  const hook = (k, fn) => bind(root, k, fn)
  let alive = true,
    loaded = false,
    playing = false,
    raf,
    start,
    clean = []
  root.innerHTML = `<div class="fork-top">
   <div class="filters" role="group" aria-label="Comparison">
    ${cuts.map((c, i) => `<button data-index="${i}" aria-pressed="${c === cut}">${c.name}</button>`).join('')}
   </div>
   <div class="change">
    <label>Letter <input class="position" type="number" min="2" max="${at}" value="${pos + 1}" step="1"></label>
    <span class="was"></span>${icon('right', 17)}
    <select class="replace" aria-label="Replace this letter">${Object.keys(p.keys)
      .map((k) => `<option value="${k}">${k}</option>`)
      .join('')}</select>
   </div>
 </div>
 <div class="pair">
    ${['Original run', 'Your edit']
      .map(
        (x, i) => `<article>
       <div class="fork-screen"><div class="game-line" translate="no" spellcheck="false" dir="ltr"></div><div class="loading">Opening font…</div></div>
       <div class="fork-note">
         <div><strong>${x}</strong><code></code></div>
         ${tool('copy' + i, 'copy', 'Copy ' + x.toLowerCase())}
         <a class="btn sm light" href="#play">Play ${icon('right', 16)}</a>
       </div>
    </article>`,
      )
      .join('')}
 </div>
 <div class="sync">
   <button class="btn sm accent" data-cmd="compare">${icon('play', 16)} Replay both</button>
   <input type="range" min="1" max="${at}" step="1" value="${at}" class="scrub" aria-label="Letters shown in both runs">
   <span class="mono"></span>
 </div><p class="result"></p>`
  const nodes = $$('.game-line', root),
    inputs = $$('.fork-note code', root),
    links = $$('.fork-note a', root)
  const diff = q('.replace'),
    num = q('.position'),
    btn = q('[data-cmd="compare"]'),
    scrub = q('.scrub')
  for (const [i, line] of nodes.entries()) {
    Object.assign(line.style, {
      width: p.width + 'px',
      height: p.height + 'px',
      fontSize: p.height + 'px',
    })
    line.hidden = true
    clean.push(fitFrame(line.parentElement, line, p.width, p.height))
    hook('copy' + i, async () => {
      await copy(line.textContent)
    })
  }
  function draw() {
    const edited = source.slice(0, pos) + replacement + source.slice(pos + 1)
    for (const [i, run] of [source, edited].entries()) {
      const s = run.slice(0, at)
      if (nodes[i].textContent !== s) nodes[i].textContent = s
      links[i].href = '#play/' + p.id + '/' + s
      const raw =
        run.slice(Math.max(0, pos - 6), pos) +
        '<mark>' +
        run[pos] +
        '</mark>' +
        run.slice(pos + 1, Math.min(cut.end, pos + 7))
      inputs[i].innerHTML = raw
    }
    slider(scrub, at - 1, cut.end - 1)
    q('.sync span').textContent = fmt(at) + ' / ' + fmt(cut.end)
    q('.was').textContent = source[pos]
    num.value = pos + 1
    num.max = cut.end
    diff.value = replacement
    const changed = source[pos] !== replacement
    q('.result').textContent = !changed
      ? 'The two lines match. Pick another letter to change the second run.'
      : at <= pos
        ? 'The two inputs still match. The edit takes effect at letter ' + fmt(pos + 1) + '.'
        : pos === cut.i && replacement === 't'
          ? cut.what
          : 'Same font, same length, one different move. Some moves land you in the same place.'
  }
  function pause() {
    cancelAnimationFrame(raf)
    playing = false
    btn.innerHTML = icon('play', 16) + ' Replay both'
  }
  function frame(now) {
    if (!alive || !playing) return
    const next = Math.min(cut.end, Math.floor((now - start) * 0.023))
    if (next > at) {
      at = next
      draw()
    }
    if (at === cut.end) pause()
    else raf = requestAnimationFrame(frame)
  }
  btn.onclick = () => {
    if (playing) {
      pause()
      return
    }
    if (!loaded) return
    if (at === cut.end || at < pos - 60) at = Math.max(1, pos - 24)
    draw()
    start = performance.now() - at / 0.023
    playing = true
    btn.innerHTML = icon('pause', 16) + ' Pause both'
    raf = requestAnimationFrame(frame)
  }
  const tabs = $$('[data-index]', root)
  for (const [i, button] of tabs.entries())
    button.onclick = () => {
      pause()
      cut = cuts[i]
      pos = cut.i
      replacement = 't'
      at = cut.end
      tabs.forEach((el) => el.setAttribute('aria-pressed', String(el === button)))
      draw()
    }
  num.onchange = () => {
    pause()
    pos = clamp(Math.round(num.valueAsNumber || 2), 2, cut.end) - 1
    if (replacement === source[pos]) replacement = source[pos] === 't' ? 'f' : 't'
    at = cut.end
    draw()
  }
  diff.onchange = () => {
    pause()
    replacement = diff.value
    at = cut.end
    draw()
  }
  scrub.oninput = () => {
    pause()
    at = scrub.valueAsNumber + 1
    draw()
  }
  draw()
  btn.disabled = true
  function ready() {
    loadGame(p.id, (n) => {
      for (const el of $$('.loading', root)) el.textContent = 'Opening font… ' + Math.round(n * 100) + '%'
    })
      .then((g) => {
        if (!alive) return
        for (const line of nodes) {
          line.style.fontFamily = g.family
          line.hidden = false
          $('.loading', line.parentElement).hidden = true
        }
        loaded = true
        btn.disabled = false
      })
      .catch((e) => {
        for (const el of $$('.loading', root)) {
          el.innerHTML = '<button class="btn light">Retry</button>'
          $('button', el).onclick = ready
        }
        toast(e.message, true)
      })
  }
  ready()
  return () => {
    alive = false
    pause()
    clean.forEach((stop) => stop())
  }
}
export function manual(root) {
  root.innerHTML = `<div class="page-wrap guide">
 <a class="link" href="#play">${icon('back', 18)} Back to play</a>
 <header class="guide-heading">
   <div class="eyebrow"><i></i> How it works</div>
   <h1>One letter. <em>Two endings.</em></h1>
   <p>Both lines use Recursor II. Change one move, keep every other letter the same and watch what happens. You can play either version.</p>
 </header>
 <section class="fork" aria-label="Try changing a single letter"></section>
 <section class="explanation">
   <h2>Where’s the game?</h2>
   <div class="answer"><div class="mono">01 / Type</div>
     <div><h3>The letters are your moves.</h3>
     <p>Some fonts turn <code>f</code> and <code>i</code> into a single joined shape. Recursor II takes that same idea further. A beginning <code>x</code> stands for the starting world. Add <code>w</code> to step forward. The font swaps in the shapes for your new view.</p>
     <div class="example"><code>x</code> ${icon('right')} <code>xw</code> ${icon('right')} <code>xww</code> ${icon('right')} <code>xwwf</code> <a href="#play/recursorii/xwwf">Try it ${icon('go', 16)}</a></div></div>
   </div>
   <div class="answer"><div class="mono">02 / Remember</div>
     <div><h3>The line is your save file.</h3>
     <p>Imagine 60 tiny counters. Some hold your location and health. A dozen remember the buildings in your city. The font represents the numbers with invisible glyphs. Each letter changes the counters, and the next letter reads them.</p>
     <p>The text shaper can rebuild a world from the beginning of the line. Delete the last letter to undo a move. Copy the line and you can hand someone else your exact position.</p></div>
   </div>
   <div class="answer"><div class="mono">03 / Draw</div>
     <div><h3>The pictures are glyphs, too.</h3>
     <p>The 3D scenes were rendered ahead of time. The font holds panoramic views, track sections, characters, effects and interface pieces. It chooses and positions those parts as you type. The island on the monitor uses the buildings you actually placed.</p>
     <p>OpenType’s <code>GSUB</code> rules perform the substitutions. <code>GPOS</code> sets the positions. The <code>sbix</code> table holds PNG and JPEG artwork. The pixel games use layered vector outlines and colour palettes.</p>
     <button data-cmd="inside" class="btn dark sm" style="margin-top:18px">${icon('layers', 18)} Inside the font</button></div>
   </div>
   <div class="answer"><div class="mono">04 / Replay</div>
     <div><h3>The website supplies the clock.</h3>
     <p>During the trailer all 1,141 letters stay in place. The font’s <code>PLAY</code> axis tells it how many moves to read. The page advances that number 30 times a second, plays the soundtrack and operates the font picker at the end. The MP4 records the same sequence.</p>
     <p>Try the one-line player download in desktop Chrome or Edge. With JavaScript disabled, CSS moves the same axis. Four OpenType stylistic sets switch off scenery, sprites, effects or instruments.  Colour fonts and long contextual substitutions work differently across apps, so other editors may show missing or misplaced pieces.</p>
     <button data-cmd="one" class="btn dark sm" style="margin-top:18px">${icon('letters', 18)} Open CSS player</button></div>
   </div>
   <div class="guide-end">${brand}<h3>${config.studio ? 'Write the rules. Compile a font.' : 'Ready to take over?'}</h3>
   ${config.studio ? ' <a class="btn accent" href="#studio/firststeps">Open a starter ' + icon('right') + '</a>' : ' <a class="btn accent" href="#play">Play Recursor II ' + icon('right') + '</a>'}</div>
 </section></div>`
  bind(root, 'one', oneLine)
  bind(root, 'inside', () => lookInside({ text: feature.demo.slice(0, 963) }))
  const stop = divergence($('.fork', root))
  return { destroy: stop }
}
