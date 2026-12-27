// No script is required to animate or edit this text.
export const paletteRules = [1, 2, 3]
  .map((n) => `@font-palette-values --tone${n}{font-family:Orbit;base-palette:${n}}`)
  .join('\n')
export const motionNames = ['Knot', 'Turntable', 'Globe', 'Helix']
export const toneNames = ['Lagoon', 'Ember', 'Pearl', 'Orchid']
export const axisFeature = (i) =>
  '\"rlig\" 1,\"kern\" 1,\"ss01\" ' +
  Number(i === 1) +
  ',\"ss02\" ' +
  Number(i === 2) +
  ',\"ss12\" ' +
  Number(i === 3)
export function wordProof(word, url, mode = 0, tone = 0) {
  if (!/^[a-zA-Z0-9.!?+#-]{1,8}$/.test(word)) throw Error('Use 1–8 letters, digits or .!?+-#')
  const options = (name, labels, pick) =>
    labels
      .map(
        (label, i) =>
          `<label><input type="radio" name="${name}" id="${name}${i}" ${i === pick ? 'checked' : ''}>${label}</label>`,
      )
      .join('')
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src 'self' file: data:; style-src 'unsafe-inline'; script-src 'none'">
<title>Orbit.ttf · Type a sculpture</title>
<style>
@font-face{font-family:Orbit;src:url("${url}") format("truetype");font-display:block}
${paletteRules}
*{box-sizing:border-box}
body{margin:0 auto;padding:3vh 5vw;max-width:1160px;font:16px/1.45 system-ui;color:#18181a;background:#f7f5ee}
header,div,section{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
header{border-bottom:1.5px solid;justify-content:space-between}
h1{margin:6px 0 12px;font-size:clamp(42px,5.1vw,74px);letter-spacing:-.075em;line-height:1}
h1 span{color:#f05021}
code{font:600 13px/1.3 Consolas,monospace}
main{margin:24px 0}
figure{container-type:inline-size;position:relative;overflow:hidden;aspect-ratio:16/9;margin:0;background:#0c1526;border-radius:16px}
pre{position:absolute;left:0;top:0;color:#c8eedb;margin:0;overflow:hidden;white-space:pre;font:648px/1 Orbit;font-kerning:normal;letter-spacing:0;width:1152px;height:648px;transform-origin:0 0;transform:scale(tan(atan2(100cqw,1152px)));animation:turn 10.666667s steps(256,end) .25s infinite both;will-change:transform;pointer-events:none;caret-color:transparent}
@keyframes turn{from{font-variation-settings:"PLAY" 0}to{font-variation-settings:"PLAY" 256}}
${motionNames.map((_, i) => 'main:has(#m' + i + ':checked) pre{font-feature-settings:' + axisFeature(i) + '}').join('\n')}
${toneNames.map((_, i) => 'main:has(#t' + i + ':checked) pre{font-palette:' + (i ? '--tone' + i : 'normal') + '}').join('\n')}
main:has(#pause:checked) pre{animation-play-state:paused}
main:has(#first:checked) pre{animation:none;font-variation-settings:"PLAY" 0}
main:has(#edit:checked) pre{animation-play-state:paused;width:100%;height:100%;font:600 13cqw/1 Consolas,monospace;letter-spacing:0;display:flex;align-items:center;justify-content:center;transform:none;user-select:text;pointer-events:auto;cursor:text;caret-color:#ff6838}
label{display:flex;gap:5px;align-items:center;cursor:pointer;font-size:15px;font-weight:560;min-height:36px}
section{padding:13px 0;border-bottom:1px solid #cfcdc6}
section code{margin-left:auto}
div{margin-top:7px}
input{width:17px;height:17px;accent-color:#ef501e;margin:0}
p{max-width:82ch}
@media(max-width:650px){header code,section code{display:none}body{font-size:15px}div,section{gap:3px 12px}label{font-size:14px}figure{border-radius:10px}}
@media(prefers-reduced-motion:reduce){main pre{animation-play-state:paused}main:has(#pause:checked) pre{animation-play-state:running}}
</style>
<header><h1>Orbit<span>.ttf</span></h1><code>GLYPH ARCADE / NO JAVASCRIPT</code></header>
<main>
<figure><pre id="word" spellcheck="false" contenteditable="plaintext-only" translate="no" autocapitalize="off" aria-label="Your word">${word}</pre></figure>
<section><label><input type="checkbox" id="pause">Play / pause</label><label><input type="checkbox" id="first">First pose</label><label><input type="checkbox" id="edit">Edit text</label><code>ONE WORD / ONE FONT</code></section>
<div>${options('m', motionNames, mode)}</div>
<div>${options('t', toneNames, tone)}</div>
</main>
<p>Check <b>Edit text</b>, select the word and replace it with one to eight letters or digits. Uncheck it to watch the new sculpture. Use <b>First pose</b> to read the letters at rest.</p>
<p>All the page sends is a word and a clock. The font builds a cloud of points from the letters and moves them with pairs of glyphs. Choose a motion to change the rules.</p>
</html>`
}
