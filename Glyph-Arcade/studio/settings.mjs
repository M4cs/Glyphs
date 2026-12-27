import { $, $$, escape, bind, icon, tool, toast } from './ui.mjs'
import { normalize } from './tape.mjs'
export function settings(host, p, dirty, current) {
  const q = (s) => $(s, host)
  function render() {
    const word = (label, k, value, place = '', num = '') =>
      `<label>${label}<input class="field" name="${k}" ${num} autocomplete="off" value="${escape(value ?? '')}" placeholder="${escape(place)}"></label>`
    const num = (title, key, min, max) =>
      word(title, key, p[key] ?? 5, '', `type="number" required min="${min}" max="${max}" step="1"`)
    host.innerHTML = `<div class="settings">
      <h3>Cartridge</h3>
      <div class="two-fields">${word('Name', 'title', p.title)}${word('Genre', 'genre', p.genre, 'Adventure')}</div>
      <div class="two-fields">${num('Width', 'width', 32, 960)}${num('Height', 'height', 32, 720)}</div>
      <label>Instructions<textarea name="description" rows="3" class="field">${escape(p.description || '')}</textarea></label>
      <label>Tips · one per line<textarea name="tips" class="field" rows="4">${escape((p.tips || []).join('\n'))}</textarea></label>
      <div class="settings-rule"></div>
      <h3>Input</h3>
      <div class="two-fields">
       ${word('Start letter', 'start', p.start, 'x', 'maxlength="1" required pattern="[a-z]"')}
       ${num('Letters per second', 'rate', 1, 60)}
      </div>
      <label>Automatic step<select class="field" name="clock"><option value="">Off</option>${Object.entries(
        p.keys,
      )
        .map(([key, v]) => `<option value="${key}">${key} · ${escape(v)}</option>`)
        .join('')}</select></label>
      <p class="fine">The optional clock types the selected letter between your moves. It stops when you pause.</p>
      <div class="keyrows">
         ${Object.entries(p.keys)
           .map(
             ([k, v]) =>
               `<div><kbd>${k.toUpperCase()}</kbd><input aria-label="Label for ${k}" class="field" value="${escape(v)}" data-letter="${k}" maxlength="32">${tool('drop' + k, 'cross', 'Remove ' + k)}</div>`,
           )
           .join('')}
      </div>
      <div class="keyadd">
       <input class="field" aria-label="New key" maxlength="1" placeholder="a">
       <input class="field" aria-label="New action name" maxlength="32" placeholder="Action name">
       <button class="btn light sm" data-cmd="add">${icon('plus', 16)} Add</button>
      </div>
      <div class="settings-rule"></div>
      <h3>Replay</h3>
      <p class="fine">Start with ${escape(p.start)} and type the moves. The saved line travels with your project.</p>
      <textarea spellcheck="false" class="field replay" rows="5" name="demo" aria-label="Recorded run">${escape(p.demo || p.start)}</textarea>
      <label class="toggle"><input type="checkbox" id="axis" ${p.playhead ? 'checked' : ''}> Include the PLAY axis</label>
      <p class="fine">Export a variable font that plays one unchanged line. Record at least one move to enable the CSS player.</p>
      <div class="cta-row"><button class="btn sm light" data-cmd="record">Use preview run</button>
       <button class="link" data-cmd="clear">Clear moves</button></div>
    </div>`
    q('select').value = p.clock || ''
    const changed = () => {
      if (q('#axis').checked) p.playhead = Math.max(1, p.demo?.length || 1)
      else delete p.playhead
      dirty()
    }
    q('#axis').onchange = changed
    for (const input of $$('[name]', host)) {
      const key = input.name
      input.oninput = () => {
        let value = input.value
        if (input.type === 'number') value = Number(input.value)
        else if (key === 'tips') value = value.split('\n').filter(Boolean)
        else if (key === 'start') value = value.toLowerCase()
        else if (key === 'demo') value = value.toLowerCase().replace(/\s+/g, '')
        if (key === 'start' && p.demo) p.demo = q('.replay').value = value + p.demo.slice(1)
        if (key === 'clock' && !value) delete p.clock
        else p[key] = value
        changed()
      }
    }
    for (const el of $$('[data-letter]', host)) {
      const k = el.dataset.letter
      el.oninput = () => {
        p.keys[k] = el.value
        dirty()
      }
      bind(host, 'drop' + k, () => {
        if (Object.keys(p.keys).length === 1) {
          toast('Keep at least one key.', true)
          return
        }
        delete p.keys[k]
        if (p.clock === k) delete p.clock
        dirty()
        render()
      })
    }
    bind(host, 'add', () => {
      const [key, v] = $$('.keyadd input', host),
        k = key.value.toLowerCase()
      if (!/^[a-z]$/.test(k) || k === p.start || Object.hasOwn(p.keys, k)) {
        toast('Choose an unused letter from a to z.', true)
        return
      }
      p.keys[k] = v.value || 'Action'
      dirty()
      render()
    })
    bind(host, 'record', () => {
      try {
        p.demo = q('.replay').value = normalize(p, current())
        changed()
      } catch (e) {
        toast(e.message, true)
      }
    })
    bind(host, 'clear', () => {
      p.demo = q('.replay').value = p.start
      changed()
    })
  }
  render()
}
