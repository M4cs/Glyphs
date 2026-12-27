import fs from 'node:fs'

export function proof(text,url){
 const safe=text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src 'self' data:; style-src 'unsafe-inline'; script-src 'none'">
<title>Atlas.ttf / A world in one line</title>
<style>
@font-face{font-family:Atlas;src:url("${url}") format("truetype");font-display:block}
:root{--w:min(93vw,1024px);--h:min(52.3125vw,576px)}
body{width:var(--w);margin:clamp(16px,4vh,46px) auto 40px;background:#f7f5ee;color:#171721;font:16px/1.45 system-ui}
h1{font-size:clamp(38px,5vw,68px);letter-spacing:-.075em;margin:0 0 20px;font-weight:750;line-height:1}em{font-style:normal;color:#f24a1d}
p{max-width:780px}small{font:500 12px/1.5 monospace;color:#625f56}
pre{width:var(--w);height:var(--h);margin:0 0 16px;overflow:hidden;white-space:pre;font:var(--h)/1 Atlas;letter-spacing:0;font-kerning:normal;font-feature-settings:"rlig" 1,"kern" 1;color:white;background:#12142d;user-select:none;border-radius:12px}
label{margin-right:14px;font-weight:640;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
input{accent-color:#fa5218;width:16px;height:16px;margin:0}
body:has(#spin:checked) pre{animation:develop 4.5s steps(7) infinite}
@keyframes develop{from{font-variation-settings:'PLAY' 0}60%,to{font-variation-settings:'PLAY' 7}}
body:has(#pause:checked) pre{animation-play-state:paused}
body:has(#edit:checked) pre{display:flex;align-items:center;font:clamp(16px,2.3vw,24px)/1.55 monospace;user-select:text;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;color:#adffdc;padding:5%;overflow:auto;animation:none}
code{color:#87280e;font-size:15px}
@media(prefers-reduced-motion:reduce){body:has(#spin:checked) pre{animation:none}}
</style>
<h1>Atlas<em>.ttf</em></h1>
<pre spellcheck="false" autocapitalize="none" translate="no" autocomplete="off" contenteditable="plaintext-only">${safe}</pre>
<label><input type="checkbox" id="edit">Edit text</label>
<label><input type="checkbox" id="spin" checked>Show steps</label>
<label><input type="checkbox" id="pause">Pause</label>
<p>Turn on <b>Edit text</b>, replace the line and switch it off. Try <code>a golden retriever in a snowy forest</code>, <code>an astronaut in a library</code> or <code>two purple whales over a neon city</code>. Add four digits to vary the terrain.</p>
<p>Use a single line of English. The font recognizes up to three subjects, a setting, lighting and weather. Some words share a drawing. Unrecognized words have no effect. Use desktop Chrome or Edge.</p>
<small>One text element. CSS advances PLAY. Scripts are disabled. The font samples the scene, then layers in object glyphs, color and weather.</small>
</html>`
}
export const opening='a red dragon and a wizard at a castle at sunset'
const dir='diffusion/atlas/out/'
const uri='data:font/ttf;base64,'+fs.readFileSync(dir+'Atlas.ttf').toString('base64')
fs.writeFileSync(dir+'index.html',proof(opening,'Atlas.ttf'))
fs.writeFileSync(dir+'Atlas-noJS.html',proof(opening,uri))

