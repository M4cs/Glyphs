import fs from 'node:fs'
import { fixedCSS } from './clock.mjs'
import { scenes } from './scenes.mjs'
export const line = (s) => s.pose + 'b'.repeat(256) + s.mesh
// This is deliberately standalone. Its entire active content is a CSS
// animation of one variation coordinate. No script, wasm, media or images.
export function proof(models, uri) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; font-src 'self' data:">
<title>Facet.ttf • The script-free proof</title>
<style>
@font-face{font-family:Facet;src:url('${uri}') format('truetype')}
*{box-sizing:border-box}
body{margin:0 auto;padding:24px 5vw 45px;max-width:1120px;background:#f8f6ef;color:#1c1b1b;font:16px/1.48 system-ui,sans-serif}
header,nav,section,footer{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
header,footer{justify-content:space-between}
header{padding-bottom:12px;border-bottom:2px solid}
strong{letter-spacing:-.04em;font-size:20px}
code{font:600 12px/1.45 Consolas,monospace;letter-spacing:.04em}
h1{font-size:clamp(42px,6vw,68px);margin:20px 0;line-height:1;letter-spacing:-.065em}
em{font-style:normal;color:#ed451a}
nav{margin:0 0 15px;gap:6px}
label{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600}
input{margin:0;width:18px;height:18px;accent-color:#ff5827}
nav label{background:#fffdf6;border:1px solid #1b1b1a;padding:7px 14px;border-radius:30px;font-size:14px}
nav label:has(:checked){background:#1b1b1a;color:white}
nav input{position:absolute;opacity:0;pointer-events:none}
nav label:has(:focus-visible){outline:3px solid #ff5827;outline-offset:2px}
nav label:hover{box-shadow:0 2px #1b1b1a}
main{border-radius:12px;overflow:hidden;border:2px solid #161820;box-shadow:0 4px #161820}
figure{aspect-ratio:16/9;container-type:inline-size;background:#101b2d;margin:0;overflow:hidden;position:relative}
pre{display:none;position:absolute;inset:0;font:56.25cqw/1 Facet;white-space:pre;color:white;margin:0;overflow:hidden;font-kerning:normal;font-feature-settings:"rlig" 1,"kern" 1;animation:turn 10.666667s steps(256) infinite;font-variation-settings:"PLAY" var(--a)}
${models.length > 1 ? models.map((s, i) => `body:has(#model${i}:checked) #view${i}{display:block}`).join('\n') : 'pre{display:block}'}
main:not(:has(#raw:checked)) pre{font-size:648px;width:1152px;height:648px;transform-origin:top left;transform:scale(tan(atan2(100cqw,1152px)));will-change:transform}
@keyframes turn{from{font-variation-settings:"PLAY" var(--a)}to{font-variation-settings:"PLAY" calc(var(--a) + 256)}}
main:has(#pause:checked) pre{animation-play-state:paused}
main:has(#home:checked) pre{animation:none}
main:has(#ends:checked) pre{font-feature-settings:"rlig" 1,"kern" 1,"ss01" 1}
main:has(#scan:checked) pre{font-feature-settings:"rlig" 1,"kern" 1,"ss02" 1}
main:has(#raw:checked) pre{font:clamp(14px,2.05cqw,22px)/1.38 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;padding:3%;color:#7df5dd;cursor:text}
section{background:#1b2a40;color:#f6f5ef;padding:14px 16px;font-size:14px}
fieldset{margin:0 0 0 auto;padding:0;border:none;display:flex;gap:12px}
footer{margin:24px 0 10px}
p{max-width:82ch;margin:.6em 0}
@media(max-width:740px){fieldset{margin:0;width:100%}header code{font-size:10px}section{gap:12px;padding:12px}nav label{padding:5px 10px;font-size:13px}footer{gap:0}}
@media(prefers-reduced-motion:reduce){pre{animation:none}}
${models.length > 1 || uri.startsWith('data:') ? fixedCSS(false) : ''}
</style>
</head>
<body>
<header><strong>Glyph Arcade</strong><code>OPENTYPE / SCRIPT-FREE PROOF</code></header>
<h1>Facet<em>.ttf</em></h1>
${models.length > 1 ? `<nav aria-label="Pick a model">${models.map((s, i) => `<label><input type="radio" name="model" id="model${i}" ${i ? '' : 'checked'}>${s.name}</label>`).join('')}</nav>` : ''}
<main>
<figure>
${models.map((s, i) => `<pre id="view${i}" style="--a:${s.pose.length - 1}" aria-label="${s.name}, ${s.faces} triangles" translate="no" spellcheck="false" contenteditable="plaintext-only">${line(s)}</pre>`).join('\n')}
</figure>
<section>
<label><input type="checkbox" id="pause">Pause</label>
<label><input type="checkbox" id="home">First frame</label>
<label><input type="checkbox" id="raw">Letters</label>
<fieldset aria-label="Drawing mode">
<label><input type="radio" name="style" id="fill" checked>Lit</label>
<label><input type="radio" name="style" id="ends">Edges</label>
<label><input type="radio" name="style" id="scan">Spans</label>
</fieldset>
</section>
</main>
<footer><strong>Every model is a line of editable text.</strong><code>GSUB + GPOS + COLR</code></footer>
<p>Turn on <b>First frame</b> and <b>Letters</b>. ${models.length > 1 ? 'On Kestrel, change' : 'Change'} the first <b>Y132</b> to <b>Y090</b>, then turn off Letters. One corner of the nose moves. Reload to restore the original.</p>
<p>The lowercase letters steer the camera. Each <b>T</b> begins a triangle. The font rotates its three vertices, divides by depth, shades the face and draws it in horizontal strips. CSS advances one number, <b>PLAY</b>, to read the next letter.</p>
</body></html>`
}
const models = scenes()
const base = 'mesh/out/'
const binary = fs.readFileSync(base + 'Facet.ttf')
fs.writeFileSync(
  base + 'Facet-noJS.html',
  proof(models, 'data:font/ttf;base64,' + binary.toString('base64')),
)
fs.writeFileSync(base + 'index.html', proof(models.slice(0, 1), 'Facet.ttf'))
fs.writeFileSync(base + 'Facet.txt', line(models[0]))
