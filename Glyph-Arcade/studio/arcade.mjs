import { config, catalog, cover, find, loadGame, feature, cached, projectFor } from './data.mjs'
import {
  $,
  $$,
  bind,
  copy,
  download,
  escape,
  exitButton,
  fail,
  fmt,
  icon,
  modal,
  size,
  toast,
  tool,
  waitFrame,
} from './ui.mjs'
import { createPlayer } from './player.mjs'
import { typeTester } from './tester.mjs'
import { oneLine } from './one-line.mjs'
import { lookInside } from './inside.mjs'
import { theater } from './theater.mjs'
import { saveProof } from './portable.mjs'
import { replayHTML } from '../glyph/replay.mjs'
import { filename, plainHTML } from '../glyph/plain.mjs'
import { normalize } from './tape.mjs'
export const mainID = 'recursorii'
const chapterIDs = ['sunvault', 'afterburn', 'crownfall']
const seconds = ['00:00', '00:11', '00:23']
export function help(p, act) {
  const mid = p.id === mainID
  const hints = mid ? [...p.tips] : p.tips || []
  const sets = mid ? chapterIDs.map((id) => find(id)) : [p]
  const d = modal(
    `<div class="pane"><div class="modalhead"><h2>How to play</h2>${exitButton}</div>
   <p class="lead">${mid ? 'Pick a chapter or start at the temple. Press any game key to take over.' : 'Use your keyboard or tap the keys below the screen.'}</p>
   ${sets
     .map(
       (q, i) => `<details class="help-set" ${!mid || i === (act === 3 ? 2 : act) ? 'open' : ''}>
     <summary>${escape(q.title)}${icon('chev')}</summary>
     <p>${escape(mid ? hints[i].split(' — ').at(-1) : q.description || '')}</p>
     <div class="help-keys">${Object.entries(q.keys)
       .map(([k, v]) => `<span><kbd>${k.toUpperCase()}</kbd>${escape(v)}</span>`)
       .join('')}</div>
     ${q.tips?.length ? `<ul>${q.tips.map((t) => '<li>' + escape(t) + '</li>').join('')}</ul>` : ''}
   </details>`,
     )
     .join('')}
   <div class="how-bottom"><h3>One key per step</h3>
   <p>Backspace undoes one move. Shift + Backspace restores it. Use the slider to rewind, then type a different move to change the run.</p>
   ${p.clock ? '<p>Auto adds <kbd>' + escape(p.clock.toUpperCase()) + '</kbd> while you wait. Switch it off for turn-by-turn play.</p>' : ''}
   ${mid ? '<p>' + escape(hints[3]) + '</p>' : ''}
   </div></div>`,
    'help',
  )
}
export function exportGame(p, ready, text, remix) {
  const name = filename(p)
  const d = modal(
    `<div class="pane"><div class="modalhead"><h2>Take it with you</h2>${exitButton}</div>
    <p class="lead">${escape(p.title)} plays in a text field. The script-free page already has the correct font settings.</p>
    <div class="download-list">
      <button data-cmd="font">${icon('download')}<span><strong>${escape(name)}.ttf</strong><small>${size(p.stats.bytes)} · Colour TrueType game</small></span></button>
      ${p.playhead && p.demo?.length > 1 ? '<button data-cmd="css">' + icon('play') + '<span><strong>One-line player</strong><small>Replay with CSS · No JavaScript · PLAY axis</small></span></button>' : ''}
    ${p.playhead && p.demo?.length > 1 ? '<button data-cmd="proof" >' + icon('code') + '<span><strong>Two-file proof</strong><small>ZIP · TrueType font and a tiny HTML player</small></span></button>' : ''}
      <button data-cmd="plain">${icon('code')}<span><strong>Script-free HTML</strong><small>Font embedded · Opens in desktop Chrome</small></span></button>
      <button data-cmd="letters">${icon('letters')}<span><strong>Save my letters</strong><small>${fmt(text.length)} characters · Plain text</small></span></button>
      <button data-cmd="example">${icon('play')}<span><strong>Download full replay</strong><small>${fmt(p.demo.length)} characters · Plain text</small></span></button>
      ${p.source ? `<button data-cmd="source">${icon('edit')}<span><strong>Editable project</strong><small>Code and artwork · Open .glyph in Studio</small></span></button>` : ''}
    </div>
    <p class="download-msg" role="status"></p>
    <p class="fine">For best results use desktop Chrome. Apps that split a line into runs, disable ligatures or skip colour glyphs may display incomplete artwork.</p>
 </div>`,
    'downloads',
  )
  const note = $('.download-msg', d)
  const perform = (id, fn) =>
    bind(d, id, async (e) => {
      const b = e.currentTarget
      b.disabled = true
      note.textContent = 'Preparing download…'
      try {
        await waitFrame()
        await fn()
        note.textContent = 'Download ready.'
      } catch (e) {
        note.textContent = e.message
      } finally {
        b.disabled = false
      }
    })
  perform('font', async () => download((await ready()).bytes, name + '.ttf', 'font/ttf'))
  perform('proof', async () => saveProof(p, (await ready()).bytes))
  perform('css', async () =>
    download(replayHTML(p, (await ready()).bytes), name + '-CSS.html', 'text/html'),
  )
  perform('plain', async () =>
    download(plainHTML(p, (await ready()).bytes), name + '-plain.html', 'text/html'),
  )
  perform('letters', () => download(text, name + '-save.txt', 'text/plain'))
  perform('example', () => download(p.demo, name + '.txt', 'text/plain'))
  if (p.source)
    perform('source', async () => {
      const project = await projectFor(
        p.id,
        (n) => (note.textContent = 'Opening artwork… ' + Math.round(n * 100) + '%'),
      )
      download(JSON.stringify(project, null, 2), name + '.glyph', 'application/json')
    })
}
const badge = (s) => `<span class="eyebrow"><i></i>${escape(s)}</span>`
const chapters = () => `<div class="chapters">
  <div class="label divider">Jump in</div>
  ${chapterIDs
    .map((id, i) => {
      const p = find(id)
      return `<button class="chapter" data-idx="${i}">
      <img src="${cover(id)}" alt="" width="68" height="42">
      <span class="chapter-copy"><b>${escape(p.title)}</b><small>${escape(p.genre)}</small></span>
      <span class="stamp">${seconds[i]}</span>${icon('right', 19)}
     </button>`
    })
    .join('')}
</div>`
function intro(p) {
  const main = p.id === mainID
  const trailer = main
    ? `<div class="ctas">
   <button class="btn accent" data-cmd="trailer">${icon('play', 17)} Play trailer</button>
   ${config.film ? `<button class="btn light" data-cmd="film">${icon('film', 18)} Watch MP4</button>` : ''}
 </div>`
    : `<div class="ctas">
   <button class="btn accent" data-cmd="demo">${icon('play', 17)} Play demo</button>
   <button class="btn light" data-cmd="fresh">${icon('restart', 18)} New game</button>
 </div>`
  const headline = main ? 'Recursor <em>II</em>' : escape(p.title)
  const lead = main
    ? 'Three games in one font file. Play the trailer and take control at any frame.'
    : escape(p.description)
  return `<div class="intro">
  <div class="game-heading">
   ${badge(main ? 'Playable trailer' : p.genre)}
   <h1>${headline}</h1><p>${lead}</p>
  </div>
  ${trailer}
  ${
    main
      ? chapters()
      : `<div class="chapters basics">
     <div class="label divider">Field notes</div>
     <p>${escape(p.tips?.[0] || 'Press a key to begin.')}</p>
     <button class="link" data-cmd="guide">How to play ${icon('right', 16)}</button>
     <div class="file-stat mono">${escape(filename(p))}.ttf <span>${size(p.stats.bytes)}</span></div>
  </div>`
  }
 </div>`
}
const cards = () =>
  [...catalog]
    .filter((p) => !p.solo && p.id !== 'firststeps')
    .sort((a, b) => (a.id === mainID ? -1 : b.id === mainID ? 1 : 0))
