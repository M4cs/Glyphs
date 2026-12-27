// A self-contained proof page. The exported markup contains no scripts.
export const filename = (p) => p.title.replace(/[^A-Za-z0-9_-]/g, '')
export function escape(text) {
  return String(text).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  )
}
export function base64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64')
  let s = ''
  for (let k = 0; k < bytes.length; k += 8192) s += String.fromCharCode(...bytes.subarray(k, k + 8192))
  return btoa(s)
}
export function plainHTML(project, bytes, history = project.start) {
  const p = project,
    name = escape(filename(p) + '.ttf')
  if (!history.startsWith(p.start) || ![...history.slice(1)].every((k) => Object.hasOwn(p.keys, k)))
    throw Error('Choose a valid command string')
  const keys = Object.entries(p.keys)
    .map(([key, word]) => '<span><kbd>' + escape(key) + '</kbd> ' + escape(word) + '</span>')
    .join('')
  const marker = p.start
  const bitmap = p.bitmap || Object.keys(p.images || {}).length > 0
  const native = bitmap
    ? `@supports(transform:scale(tan(atan2(10px,20px)))){
 section{position:relative;aspect-ratio:${p.width}/${p.height};overflow:clip}
 #raw:not(:checked)~section .render{position:absolute;top:0;left:0;width:${p.width}px;height:${p.height}px;
    transform-origin:0 0;will-change:transform;transform:scale(tan(atan2(100cqw,${p.width}px)))}
 #raw:not(:checked)~section #game{font-size:${p.height}px}
 section:focus-within{outline:3px solid #ffe478;outline-offset:3px}
}`
    : ''

  const uri = 'data:font/ttf;base64,' + base64(bytes)
  const description = p.description ? escape(p.description) : 'Type the keys below to advance one step.'
  return `<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>${name} · A script-free game</title>
<style>
@font-face{font-family:Game;src:url(${uri}) format('truetype');font-display:swap}
*{box-sizing:border-box}html{background:#141412;color:#fffcec;font:17px/1.45 system-ui,sans-serif}
body{max-width:1030px;width:94vw;margin:24px auto 84px}
header,nav{display:flex;align-items:center;flex-wrap:wrap;gap:12px 18px}
h1{font-size:clamp(24px,5vw,38px);letter-spacing:-.05em;margin:0 auto 0 0}
.tag,summary,label{cursor:pointer;color:#ffd04a;font-weight:650}.tag{cursor:auto;font:600 12px ui-monospace,monospace;letter-spacing:.07em}
nav{margin:16px 0 20px;font-size:15px}nav span{white-space:nowrap}
kbd{display:inline-block;padding:1px 7px;border:1px solid #817f73;border-bottom-width:3px;border-radius:6px;font:600 16px monospace}
p{max-width:76ch;color:#d4d2c8}b{color:#fff}
#raw{accent-color:#ff6a33;vertical-align:middle;width:18px;height:18px}
section{container-type:inline-size;margin:13px 0;max-width:min(100%,${Math.round(p.width * 2.7)}px);outline:2px solid #65655e}
#game{font:normal ${(100 * p.height) / p.width}cqw/1 Game;width:100%;aspect-ratio:${p.width}/${p.height};white-space:pre;overflow:hidden;
 font-feature-settings:"rlig" 1,"kern" 1;font-kerning:normal;font-synthesis:none;
 letter-spacing:0;text-transform:none;caret-color:#ff6936;direction:ltr;unicode-bidi:isolate}
#game:focus{outline:3px solid #ffe478;outline-offset:3px}
#raw:checked~section #game{font:19px/1.45 ui-monospace,monospace;background:#21211b;padding:4%;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
code{display:block;overflow-wrap:anywhere;user-select:all;background:#292823;padding:15px;color:#ffe5c2}
details{padding:10px 0}li{margin-bottom:8px}small{color:#aba99d}
${native}
</style>
<header><h1>${name}</h1><span class="tag">GLYPH ARCADE &nbsp;/&nbsp; NO JAVASCRIPT</span></header>
<p>${description}</p>
<input id="raw" type="checkbox"><label for="raw">Show editable letters</label>
<section><div class="render"><div id="game" role="textbox" aria-label="Game text" translate="no" contenteditable="plaintext-only" spellcheck="false" autocorrect="off" autocapitalize="none" autocomplete="off" dir="ltr">${escape(history)}</div></div></section>
<nav aria-label="Keys">${keys}</nav>
<p><b>Click inside the game, press End and type lowercase letters.</b> Each key is one step. Backspace rewinds. Keep the first <kbd>${escape(marker)}</kbd>, or reload to reset. Turn on “Show editable letters” to paste a run or correct a typo.</p>
${p.tips?.length ? '<details><summary>How to play</summary><ul>' + p.tips.map((t) => '<li>' + escape(t) + '</li>').join('') + '</ul></details>' : ''}
${p.demo?.length > 1 ? '<details><summary>Example run</summary><p>Copy this line. Select all the letters in the editor, paste and switch back to the game. The last letter shows the final frame. Delete letters to scrub backward.</p><code>' + escape(p.demo) + '</code></details>' : ''}
<p><small>This is one editable line with an embedded colour font. There is no automatic playback, game script or canvas here. Use desktop Chrome with normal character spacing. An app that splits the line, skips positioning or lacks colour support can display incomplete artwork.</small></p>
</html>`
}
