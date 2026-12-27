import { $, $$, bind, escape, icon, fmt, size, toast, tool, download } from './ui.mjs'
import { filename } from '../glyph/plain.mjs'
const tabs = [
  ['state', 'Registers'],
  ['layers', 'Layers'],
  ['trace', 'Trace'],
  ['report', 'Font'],
]
function fontStats(meta, version) {
  const s = meta.stats
  const fields = [
    ['Font size', size(s.bytes)],
    ['Glyphs', fmt(s.glyphs)],
    ['Registers', s.variables + ' / 60'],
    ['Draw slots', s.layers + ' / 512'],
    ['Shared values', fmt(s.values)],
    ['Image glyphs', fmt(s.sprites)],
    ['Lookups', fmt(s.lookups)],
    ['Subtables', fmt(s.parts)],
    ['Art', s.bitmap ? 'Bitmap' : 'Vector'],
    ['Logic depth', s.depth],
    ['Build', fmt(s.ms) + ' ms'],
    ['HarfBuzz', version],
  ]
  return `<div class="stat-grid">${fields.map(([n, x]) => `<div><span>${n}</span><b>${x}</b></div>`).join('')}</div>
 <h4>TrueType tables</h4>
 <div class="sizes">${Object.entries(s.tables)
   .sort((a, b) => b[1] - a[1])
   .map(
     ([name, n]) => `<div>
   <code>${escape(name)}</code><div class="budget"><i style="width:${Math.max((n / s.bytes) * 100, 0.5)}%"></i></div>
   <span>${size(n)}</span></div>`,
   )
   .join('')}</div>
 <p class="fine">The variable ranges allow ${BigInt(s.combinations).toLocaleString('en-US')} combinations. This is an upper bound, including states the player may never reach.</p>`
}
export function inspector(host, { compiler, meta, version, vars, getText, jump, pause }) {
  let tab = 'state',
    last = '',
    current,
    alive = true,
    checking = false,
    working = false,
    pending = false,
    timer,
    verified = '',
    lastReport
  host.innerHTML = `<div class="inspect-header">
   <div class="stat-label"><span>${icon('pin', 18)} Inspect</span><span class="meaning">HarfBuzz ${escape(version)}</span></div>
   <button class="btn sm light" data-cmd="verify">${icon('tick', 17)} Verify run</button></div>
 <div class="verify-state" hidden></div>
 <div class="switches inspect-tabs">
 ${tabs.map(([v, s], i) => `<button data-section="${v}" aria-pressed="${i === 0}">${s}</button>`).join('')}</div>
 <div class="inspector-status" role="status"></div>
 <div class="readback"></div>`
  const q = (s) => $(s, host),
    body = q('.readback'),
    status = q('.inspector-status'),
    state = q('.verify-state')
  function value(v) {
    const x = String(v)
    return x.length > 70 ? x.slice(0, 67) + '…' : x
  }
  function render() {
    if (!alive) return
    const scroll = body.scrollTop
    const header = (titles) =>
      '<thead><tr>' + titles.map((t) => '<th>' + t + '</th>').join('') + '</tr></thead>'
    if (tab === 'report') body.innerHTML = fontStats(meta, version)
    else if (!current) {
      body.innerHTML = '<p class="fine">Checking the text…</p>'
      return
    } else if (tab === 'state') {
      body.innerHTML = `<table>${header(['Name', 'Value', 'Previous', 'Range'])}<tbody>
       ${vars
         .map(
           (v, i) => `<tr class="${current.state[i] !== current.previous[i] ? 'write' : ''}">
          <td>${escape(v.name)}</td><td>${current.state[i]}</td><td>${current.previous[i]}</td><td>${v.lo}…${v.hi}</td></tr>`,
         )
         .join('')}
       </tbody></table>`
      if (!vars.length) body.innerHTML = '<p class="fine">This program uses no persistent registers.</p>'
    } else if (tab === 'layers') {
      body.innerHTML = `<table>${header(['Glyph', 'Artwork', 'X', 'Y'])}<tbody>
       ${current.layers.map((l) => `<tr><td>${l.id}</td><td title="${escape(l.name)}">${escape(value(l.name))}</td><td>${l.x}</td><td>${l.y}</td></tr>`).join('')}
       </tbody></table>`
    } else {
      body.innerHTML = current.trace.length
        ? `<table>${header(['Line', 'Write', 'Before', 'After'])}<tbody>
       ${current.trace.map((r) => `<tr class="${r.before === r.after ? '' : 'write'}"><td><button class="jump-line" data-line="${r.line}">${r.line} ${icon('go', 12)}</button></td><td>${escape(r.name)}</td><td>${r.before}</td><td>${r.after}</td></tr>`).join('')}
       </tbody></table>`
        : '<p class="fine">No writes in the last step. Play a move to see the program trace.</p>'
      for (const el of $$('[data-line]', body)) el.onclick = () => jump(Number(el.dataset.line))
    }
    body.scrollTop = scroll
  }
  const selectors = $$('.inspect-tabs button', host)
  for (const b of selectors)
    b.onclick = () => {
      selectors.forEach((el) => el.setAttribute('aria-pressed', String(el === b)))
      tab = b.dataset.section
      body.scrollTop = 0
      render()
    }
  async function inspect() {
    if (!alive || checking) return
    const text = getText()
    if (working) {
      pending = true
      return
    }
    if (last === text && current) return
    working = true
    try {
      const result = await compiler.run('inspect', { text })
      if (!alive || getText() !== text) return
      current = result.view
      last = text
      status.className = 'inspector-status'
      status.textContent =
        fmt(text.length) +
        ' letters · ' +
        fmt(current.ids.length) +
        ' glyphs · ' +
        current.layers.length +
        ' visible layers · matched'
      render()
    } catch (e) {
      if (!alive) return
      current = null
      status.className = 'inspector-status bad'
      status.textContent = e.message
      body.replaceChildren()
    } finally {
      working = false
      if (pending) {
        pending = false
        changed()
      }
    }
  }
  function changed() {
    if (!alive) return
    if (verified && verified !== getText()) {
      verified = ''
      state.hidden = true
    }
    clearTimeout(timer)
    timer = setTimeout(inspect, 115)
  }
  const verify = bind(host, 'verify', async () => {
    if (checking) return
    pause()
    const text = getText()
    checking = true
    verify.disabled = true
    verified = ''
    state.hidden = false
    state.classList.remove('bad')
    state.innerHTML = '<span>Checking each prefix…</span><progress max="1" value="0"></progress>'
    const pg = $('progress', state)
    try {
      const { end } = await compiler.run('check', { text }, (p) => {
        pg.value = p
      })
      if (!alive) return
      verified = text
      lastReport = {
        font: meta.title,
        harfbuzz: version,
        checked: text.length,
        inputs: text,
        final: end,
        stats: meta.stats,
      }
      state.innerHTML = `<span>${fmt(text.length)} prefixes passed. All registers, layers and offsets match.</span>
       <button class="link" data-cmd="report">${icon('download', 16)} Report</button>`
      bind(state, 'report', () =>
        download(JSON.stringify(lastReport, null, 2), filename(meta) + '-check.json', 'application/json'),
      )
      if (getText() !== text) state.hidden = true
    } catch (e) {
      if (!alive) return
      state.classList.add('bad')
      state.textContent = e.message
    } finally {
      verify.disabled = false
      checking = false
      changed()
    }
  })
  changed()
  return {
    changed,
    destroy() {
      alive = false
      clearTimeout(timer)
    },
  }
}