function library() {
  return `<section class="library" id="library">
    <div class="section-heading">
     <h2>Game library<sup>${cards().length}</sup></h2>
     <div class="filters" aria-label="Game filters">
       <button data-filter="all" aria-pressed="true">All games</button>
       <button data-filter="editable" aria-pressed="false">Editable</button>
       <button data-filter="classic" aria-pressed="false">Classics</button>
     </div>
    </div>
    <div class="collection">
    ${cards()
      .map(
        (
          p,
          i,
        ) => `<a class="cartridge" href="#play/${p.id}" data-group="${p.classic ? 'classic' : 'editable'}">
      <div class="thumbnail">
        <img alt="" loading="lazy" src="${cover(p.id === mainID ? 'build' : p.id)}">
        <span class="card-play">${icon('play', 21)}</span>
      </div>
      <div class="caption">
         <div><b>${escape(p.title)}</b><small>${escape(p.genre)}</small></div>
         <span class="caption-arrow">${icon('go', 21)}</span>
      </div>
    </a>`,
      )
      .join('')}
    ${
      config.studio
        ? `<a href="#studio" class="maker"><div>${icon('code', 34)}<span class="mono">Glyph Studio</span></div>
        <b>Make your own game.</b><div class="mono">Open Studio ${icon('right', 24)}</div></a>`
        : ''
    }
    </div>
 </section>`
}
function tapeBar(p) {
  return `<div class="tape-block">
    <div class="tape">
     <button class="tape-view" data-cmd="tester" title="Open the type tester">
       <span class="mono">${icon('letters', 21)}<b>Live text</b></span>
       <span class="line-wrap"><span class="letters"></span><i></i></span>
     </button>
     <div class="text-tools">
       ${tool('restore', 'undo', 'Switch to the previous branch', 'switch-branch')}
       ${tool('copy', 'copy', 'Copy the current letters')}
       ${tool('share', 'link', 'Copy a link to this run')}
       <button class="btn light sm" data-cmd="type">Type tester ${icon('go', 16)}</button>
     </div>
    </div>
    <div class="file-tools">
       <span class="meta mono">${escape(filename(p))}.ttf <i>/</i> ${size(p.stats.bytes)} ${p.stats.glyphs ? '<i>/</i> ' + fmt(p.stats.glyphs) + ' glyphs' : ''}</span>
       ${p.id === mainID ? '<button class="link" data-cmd="one">' + icon('letters', 17) + ' CSS player</button>' : ''}
       ${p.id === mainID ? '<button class="link" data-cmd="inside">' + icon('layers', 17) + ' Inside the font</button>' : ''}
       ${p.id === mainID ? '<a class="link" href="#guide">' + icon('edit', 16) + ' Change one letter</a>' : ''}
       <button class="link" data-cmd="download">${icon('download', 16)} Download</button>
       ${config.studio && p.source ? `<a class="link" href="#studio/${p.id}">${icon('code', 17)} Edit in Studio</a>` : ''}
    </div>
 </div>`
}

