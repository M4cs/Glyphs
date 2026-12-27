import fs from 'node:fs'
// Pure CSS proof for a single prompt. Keep the source easy to inspect.
export function minimal(text,url,land=false){
 const name=land?'Vista':'Dither',steps=land?8:6
 const font=land?'min(50.625vw,504px)':'min(90vw,494px)'
 const width=land?'min(90vw,896px)':font
 const help=land?'Choose a light and a scene, like <b>aurora over the city</b> or <b>a castle at sunset</b>.':'Choose a color and a subject, like <b>coral fox</b> or <b>a mint owl</b>.'
 const options=land?'sunset · moonlight · dawn · aurora · eclipse · twilight<br>mountains · city · castle · islands · dunes':'mint · coral · blue · pink · lilac · lime · gold · silver<br>cat · fox · owl · bat · skull · robot · ghost · rocket'
 return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src 'self' data:; style-src 'unsafe-inline'; script-src 'none'">
<title>${name}.ttf • One prompt, no scripts</title>
<style>
@font-face{font-family:Model;src:url('${url}')}
body{margin:26px auto;width:${width};background:#f8f6ef;color:#161827;font:16px/1.45 system-ui}
h1{font-size:clamp(36px,6vw,58px);letter-spacing:-.06em;margin:0 0 14px;line-height:1.1}
em{color:#e54216;font-style:normal}
pre{margin:0 0 18px;width:${width};height:${font};color:white;background:#11162c;overflow:hidden;border-radius:10px;white-space:pre;font:${font}/1 Model;font-feature-settings:'rlig' 1;letter-spacing:0;user-select:none}
input{accent-color:#eb501d}label{cursor:pointer;font-weight:600;margin-right:8px;display:inline-block}
body:has(#spin:checked) pre{animation:draw 3.6s steps(${steps}) infinite}
@keyframes draw{from{font-variation-settings:'PLAY' 0}72%,to{font-variation-settings:'PLAY' ${steps}}}
body:has(#edit:checked) pre{user-select:text;font:clamp(12px,3.25vw,21px)/1.5 monospace;display:grid;place-content:center;overflow:auto;animation:none;color:#a5f8e5}
body:has(#pause:checked) pre{animation-play-state:paused}
@media(prefers-reduced-motion:reduce){body:has(#spin:checked) pre{animation:none}}
</style>
<h1>${name}<em>.ttf</em></h1>
<pre translate="no" spellcheck="false" autocapitalize="none" autocomplete="off" contenteditable="plaintext-only">${text}</pre>
<label><input type="checkbox" id="edit">Edit text</label>
<label><input type="checkbox" id="spin" checked>Show steps</label>
<label><input type="checkbox" id="pause">Pause</label>
<p>Turn on <b>Edit text</b>, replace the line, then switch it off. ${help} Add a space and four digits to change the seed.</p>
<p>${options}</p>
<p>One line, one font. CSS advances the font’s PLAY axis. JavaScript is disabled by this page.</p>`
}
for(const [root,name,txt,land] of [
 ['diffusion/out/','Dither','mint owl 5218',false],
 ['diffusion/vista/out/','Vista','aurora over the city 5486',true]
]){
 const data=fs.readFileSync(root+name+'.ttf')
 fs.writeFileSync(root+'index.html',minimal(txt,name+'.ttf',land))
 fs.writeFileSync(root+name+'-noJS.html',minimal(txt,'data:font/ttf;base64,'+data.toString('base64'),land))
}

