import { $, $$, escape, fmt, icon, tool, bind, toast } from './ui.mjs'
// The highlighter never inserts markup from a cartridge. The textarea
// owns the selection and the browser's regular undo stack.
function highlight(source) {
  const token =
    /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\b(?:tick|draw|var|table|const|on|if|else|repeat|as|fn|true|false|key)\b|[a-zA-Z_]\w*(?=\()|\b(?:0x[\da-fA-F]+|\d+)\b/g
  let out = '',
    i = 0,
    n = 0
  for (const match of source.matchAll(token)) {
    if (n++ > 20000) break
    const s = match[0]
    const style =
      s[0] === '/'
        ? 'comment'
        : /^['"]/.test(s)
          ? 'str'
          : /^\d/.test(s)
            ? 'num'
            : source[match.index + s.length] === '(' && !/^(if|on|repeat)$/.test(s)
              ? 'fn'
              : 'keyword'
    out +=
      escape(source.slice(i, match.index)) + '<span class="tok-' + style + '">' + escape(s) + '</span>'
    i = match.index + s.length
  }
  return out + escape(source.slice(i)) + '\n'
}
export function editor(host, p, dirty, memory = {}) {
  host.innerHTML = `<div class="code-top">
    <span class="file-label">${icon('code', 17)} program.arc</span>
    <select aria-label="Jump to a section" class="outline"></select>
    <button class="link" data-cmd="search">Find</button>
 </div>
 <div class="finder" hidden>
    <input class="field" spellcheck="false" placeholder="Find in program" aria-label="Search code">
    <span class="hits mono"></span>
    ${tool('previous', 'prev', 'Previous result')}${tool('next', 'next', 'Next result')}${tool('close', 'cross', 'Close search')}
 </div>
 <div class="code-body">
    <div class="gutter" aria-hidden="true"></div>
    <div class="textbox">
      <pre class="tint" aria-hidden="true"></pre>
      <textarea class="source" translate="no" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off" aria-label="Game program"></textarea>
    </div>
 </div>
 <div class="code-foot"><span class="where"></span><span class="code-msg">Ctrl + Enter to build</span></div>`
  const q = (s) => $(s, host)
  const area = q('.source'),
    pre = q('.tint'),
    gutter = q('.gutter'),
    outline = q('.outline')
  const find = q('.finder input')
  let err = 0,
    previous = -1,
    frame = 0,
    outlineTimer
  const scroll = () => {
    pre.style.transform = 'translate(' + -area.scrollLeft + 'px,' + -area.scrollTop + 'px)'
    gutter.style.transform = 'translateY(' + -area.scrollTop + 'px)'
    memory.scroll = area.scrollTop
    memory.x = area.scrollLeft
  }
  function mark(n) {
    const row = gutter.children[n - 1]
    if (row) row.classList.add('err')
  }
  function cursor() {
    const s = area.value.slice(0, area.selectionStart),
      line = s.split('\n').length
    q('.where').textContent = 'Ln ' + line + '   Col ' + (s.length - s.lastIndexOf('\n'))
    if (previous !== line) {
      gutter.children[previous - 1]?.classList.remove('selected')
      gutter.children[line - 1]?.classList.add('selected')
      previous = line
    }
    memory.start = area.selectionStart
    memory.end = area.selectionEnd
  }
  function nav() {
    let html = '<option value="">Jump to…</option>'
    const items = []
    area.value.split('\n').forEach((line, i) => {
      const m = line.match(
        /^\s*(tick|draw|fn\s+\w+|\/\/\s*(?:[IV]+\. |Art layers for )[^/]+)(?:\s*[\(\{]|$)/,
      )
      if (m) items.push([i + 1, m[1]])
    })
    for (const [line, name] of items.sort(
      (a, b) => +!['tick', 'draw'].includes(a[1]) - +!['tick', 'draw'].includes(b[1]),
    )) {
      html += `<option value="${line}">${escape(name.slice(0, 55))} · ${line}</option>`
    }
    outline.innerHTML = html
  }
  function paint() {
    pre.innerHTML = highlight(area.value)
    const count = area.value.split('\n').length
    if (gutter.children.length !== count) {
      const buf = []
      for (let i = 1; i <= count; i++) buf.push('<span>' + i + '</span>')
      gutter.innerHTML = buf.join('')
      previous = -1
      if (err) mark(err)
    }
    scroll()
    cursor()
  }
  function changed() {
    p.code = area.value
    errorLine(0)
    dirty()
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(paint)
    clearTimeout(outlineTimer)
    outlineTimer = setTimeout(nav, 320)
  }
  function place(from, to) {
    area.focus({ preventScroll: true })
    area.setSelectionRange(from, to)
    const before = area.value.slice(0, from),
      n = before.split('\n').length - 1
    const x = before.length - before.lastIndexOf('\n') - 1
    const style = getComputedStyle(area)
    area.scrollTop = Math.max(0, n * parseFloat(style.lineHeight) - area.clientHeight * 0.32)
    area.scrollLeft = Math.max(0, x * parseFloat(style.fontSize) * 0.6 - area.clientWidth * 0.3)
    scroll()
    cursor()
  }
  function jump(line, col = 1) {
    const lines = area.value.split('\n')
    const from = lines.slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0)
    const base = from + Math.max(0, col - 1)
    place(base, col > 1 ? base + 1 : from + (lines[line - 1]?.length || 0))
  }
  function errorLine(line) {
    gutter.children[err - 1]?.classList.remove('err')
    err = line
    mark(line)
  }
  function insert(str) {
    if (!document.execCommand('insertText', false, str)) {
      area.setRangeText(str, area.selectionStart, area.selectionEnd, 'end')
      changed()
    }
  }
  function lookup(dir = 0) {
    if (!find.value) {
      q('.hits').textContent = ''
      return
    }
    const text = area.value.toLowerCase(),
      needle = find.value.toLowerCase(),
      hits = []
    for (let j = 0; ;) {
      j = text.indexOf(needle, j)
      if (j === -1) break
      hits.push(j)
      j += needle.length
    }
    if (!hits.length) {
      q('.hits').textContent = 'No match'
      return
    }
    let i =
      dir < 0
        ? hits.findLastIndex((j) => j < area.selectionStart)
        : hits.findIndex((j) => j >= (dir ? area.selectionEnd : area.selectionStart))
    if (i < 0) i = dir < 0 ? hits.length - 1 : 0
    place(hits[i], hits[i] + needle.length)
    q('.hits').textContent = i + 1 + ' / ' + hits.length
    if (!dir) find.focus({ preventScroll: true })
  }
  function toggle(open) {
    q('.finder').hidden = !open
    if (open) {
      find.focus()
      find.select()
    } else area.focus()
  }
  bind(host, 'search', () => toggle(true))
  bind(host, 'previous', () => lookup(-1))
  bind(host, 'next', () => lookup(1))
  bind(host, 'close', () => toggle(false))
  find.oninput = () => lookup()
  find.onkeydown = (e) => {
    if (e.key === 'Escape') toggle(false)
    if (e.key === 'Enter') {
      e.preventDefault()
      lookup(e.shiftKey ? -1 : 1)
      find.focus()
    }
  }
  outline.onchange = () => {
    if (outline.value) jump(Number(outline.value))
    outline.value = ''
  }
  area.oninput = changed
  area.onscroll = scroll
  area.onselect = cursor
  area.onkeyup = cursor
  area.onclick = cursor
  area.onkeydown = (e) => {
    const ctrl = e.ctrlKey || e.metaKey
    if (ctrl && e.key.toLowerCase() === 'f') {
      e.preventDefault()
      toggle(true)
      return
    }
    const lines = area.value.slice(0, area.selectionStart).split('\n')
    const line = lines.at(-1)
    if (ctrl && e.key === '/') {
      e.preventDefault()
      const start = area.selectionStart - line.length
      let end = area.value.indexOf('\n', area.selectionEnd)
      if (end < 0) end = area.value.length
      const lines = area.value.slice(start, end).split('\n')
      const add = !lines.every((s) => s.trimStart().startsWith('//'))
      const replacement = lines.map((s) => (add ? '// ' + s : s.replace(/^(\s*)\/\/ ?/, '$1'))).join('\n')
      area.setSelectionRange(start, end)
      insert(replacement)
      area.setSelectionRange(start, start + replacement.length)
    }
    if (e.key === 'Tab' && !e.shiftKey && !ctrl) {
      if (area.dataset.leave) {
        delete area.dataset.leave
        return
      }
      e.preventDefault()
      insert('  ')
    }
    if (e.key === 'Escape') {
      area.dataset.leave = 'yes'
      q('.code-msg').textContent = 'Press Tab to leave the editor'
    } else if (e.key !== 'Tab') {
      delete area.dataset.leave
      q('.code-msg').textContent = 'Ctrl + Enter to build'
    }
    if (e.key === 'Enter' && !ctrl && !e.altKey) {
      e.preventDefault()
      insert('\n' + (line.match(/^[ \t]*/)?.[0] || '') + (line.trimEnd().endsWith('{') ? '  ' : ''))
    }
  }
  area.value = p.code
  area.setSelectionRange(memory.start || 0, memory.end || 0)
  area.scrollTop = memory.scroll || 0
  area.scrollLeft = memory.x || 0
  paint()
  nav()
  return {
    jump,
    errorLine,
    focus: () => area.focus(),
    destroy() {
      clearTimeout(outlineTimer)
      cancelAnimationFrame(frame)
    },
  }
}
