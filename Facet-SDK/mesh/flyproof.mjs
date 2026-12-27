import { fixedCSS } from './clock.mjs'
// This function is also embedded in the offline player for exporting
// any flight. The resulting document contains zero script elements.
export function flightProof(text, url, fps = 16) {
  const n = text.indexOf('T') - 1
  const length = Math.max(1, n)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; font-src 'self' data:">
<title>Slipstream.ttf • An entire flight in one line</title>
<style>
@font-face{font-family:Slipstream;src:url("${url}") format("truetype")}
*{box-sizing:border-box}
body{max-width:1110px;margin:auto;padding:26px 5vw;background:#f7f5ee;color:#1d1d1b;font:16px/1.45 system-ui,sans-serif}
header,section,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px}
header{border-bottom:2px solid;padding-bottom:14px}
b,strong{font-weight:700}
code{font:600 13px/1.45 Consolas,monospace}
h1{font-size:clamp(35px,6vw,68px);line-height:1;letter-spacing:-.07em;margin:24px 0}
em{font-style:normal;color:#ef491d}
main{border-radius:12px;overflow:hidden;box-shadow:0 4px #0c1424;border:2px solid #101829;color:white;background:#101829}
figure{margin:0;container-type:inline-size;aspect-ratio:16/9;overflow:hidden;position:relative}
pre{position:absolute;inset:0;color:white;font:56.25cqw/1 Slipstream;overflow:hidden;letter-spacing:0;white-space:pre;margin:0;font-kerning:normal;font-feature-settings:"rlig" 1,"kern" 1;font-variation-settings:"PLAY" 0;animation:fly ${length / fps}s steps(${length},end) 0.6s 1 both}
main:not(:has(#raw:checked)) pre{font-size:648px;width:1152px;height:648px;transform-origin:top left;transform:scale(tan(atan2(100cqw,1152px)));will-change:transform}
@keyframes fly{from{font-variation-settings:"PLAY" 0}to{font-variation-settings:"PLAY" ${n}}}
main:has(#pause:checked) pre{animation-play-state:paused}
main:has(#rewind:checked) pre{animation:none}
main:has(#all:checked) pre{animation:none;font-variation-settings:"PLAY" 385}
main:has(#edges:checked) pre{font-feature-settings:"rlig" 1,"kern" 1,"ss01" 1}
main:has(#raw:checked) pre{font:clamp(14px,1.8cqw,24px)/1.42 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;padding:4%;color:#75ffdb}
section{padding:14px 17px;background:#1a293f;justify-content:flex-start}
label{display:flex;gap:6px;align-items:center;font-size:15px;font-weight:600;cursor:pointer}
input{width:18px;height:18px;accent-color:#ff5a2e;margin:0}
section code{margin-left:auto}
footer{margin:24px 0 0}
p{max-width:84ch;margin:.65em 0}
@media(max-width:650px){body{padding:18px 4vw}label{font-size:14px}section{padding:12px;gap:12px}section code{display:none}header code,footer code{font-size:11px}footer{gap:4px}}
@media(prefers-reduced-motion:reduce){pre{animation-play-state:paused}}
${url.startsWith('data:') ? fixedCSS(true, n) : ''}
</style>
</head>
<body>
<header><strong>Glyph Arcade</strong><code>3D FLIGHT / NO JAVASCRIPT</code></header>
<h1>Slipstream<em>.ttf</em></h1>
<main>
<figure><pre id="flight" contenteditable="plaintext-only" translate="no" autocapitalize="off" spellcheck="false" aria-label="Flight text">${text}</pre></figure>
<section>
<label><input type="checkbox" id="pause">Pause</label>
<label><input type="checkbox" id="rewind">Rewind</label>
<label><input type="checkbox" id="all">All keys</label>
<label><input type="checkbox" id="edges">Edges</label>
<label><input type="checkbox" id="raw">Letters</label>
<code>${n} INPUTS</code>
</section>
</main>
<footer><strong>One line. One TrueType font.</strong><code>GSUB + GPOS + COLR</code></footer>
<p>Toggle <b>Rewind</b> on and off to replay. <b>All keys</b> jumps to the result. <b>Letters</b> changes the typeface on the same editable line.</p>
<p>To take control, check <b>All keys</b> and <b>Letters</b>. Delete the lowercase moves between the initial <b>x</b> and the first capital <b>T</b>. Keep the geometry from <b>T</b> through <b>H</b> intact. Each new lowercase letter after the x advances one step. Switch Letters off to see the result.</p>
<p>Steer with <b>a d w s</b>, use <b>q e z c</b> for diagonals or <b>b</b> to coast. The font tests alignment on step 23 of every 32. A perfect pass is worth 500 points. Reload to restore the saved run.</p>
</body></html>`
}