export function arcade(root, { id, run }) {
  const p = find(id) || feature,
    featured = p === feature
  let start = p.cover
  if (!p.demo.startsWith(start)) start = p.start
  if (run)
    try {
      start = normalize(p, run)
    } catch (e) {
      fail(e)
    }
  root.innerHTML = `<div class="page-wrap">
   <section id="play" class="hero ${featured ? 'featured' : 'secondary'}">
     ${intro(p)}
     <div class="console"></div>
   </section>
   ${tapeBar(p)}
   ${!config.minimal ? library() : ''}
 </div>`
  const q = (s) => $(s, root)
  const hook = (k, fn) => bind(root, k, fn)
  const tracks = $$('.chapter', root)
  let player,
    alive = true
  function cue(index) {
    tracks.forEach((el, i) => el.setAttribute('aria-current', i === index ? 'true' : 'false'))
  }
  function update(text, tape) {
    q('.letters').textContent = text
    q('.switch-branch').hidden = !tape.surprise
  }
  const openProof = async (text) => {
    try {
      player.pause()
      const game = await player.ensure()
      if (!alive) return
      typeTester({
        game,
        text,
        history: player.tape.line,
        apply: (s, line) => {
          player.load(s, line)
          player.focus()
        },
      })
    } catch (e) {
      fail(e)
    }
  }
  player = createPlayer(q('.console'), {
    project: p,
    initial: start,
    poster: cover(p.id),
    requestGame: (fn) => loadGame(p.id, fn),
    onChange: update,
    onCue: cue,
    onText: openProof,
    onHelp: (_, act) => help(p, act),
    eager: !!(run || config.offline || cached(p.id) || p.stats.bytes < 6000000),
    active: () => q('.console').getBoundingClientRect().bottom > 55,
  })
  const show = (mode) => {
    player.pause()
    theater({
      mode,
      take: (text, key) => {
        if (!alive) return
        player.load(text)
        if (key) player.step(key)
        player.focus()
        q('.console').scrollIntoView({ block: 'nearest' })
      },
      proof: (text) => {
        if (alive) {
          player.load(text)
          openProof(text)
        }
      },
    })
  }
  hook('one', () => {
    player.pause()
    oneLine()
  })
  hook('inside', () => {
    player.pause()
    lookInside({
      text: player.tape.text,
      history: player.tape.line,
      apply: (s, line) => {
        if (alive) {
          player.load(s, line)
          player.focus()
          q('.console').scrollIntoView({ block: 'nearest' })
        }
      },
    })
  })
  hook('trailer', () => show('live'))
  hook('film', () => show('film'))
  hook('download', () => {
    player.pause()
    exportGame(p, player.ensure, player.tape.text)
  })
  hook('tester', () => openProof(player.tape.text))
  hook('type', () => openProof(player.tape.text))
  hook('copy', () => copy(player.tape.text, 'Letters copied'))
  const share = hook('share', () => {
    const link = new URL(location.href)
    link.hash = 'play/' + p.id + '/' + player.tape.text
    copy(link.href, 'Run link copied')
  })
  share.hidden = location.protocol === 'file:'
  hook('restore', () => {
    player.restore()
    player.focus()
  })
  hook('demo', () => {
    player.demo()
    player.focus()
  })
  hook('fresh', () => {
    player.jump(0)
    player.focus()
  })
  hook('guide', () => {
    player.pause()
    help(p, 0)
  })
  tracks.forEach(
    (b, i) =>
      (b.onclick = () => {
        player.jump(p.chapters[2 * i].at)
        player.focus()
        q('.console').scrollIntoView({ block: 'nearest' })
      }),
  )
  const filters = $$('[data-filter]', root)
  for (const b of filters)
    b.onclick = () => {
      filters.forEach((button) => button.setAttribute('aria-pressed', String(button === b)))
      const filter = b.dataset.filter
      for (const a of $$('.collection a', root))
        a.hidden = filter !== 'all' && (a.dataset.group || 'editable') !== filter
    }
  return {
    player,
    destroy() {
      alive = false
      player.destroy()
    },
  }
}
