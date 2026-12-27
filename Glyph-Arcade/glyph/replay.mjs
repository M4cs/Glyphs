// A full replay proof with no executable scripts. The editable line is the
// only game content. Native OpenType variation and CSS supply the playhead.
import { base64, filename, escape } from './plain.mjs'
import { invariant } from './binary.mjs'
export function replayHTML(p, bytes) {
  const { width: w, height: h, demo, playhead } = p
  invariant(
    Number.isInteger(w) && Number.isInteger(h) && w >= 32 && w <= 960 && h >= 32 && h <= 720,
    'Use a valid game screen',
  )
  invariant(
    demo?.length > 1 &&
      demo[0] === p.start &&
      /^[a-z]+$/.test(demo) &&
      [...demo.slice(1)].every((k) => Object.hasOwn(p.keys, k)),
    'Record a replay before exporting a CSS player',
  )
  invariant(
    Number.isInteger(playhead) && playhead >= demo.length && playhead <= 8192,
    'Build a PLAY axis long enough for this run',
  )
  const name = filename(p),
    total = demo.length,
    steps = total - 1
  const rate = Math.min(60, Math.max(1, Number(p.rate) || 6))
  const duration = +(steps / rate).toFixed(6)
  const flagship = name === 'RecursorII' && total === 1141
  const moments = flagship
    ? [
        ['Sun Vault', 16],
        ['Afterburn', 450],
        ['Crownfall', 962],
        ['Recursion', 1140],
      ]
    : [
        ['Beginning', 0],
        ['One third', Math.round(steps / 3)],
        ['Two thirds', Math.round((steps * 2) / 3)],
        ['Last frame', steps],
      ]
  const switches = p.switches || []
  const tag = (i) => 'ss' + String(i + 1).padStart(2, '0')
  const styleFlags = switches.map((s, i) => `"${tag(i)}" var(--hide${i},0)`)
  const settings = ['"rlig" 1', '"kern" 1', ...styleFlags].join(', ')
  const events = moments.map(
    ([title, at], i) =>
      `<label class="shot"><input name="move" id="m${i}" type="radio"${i ? '' : ' checked'}><small>0${i + 1}</small><strong>${escape(title)}</strong><code>${at}</code></label>`,
  )
  const rules = moments.map(([, n], i) => `form:has(#m${i}:checked){--frame:${n}}`).join('\n')
  const panel = switches.map(
    (s, i) =>
      `<label class="option"><input type="checkbox" id="s${i}" checked><span>${escape(s.label)}</span><code>${tag(i)}</code></label>`,
  )
  const modes = switches.map((s, i) => `form:has(#s${i}:not(:checked)){--hide${i}:1}`).join('\n')
  const hero = flagship
    ? 'Try changing letter 1,008 from <kbd>r</kbd> to <kbd>t</kbd>. The island falls.'
    : 'Every command is a letter. Backspace takes back a move.'
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>${name}.ttf · The one-line player</title>
<style>
@font-face{font-family:Game;src:url(data:font/ttf;base64,${base64(bytes)}) format("truetype");font-display:block}
@property --frame{syntax:"<integer>";inherits:true;initial-value:0}
:root{--ink:#191917;--paper:#fffdf7;--edge:#dbd8ce;--red:#ff5829;--mono:"Cascadia Mono",Consolas,"Lucida Console",monospace}
*{box-sizing:border-box}
html{background:#f8f6ef;color:var(--ink);font:500 16px/1.45 "Segoe UI",Arial,sans-serif}
body{margin:0}
main,header{width:min(1296px,91%);margin:auto}
header,.bar,.row,.shot,.option,.wheel,.aspect,.logo,.flag,summary,label,.left,.right,footer{display:flex;align-items:center}
header{height:78px;justify-content:space-between;border-bottom:2px solid var(--ink)}
.logo{gap:11px;font-weight:700;font-size:26px;letter-spacing:-.045em}
.logo i{display:block;background:var(--red);width:32px;height:27px;clip-path:polygon(20% 0,80% 0,80% 12%,90% 12%,90% 25%,100% 25%,100% 90%,90% 90%,90% 100%,70% 100%,70% 80%,30% 80%,30% 100%,10% 100%,10% 90%,0 90%,0 25%,10% 25%,10% 12%,20% 12%);position:relative}
.logo i:before,.logo i:after{content:"";position:absolute;left:7px;top:9px;width:5px;height:5px;background:#191917}
.logo i:after{left:20px}
.flag,small,code,output,.label{font:500 13px/1.3 var(--mono);letter-spacing:.025em}
.flag,.label{text-transform:uppercase}
.flag{gap:10px}
.flag:before{content:"";display:block;background:#268355;border-radius:100%;width:9px;height:9px}
h1,h2,p{margin:0}
h1{font-size:clamp(38px,5.2vw,78px);font-weight:700;letter-spacing:-.052em;line-height:1.07}
h1 b{color:var(--red)}
.row{justify-content:space-between;margin:clamp(24px,4vh,50px) 0 30px;gap:28px}
.row p{font-size:clamp(16px,1.45vw,21px);letter-spacing:-.028em;max-width:32em;color:#393932}
body:has(#s0) .row p{max-width:28em}
form{margin:0;display:grid;align-items:start;grid-template-columns:minmax(0,1fr) clamp(275px,24vw,338px);gap:clamp(24px,3vw,52px);timeline-scope:--scrubber}
.viewer{min-width:0}
.box{padding:12px;border-radius:17px;background:#171715;color:var(--paper);box-shadow:0 3px 0 #181815,0 10px 23px #19191711}
.display{position:relative;overflow:hidden;container-type:inline-size;aspect-ratio:${w}/${h};border-radius:7px;background-color:#282928;background-image:repeating-conic-gradient(#282928 0 25%,#222322 25% 50%);background-size:22px 22px}
#game{display:block;position:absolute;left:0;top:0;width:${w}px;height:${h}px;white-space:pre;font:normal ${h}px/1 Game;letter-spacing:0;font-kerning:normal;font-synthesis:none;text-transform:none;caret-color:var(--red);overflow:hidden;font-feature-settings:${settings};font-variation-settings:"PLAY" var(--frame);transform-origin:0 0;transform:scale(tan(atan2(100cqw,${w}px)));outline:none}
.display:focus-within{outline:3px solid #ffdc5d;outline-offset:2px}
form:has(#raw:checked) #game{font:clamp(14px,2.2cqw,23px)/1.4 var(--mono);position:static;transform:none;white-space:pre-wrap;overflow-wrap:anywhere;letter-spacing:0;width:100%;height:100%;padding:4%;background:#20211f;color:#fff4da;overflow:auto}
form:has(#hand:checked) #game{font-variation-settings:normal}
label,button,summary{cursor:pointer;touch-action:manipulation}
input:not([type=checkbox]),.sr{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;margin:0}
label{position:relative;user-select:none}
label:has(input:focus-visible),button:focus-visible{outline:3px solid #1474cf;outline-offset:2px}
.bar{gap:10px;padding:13px 1px 2px}
.pill,button{position:relative;display:inline-flex;align-items:center;justify-content:center;min-height:41px;border:1px solid #62625d;padding:8px 16px;border-radius:7px;color:inherit;line-height:1.1;font-family:inherit;font-weight:650;font-size:14px;letter-spacing:-.018em;gap:8px;white-space:nowrap}
.bar label:hover,.bar label:has(input:checked){background:white;color:var(--ink)}
.bar .go{background:var(--red);color:var(--ink);border-color:var(--red);min-width:95px}
.bar .go:hover{background:#ff7852}
.triangle{width:12px;height:13px;background:currentColor;clip-path:polygon(10% 0,100% 50%,10% 100%)}
.track{margin-inline:5px;background:#545450;height:5px;border-radius:8px;overflow:hidden;flex:1}
.track b{display:block;height:100%;width:clamp(0%,calc(var(--frame) * 100% / ${steps}),100%);background:var(--red)}
output{font-size:12px;counter-reset:frame var(--frame);white-space:nowrap}
output:before{content:"PLAY " counter(frame)}
form:has(#hand:checked) output{font-size:0}
form:has(#hand:checked) output:before{font-size:12px;content:"EDIT"}
form:has(#hand:checked) .track b{width:100%}
form:has(#hand:checked){--frame:${steps}}
.sidebar{display:grid;gap:17px}
.group{display:grid;gap:8px}
.label{font-size:12px;letter-spacing:.07em;color:#62615b}
.group .label{display:flex;justify-content:space-between;margin-bottom:2px}
.shot,.option,.hand{min-width:0;padding:12px 15px;gap:14px;border-radius:9px;border:1.5px solid #b5b2a7;background:var(--paper);box-shadow:0 2px 0 #b5b2a7;font-size:16px;letter-spacing:-.03em}
.shot code,.option code{color:#716e67;margin-left:auto;letter-spacing:0}
.shot small{font-size:12px;letter-spacing:0}
.shot:has(input:checked),.hand:has(input:checked){background:var(--ink);color:white;border-color:var(--ink);box-shadow:0 2px 0 var(--ink)}
.shot:has(input:checked) small{color:#ff835f}
.shot:has(input:checked) code{color:#e2e0d9}
.shot:hover,.option:hover,.hand:hover{border-color:var(--ink)}
.layers{grid-template-columns:1fr 1fr;gap:8px}
.layers .label{grid-column:1/-1}
.option{padding:10px;gap:7px;font-weight:650;font-size:14px;line-height:1.2}
.option input{margin:0;accent-color:var(--ink);width:16px;height:16px}
.option code{font-size:11px;letter-spacing:0}
.option:has(input:not(:checked)){color:#76756e;background:transparent;box-shadow:none;transform:translateY(1px)}
.hand{justify-content:center;font-weight:670;font-size:15px;padding:11px}

.bodytext{font-size:15px;color:#464642;line-height:1.53;letter-spacing:-.012em}
.bodytext b{color:#191917}
details{margin:19px 0 0;font-size:15px}
summary{font-weight:700;list-style:none;gap:8px}
summary:before{content:"+";font:500 22px/1 var(--mono);color:#bf3a10}
details[open] summary:before{content:"−"}
kbd{display:inline-block;background:var(--paper);padding:1px 5px;border-radius:4px;border:1px solid #cbc9c0;color:#211e1b;font:600 13px var(--mono)}
details p{max-width:73ch;margin:11px 0}
aside h2{font-size:24px;line-height:1.1;letter-spacing:-.055em}
.tax{margin:22px 0 0;display:flex;align-items:center;gap:16px;color:#4a4944;font:500 13px/1.4 var(--mono);letter-spacing:-.02em}
.tax b{color:#aa3410;font-weight:600}
.tax span{height:1px;background:#cdcac0;flex:1}
footer{margin:36px 0 23px;justify-content:space-between;gap:20px;border-top:1px solid #aeaba1;padding-top:19px;color:#64625d;font-size:14px;letter-spacing:-.02em}
footer button{background:transparent;border-color:#aaa79d;min-height:32px;padding:6px 12px}
footer button:hover{background:var(--ink);color:white}
form:has(#hand:checked) .manual{display:block}
form:has(#hand:checked) .manual+*{display:none}
.manual{display:none}
.pause,.seek-zone,.second,.resume,.replay{display:none}
.pause:has(input:checked) span:first-of-type{display:none}
.pause:has(input:checked) .resume{display:inline}
form:has(#play:checked) .first{display:none}
form:has(#again:checked) .first .initial{display:none}
form:has(#again:checked) .first .replay{display:inline}
form:has(#play:checked) .second,form:has(#play:checked,#again:checked) .pause{display:inline-flex}
form:has(#pause:checked) .pause{display:inline-flex}
@media(max-width:1090px){form:has(#play:checked,#again:checked) .seek{display:none}}
.seek-zone{font-size:12px;color:#e4e2db;padding:12px 6px 0}
form:has(#seek:checked) .seek-zone{display:block}
#rail{overflow:auto;white-space:nowrap;width:100%;margin-top:5px;scroll-timeline:--scrubber x;scrollbar-color:var(--red) #494945;scrollbar-width:auto;padding-bottom:2px}
#rail::-webkit-scrollbar{height:14px}
#rail::-webkit-scrollbar-track{background:#494945;border-radius:8px}
#rail::-webkit-scrollbar-thumb{background:#ff6d43;border-radius:8px;border:3px solid #494945}
#rail div{height:18px;width:calc(100% + ${steps}px);background:repeating-linear-gradient(to right,#efede788 0 1px,transparent 1px 10px)}
${rules}
${modes}
@keyframes play{from{--frame:0}to{--frame:${steps}}}
@keyframes again{from{--frame:0}to{--frame:${steps}}}
form:has(#play:checked),form:has(#again:checked){animation:play ${duration}s steps(${steps},end) both}
form:has(#again:checked){animation-name:again}
form:has(#pause:checked):has(#play:checked,#again:checked){animation-play-state:paused}
form:has(#seek:checked){animation:play auto linear both;animation-timeline:--scrubber}
@media(max-width:1080px){
 main,header{width:94%}
 form{grid-template-columns:minmax(0,1fr) 264px;gap:22px}
 .row h1{font-size:52px}
 .row p,body:has(#s0) .row p{max-width:24em}
 .option{font-size:13px}
 .option code{display:none}
 .pill{padding:7px 11px}
 .bar .go{min-width:75px}
 .shot{padding:10px 13px}
 .tax{font-size:12px}
 .bar{gap:7px}
}
@media(max-width:835px){
 form{grid-template-columns:1fr}
 .row{display:block;margin:24px 0 21px}
 .row h1{font-size:46px}
 .row p,body:has(#s0) .row p{max-width:40em;margin-top:10px}
 .chapters{grid-template-columns:repeat(2,minmax(0,1fr))}
 .chapters .label{grid-column:1/-1}
 .layers{grid-template-columns:repeat(4,1fr)}
 .sidebar{gap:16px}
 .option{text-align:center;justify-content:center}
 .tax{margin-top:15px}
 header{height:64px}
 .logo{font-size:23px}
 .flag{font-size:11px}
 .shot{font-size:15px;gap:10px}
 footer{margin-top:24px}
}
@media(max-width:530px){
 .bar{flex-wrap:wrap;gap:7px;padding-block:8px 1px}
 .box{padding:7px;border-radius:11px}
 .pill{min-height:33px;padding:5px 9px;font-size:12px;border-radius:5px}
 .bar .go{min-width:61px;gap:5px}
 .track{display:none}
 .bar output{font-size:10px;margin-left:auto}
 .layers{grid-template-columns:1fr 1fr}
 .option{justify-content:flex-start}
 .option code{display:inline}
 .shot{font-size:14px;padding:10px;gap:8px}
 .shot code{font-size:11px}
 .shot small{font-size:11px}
 .tax{font-size:10px;gap:6px}
 main,header{width:93%}
 .row h1{font-size:40px}
 .row p{font-size:15px}
 .logo{font-size:21px;gap:7px}
 .logo i{transform:scale(.85)}
 .flag{font-size:10px;gap:6px}
}
@media(max-width:375px){.bar output{display:none}.bar .raw{margin-left:auto}.shot small{display:none}.shot{font-size:13px}.tax{flex-wrap:wrap}.row h1{font-size:33px}}
</style>
<body>
<header><span class="logo"><i></i>Glyph Arcade</span><span class="flag">No JavaScript</span></header>
<main>
<div class="row"><h1>${escape(p.title)}<b>.ttf</b></h1><p>${flagship ? 'Three games from one unchanged line of text.' : 'One line of text plays this game.'} Press Play, then switch to letters while it’s running.</p></div>
<form id="controls" autocomplete="off">
 <div class="viewer">
   <div class="box">
    <div class="display"><div id="game" role="textbox" aria-label="Editable game text" dir="ltr" autocorrect="off" autocapitalize="none" spellcheck="false" translate="no" contenteditable="plaintext-only">${escape(demo)}</div></div>
    <div class="bar">
     <label class="pill go first"><input type="radio" name="move" id="play"><span class="triangle"></span><span class="initial">Play</span><span class="replay">Replay</span></label>
     <label class="pill go second"><input type="radio" name="move" id="again"><span class="triangle"></span>Replay</label>
     <label class="pill pause"><input type="checkbox" class="sr" id="pause"><span>Pause</span><span class="resume">Resume</span></label>
     <label class="pill seek"><input type="radio" name="move" id="seek">Scrub</label>
     <div class="track"><b></b></div>
     <output aria-label="PLAY axis"></output>
     <label class="pill raw"><input class="sr" type="checkbox" id="raw">Aa &nbsp; Letters</label>
    </div>
    <div class="seek-zone">Scroll sideways here, or focus this strip and use the arrow keys.<div id="rail" tabindex="0" role="group" aria-label="Scroll to a move"><div></div></div></div>
   </div>
   <div class="tax"><b>PLAY 0–${steps}</b><span></span>${total.toLocaleString('en-US')} characters &nbsp; / &nbsp; ${duration}s &nbsp; / &nbsp; ${rate} moves per second</div>
   <details><summary>How does this work?</summary>
    <p>There’s a single editable line of text in the game window. Its first letter creates the starting state. Each following letter is one move. The font selects and positions the pieces of the scene.</p>
    <p>The custom <kbd>PLAY</kbd> axis sets how many moves the font reads. CSS changes that number. The letters stay in place. ${switches.length ? 'The layer switches use the same OpenType stylistic sets that lettering designers use for alternate shapes.' : ''}</p>
    <p>${hero} This page is silent and contains one embedded TrueType file. Open in desktop Chrome or Edge. Reload to restore the original line after editing.</p>
   </details>
 </div>
 <aside class="sidebar">
   <div class="group chapters"><div class="label"><span>Jump to a frame</span><span>Play</span></div>${events.join('')}</div>
   ${panel.length ? '<div class="group layers"><div class="label">Font layers</div>' + panel.join('') + '</div>' : ''}
   <label class="hand"><input type="radio" name="move" id="hand">Play by hand&nbsp; ↗</label>
   <div class="bodytext manual"><b>Edit the line.</b> Click the game and press End. ${flagship ? 'Type <kbd>e</kbd> to start the next loop, then Backspace to undo.' : ''} To start fresh, select the whole line and replace it with <kbd>${escape(p.start)}</kbd>. Use lowercase keys. Reload to restore the replay.</div>
   <p class="bodytext">${switches.length ? 'Try turning off the scenery. The remaining pieces still move.' : 'Choose a frame or press Play to watch the whole line.'} Select <b>Play by hand</b> to type your own moves.</p>
   <details><summary>Game keys</summary>
     <p>${Object.entries(p.keys)
       .map(([k, v]) => '<kbd>' + escape(k) + '</kbd> ' + escape(v))
       .join(' &nbsp; ')}</p>
     ${(p.tips || []).map((s) => '<p>' + escape(s) + '</p>').join('')}
   </details>
 </aside>
</form>
<footer><span>Glyph Arcade by <strong>Max Bridgland</strong></span><button type="reset" form="controls">Reset controls</button></footer>
</main></body></html>`
}
