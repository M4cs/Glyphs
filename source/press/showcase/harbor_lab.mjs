// Generate the Harbor Lab companion editor (site/neuron/harbor-lab/index.html).
// Reads metadata verbatim from the frozen Harbor 85 page without altering any font or checksum.
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function buildHarborLab({harborHtml, firstLine}) {
  const metaMatch = harborHtml.match(/<script type="application\/json" id="metadata">([\s\S]*?)<\/script>/)
  if (!metaMatch) throw Error('Could not find Harbor 85 metadata script.')
  const metadataJson = metaMatch[1]
  const meta = JSON.parse(metadataJson)
  const sep = firstLine.indexOf('|')
  if (sep < 1 || !firstLine.endsWith('.') || firstLine.length - sep - 2 !== meta.noise) {
    throw Error('Unexpected Harbor 85 initial input line.')
  }
  const initialPrompt = firstLine.slice(0, sep)
  const exampleButtons = meta.examples.map(([p, s], i) => {
    const file = i === 0 ? 'preview.png' : 'sample-' + String(i).padStart(2, '0') + '.png'
    const label = esc(p + ' · seed ' + s)
    return `<button class="pick" type="button" data-choice="${i}" title="${label}" aria-pressed="${i === 0 ? 'true' : 'false'}"><img class="capture" src="../harbor/${file}" width="192" height="128" loading="lazy" decoding="async" alt="${label}"></button>`
  }).join('')
  const stepRadios = Array.from({length: 17}, (_, i) =>
    `<label class="pick"><input name="step" id="s${i}" type="radio" value="${i}"${i === 16 ? ' checked' : ''}>${i}</label>`
  ).join('')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src 'self'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Harbor 85 Lab · Regional noise locking · Glyph Arcade</title>
<meta name="theme-color" content="#f7f5ee">
<meta name="description" content="Companion workbench for Harbor 85: lock spatial regions of the 96 × 64 latent noise tape while preserving the exact TrueType font.">
<meta name="author" content="Max Bridgland">
<link rel="icon" href="../../icon.png">
<style>
@font-face{font-family:Grotesk;src:url("../../type/grotesk.woff2") format("woff2");font-weight:300 700;font-display:swap}
@font-face{font-family:Plex;src:url("../../type/mono.woff2") format("woff2");font-weight:400 700;font-display:swap}
@font-face{font-family:HarborFallback;src:url("../../type/mono.woff2") format("woff2");size-adjust:.1%;font-display:block}
@font-face{font-family:Wide;src:url("../harbor/Harbor.woff2") format("woff2");font-display:block}
:root{
  --paper:#f7f5ee;
  --surface:#fffefa;
  --ink:#1d1d1b;
  --muted:#625f58;
  --rule:#cccac1;
  --accent:#ff5829;
  --accent-dark:#a62e08;
  --mint:#94f5cd;
  --win:#101722;
  --body:Grotesk,"Segoe UI",system-ui,sans-serif;
  --mono:Plex,Consolas,"Courier New",monospace;
  --live-accent:#ef4817;
}
*{box-sizing:border-box}
html{scroll-padding-top:15px}
body{background:var(--paper);color:var(--ink);font:500 16px/1.42 var(--body);font-synthesis:none;max-width:1370px;margin:0 auto;padding:0 32px 24px}
h1,h2,h3,p,figure,fieldset,pre{margin:0;padding:0}
button,input,summary,label,a{font:inherit;color:inherit}
button,label.pick,summary,input[type=radio],input[type=checkbox],a{cursor:pointer}
button,label.pick,.save{border:1px solid var(--rule);border-radius:7px;background:var(--surface);font-size:15px;line-height:20px;font-weight:600;padding:8px 12px;text-decoration:none;letter-spacing:-.02em}
button:hover,label.pick:hover,.save:hover{background:#ffede4}
button:disabled{opacity:.48;cursor:not-allowed}
button:disabled:hover{background:var(--surface)}
button:focus-visible,input:focus-visible,pre:focus-visible,summary:focus-visible,label:has(input:focus-visible),a:focus-visible{outline:3px solid #ed7750;outline-offset:3px}
header,.nav,.wordmark,.bar,.toolbar,.meter,footer,.stats,.view-links,.live-line,.row,.region-head,.region-actions,.history-row,.compare-row{display:flex;align-items:center}
header{padding:18px 0;justify-content:space-between;gap:12px;border-bottom:1.5px solid var(--ink)}
header a,.view-links a{text-decoration:none}
.wordmark{font-size:23px;line-height:26px;font-weight:700;letter-spacing:-.062em;gap:10px;white-space:nowrap}
.wordmark svg{width:26px;height:26px;flex:none}
.nav{gap:22px;font-size:15px;font-weight:575;letter-spacing:-.025em;flex-wrap:wrap;justify-content:flex-end}
.nav a:hover,.view-links a:hover,footer a:hover{color:var(--accent-dark)}
.nav a[aria-current]{color:#ad3108;text-decoration:underline;text-underline-offset:4px}
main{display:grid;grid-template-columns:minmax(0,1fr) 768px;grid-template-areas:"side view" "regions view" "examples view" "extra view";align-items:start;grid-template-rows:auto auto auto 1fr;gap:22px 44px;padding-top:30px}
main>*{min-width:0}
.side{grid-area:side}
.regions{grid-area:regions}
.examples{grid-area:examples;border:0}
.extra{grid-area:extra}
.viewer{grid-area:view;align-self:start;position:sticky;top:16px}
.stats{font:500 13px/18px var(--mono);gap:8px;letter-spacing:-.025em;color:var(--ink)}
.stats::before{content:"";height:9px;width:9px;background:var(--accent)}
.side h1{font-size:clamp(40px,4vw,58px);font-weight:665;letter-spacing:-.075em;line-height:1.05;margin:10px 0 0 -.04em}
.side h1 em{font-style:normal;color:#fa4d21}
.side p.lead{font-size:16px;line-height:1.38;letter-spacing:-.016em;margin:10px 0 16px;color:var(--muted);max-width:48ch}
.side strong{font-weight:620;color:var(--ink)}
.eyebrow,legend,.panel-title{display:block;font:625 18px/22px var(--body);letter-spacing:-.035em;color:var(--ink);padding:0}
.live-line{justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 7px}
label.live-toggle{display:inline-flex;align-items:center;gap:7px;cursor:pointer;font:550 14px/20px var(--body);white-space:nowrap;margin:0;min-height:28px;color:var(--ink)}
label.live-toggle input[type=checkbox]{appearance:auto;display:block;position:static;width:16px;height:16px;flex:none;opacity:1;margin:0;padding:0;accent-color:var(--live-accent);cursor:pointer}
form .term{width:100%;font:500 18px/24px var(--body);letter-spacing:-.018em;border:1px solid #8c8981;border-radius:8px;background:var(--surface);padding:12px 14px}
.row{gap:8px;margin-top:10px;align-items:stretch}
.row .seed{display:flex;flex:1;min-width:0;align-items:center;border:1px solid #8c8981;border-radius:8px;background:var(--surface);padding-left:10px}
.row .seed small{font:500 13px/20px var(--mono);color:var(--muted);flex:none}
.row .seed input{width:100%;min-width:0;flex:1;border:0;padding:8px;background:transparent;font:500 15px/22px var(--mono)}
.row button{padding:9px 12px;font-size:15px}
.row #prev,.row #next{font:600 20px/20px var(--mono)}
.row #flip{min-width:5.5em;font-weight:570}
button.primary,.toolbar button#replay,.toolbar button#replay:hover{background:var(--accent);border-color:var(--accent);color:#160e09}
button.primary:hover{background:#ff7149}
button[aria-pressed=true],.grid .pick:has(input:checked){background:#161d29;border-color:#161d29;color:#fff}
.view-links{flex-wrap:wrap;gap:14px;margin:12px 0 0;font-size:14px;font-weight:575}
.view-links a{border-bottom:1px solid #adaaa2;width:fit-content}
.view-links a:hover{border-color:currentColor}
.regions{border-top:1px solid var(--rule);padding-top:18px;display:flex;flex-direction:column;gap:12px}
.region-head{justify-content:space-between;gap:10px;flex-wrap:wrap}
.mode-switch{display:inline-flex;gap:4px}
.mode-switch button{font:550 13px/18px var(--mono);padding:5px 9px}
.zone-grid{display:grid;gap:6px;aspect-ratio:3/2;width:100%;background:#eae6db;border:1px solid var(--rule);border-radius:10px;padding:7px}
.zone-grid[data-mode="3x2"]{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))}
.zone-grid[data-mode="6x4"]{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:4px;padding:5px}
.zone-cell{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:0;padding:4px;border-radius:6px;border:1px solid #b8b3a6;background:var(--surface);color:var(--ink);font:600 13px/1.15 var(--mono);text-align:center}
.zone-cell:hover{background:#ffede4;border-color:#1d1d1b}
.zone-cell[aria-pressed=true]{background:#161d29;border-color:#161d29;color:var(--mint)}
.zone-cell[aria-pressed=true]:hover{background:#243044;border-color:#243044}
.zone-cell .z-state{font-size:11px;font-weight:500;opacity:.85}
.zone-grid[data-mode="6x4"] .zone-cell{font-size:11px;padding:2px}
.zone-grid[data-mode="6x4"] .zone-cell .z-state{font-size:10px}
.region-checks{display:flex;flex-wrap:wrap;gap:6px 18px}
.region-actions{flex-wrap:wrap;gap:7px}
.region-actions button{font-size:14px;padding:7px 10px}
.region-actions button.primary{padding-inline:14px}
.compare-row{flex-wrap:wrap;gap:7px}
.compare-row button{font-size:14px;padding:6px 11px}
.history-row{flex-wrap:wrap;gap:6px}
.history-row .h-label{font:500 12px/18px var(--mono);color:var(--muted);margin-right:2px}
.history-row button{font:550 12px/18px var(--mono);padding:4px 9px}
.region-status{font:500 13px/1.4 var(--mono);color:#34312e;min-height:19px;overflow-wrap:anywhere}
.region-status.warn{color:#982704}
.window{background:var(--win);color:#fff;border-radius:14px;overflow:hidden;box-shadow:0 3px 0 #070b13}
.bar{justify-content:space-between;min-height:52px;padding:12px 16px;font:500 16px/22px var(--mono);letter-spacing:-.035em;gap:8px}
.bar b{font-weight:500;overflow-wrap:anywhere;min-width:0}
.bar b::before{content:">_ ";color:#ff6439}
.bar small{color:#dde3ed;font:500 13px/18px var(--mono);flex-shrink:0}
.viewport{position:relative;container-type:inline-size;aspect-ratio:3/2;overflow:hidden;background:#121c2b}
.viewport::before{content:"Opening Harbor…";display:grid;position:absolute;inset:0;place-content:center;color:#c9d4de;font:500 14px/1.5 var(--mono)}
.print{position:absolute;inset:0 auto auto 0;display:block;width:768px;height:512px;margin:0;transform-origin:0 0;transform:scale(tan(atan2(100cqw,768px))) perspective(100000px) rotateX(.01deg);white-space:pre;text-align:left;font:512px/1 Wide,HarborFallback;font-kerning:normal;font-feature-settings:"rlig" 1,"kern" 1;font-variation-settings:"PLAY" var(--play,16);letter-spacing:0;word-spacing:0;color:#fff;overflow:hidden;direction:ltr;will-change:transform;user-select:all}
.window:has(#raw:checked) .print{width:100%;height:100%;transform:none;will-change:auto;white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;font:15px/21px var(--mono);padding:14px;color:var(--mint);cursor:text}
.window:has(#raw:checked) .viewport::before,.window:has(#raw:checked) .zone-overlay{display:none!important}
.window:has(#raw:checked) .meter #step,.window:has(#raw:checked) .steps{visibility:hidden}
.print::selection{background:transparent;color:inherit}
.window:has(#raw:checked) .print::selection{color:#06231c;background:var(--mint)}
.zone-overlay{position:absolute;inset:0;display:grid;pointer-events:none;z-index:2}
.zone-overlay[data-mode="3x2"]{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr)}
.zone-overlay[data-mode="6x4"]{grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,1fr)}
.zone-overlay span{display:flex;align-items:flex-start;justify-content:flex-start;padding:5px 7px;border:1px dashed rgba(255,255,255,.5);font:600 11px/1 var(--mono);color:rgba(255,255,255,.88);text-shadow:0 1px 2px rgba(0,0,0,.9)}
.zone-overlay span.is-locked{background:rgba(16,23,34,.32);border:1.5px solid rgba(148,245,205,.88);color:var(--mint)}
.toolbar{padding:12px;gap:9px;flex-wrap:wrap}
.steps{display:grid;grid-template-columns:repeat(17,minmax(0,1fr));gap:3px;flex:1;min-width:0}
.pick{position:relative}
.pick input{position:absolute;width:100%;height:100%;inset:0;opacity:0;margin:0}
.steps .pick,.toolbar label.toggle,.toolbar button,.save{background:#273346;border:1px solid #273346;color:#fff;border-radius:5px;line-height:20px;min-height:36px;padding:7px 6px;text-align:center;font-weight:550}
.steps .pick{padding:7px 0;font:500 13px/20px var(--mono)}
.toolbar label.toggle{min-width:101px;border-color:#5d708b;background:transparent}
.toggle:has(input:checked) .show-text,.toggle:has(input:not(:checked)) .show-picture{display:none}
.toolbar .pick:hover,.toolbar button:hover,.save:hover{background:#3b495e}
.toolbar .pick:has(input:checked){background:#fff8e8;color:#111722;border-color:#fff8e8}
.toolbar button#replay{padding-inline:11px;min-width:78px;font-weight:625}
.meter{font:500 12px/18px var(--mono);letter-spacing:-.012em;gap:12px;padding:0 14px 12px;color:#d7e1ef;flex-wrap:wrap}
.meter .last{margin-left:auto}
.meter a,.meter button{color:#fff6df;font:inherit;text-decoration:underline;text-underline-offset:3px;padding:0;border:none;background:none}
.meter a:hover,.meter button:hover{background:none;color:var(--mint)}
.diagnosis{margin:16px 2px 0;min-height:48px;overflow-wrap:anywhere;font:500 14px/22px var(--mono);letter-spacing:-.023em;color:#34312e}
.diagnosis .bad{color:#982704}
.scope{font:450 14px/1.5 var(--body);letter-spacing:-.008em;margin-top:6px;color:var(--muted);white-space:pre-line}
.scope:empty{display:none}
.lex-diag{margin-top:10px;padding:10px 12px;border:1px solid var(--rule);border-radius:8px;background:var(--surface);display:flex;flex-direction:column;gap:8px}
.lex-tokens{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tok{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:5px;font:550 12px/1.3 var(--mono);border:1px solid transparent}
.tok small{font:500 10.5px/1.2 var(--mono);opacity:.85}
.tok-subject{background:#161d29;color:#fff;border-color:#161d29}
.tok-cue-active{background:#e2f3ea;color:#064d36;border-color:#84c8a6}
.tok-cue-unsupported{background:#fdf0d8;color:#7a4408;border-color:#dfb064}
.tok-ignored-cue,.tok-ignored-subject{background:#f2efe6;color:#57544d;border:1px dashed #9d998d}
.tok-ignored-unknown{background:#fdebe6;color:#932607;border:1px dashed #d87a5e}
.tok-filler{color:#78746c;font:500 12px/1.3 var(--mono);padding:2px 3px}
.lex-note{font:500 12.5px/1.4 var(--body);color:var(--muted)}
.lex-suggestions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.lex-suggestions .s-label{font:500 11.5px/1.2 var(--mono);color:var(--muted)}
.lex-suggestions button{font:600 12px/1.2 var(--mono);padding:4px 8px;border-radius:5px;background:#fff5f1;border-color:#f2a085;color:#8c2406}
.lex-suggestions button:hover{background:#ffdfd4;border-color:#d9542b}
.filter{display:flex;align-items:center;gap:8px;margin:10px 0}
.filter input{font:500 15px/20px var(--body);min-width:0;flex:1;border:1px solid #8c8981;background:var(--surface);border-radius:7px;padding:7px 10px}
.filter small{font:500 12.5px/18px var(--mono);color:var(--muted);flex:none}
.choices{display:flex;flex-wrap:wrap;gap:5px;max-height:220px;overflow:auto;padding:4px;margin:-4px;scroll-padding:4px}
.choices button{font:550 13px/1.25 var(--body);padding:4px 8px;border-radius:6px}
.choices button[hidden]{display:none}
.cue-tray{margin-top:12px;padding-top:10px;border-top:1px dashed var(--rule)}
.cue-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:7px;font:600 13px/18px var(--body)}
.cue-head small{font:500 11.5px/16px var(--mono);color:var(--muted)}
.cue-buttons{display:flex;flex-wrap:wrap;gap:5px}
.cue-buttons button{font:550 12px/1.2 var(--mono);padding:4px 7px;border-radius:5px}
.cue-buttons button.is-scenery::after{content:" ·";color:#0d7a56;font-weight:700}
.cue-buttons button[aria-pressed=true]{background:#161d29;border-color:#161d29;color:var(--mint)}
.cue-buttons button.is-approx{background:#fdf6e8;border-color:#d9b578;color:#6e3d06}
.cue-buttons button.is-approx[aria-pressed=true]{background:#6e3d06;border-color:#6e3d06;color:#fff}
.copy-result{min-width:0;width:100%;font:14px/1.5 var(--mono);background:var(--surface);color:var(--ink);padding:8px;border:1px solid var(--rule);margin-top:12px;border-radius:7px}
.examples legend{margin-bottom:9px}
.legend-count{font:500 13px/1 var(--mono);margin-left:7px;color:var(--muted)}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.grid .pick{padding:0;overflow:hidden;min-height:0;border-radius:7px;border:0;background:none;outline:1px solid #15161a20;display:block}
.grid .pick img{display:block;width:100%;height:auto;aspect-ratio:1.5}
.grid .pick[aria-pressed=true]{outline:3px solid var(--accent);outline-offset:2px}
.grid .pick:hover{outline:2px solid var(--ink);outline-offset:2px}
details{border-top:1px solid var(--rule);padding:12px 0}
summary{font-size:17px;font-weight:610;letter-spacing:-.026em}
.fine{font:450 14px/1.5 var(--body);letter-spacing:-.008em;color:var(--muted);margin-top:8px;overflow-wrap:anywhere}
footer{align-items:flex-start;justify-content:space-between;gap:10px 30px;flex-wrap:wrap;padding:18px 0 10px;margin-top:24px;border-top:1px solid var(--rule);font:13px/20px var(--mono);color:var(--muted)}
footer .links{display:flex;flex-wrap:wrap;gap:8px 18px;max-width:760px;justify-content:end}
footer a{text-underline-offset:3px}
[hidden]{display:none!important}
.window:has(#s0:checked){--play:0}
.window:has(#s1:checked){--play:1}
.window:has(#s2:checked){--play:2}
.window:has(#s3:checked){--play:3}
.window:has(#s4:checked){--play:4}
.window:has(#s5:checked){--play:5}
.window:has(#s6:checked){--play:6}
.window:has(#s7:checked){--play:7}
.window:has(#s8:checked){--play:8}
.window:has(#s9:checked){--play:9}
.window:has(#s10:checked){--play:10}
.window:has(#s11:checked){--play:11}
.window:has(#s12:checked){--play:12}
.window:has(#s13:checked){--play:13}
.window:has(#s14:checked){--play:14}
.window:has(#s15:checked){--play:15}
.window:has(#s16:checked){--play:16}
@media(max-width:1220px){
  body{padding-inline:20px}
  main{grid-template-columns:minmax(330px,1fr) minmax(0,1.53fr);column-gap:26px}
  .steps{order:2;flex:0 0 100%}
  .toolbar{gap:7px;padding:10px}
  .toggle{margin-left:auto}
}
@media(max-width:870px){
  body{max-width:808px}
  main{grid-template-columns:1fr;grid-template-rows:auto;grid-template-areas:"side" "view" "regions" "examples" "extra";gap:18px}
  .viewer{position:static}
  .diagnosis{min-height:0}
  .grid{grid-template-columns:repeat(5,minmax(0,1fr))}
  footer .links{justify-content:start}
}
@media(max-width:660px){
  header{gap:8px;padding:14px 0}
  .wordmark{font-size:20px;gap:8px}
  .wordmark svg{width:22px;height:22px}
  .nav{gap:10px 14px;font-size:13px}
  .bar{font-size:14px;padding:10px 12px}
  .bar small{font-size:12px}
  .steps{order:2;flex:0 0 100%;grid-template-columns:repeat(9,minmax(0,1fr))}
  .steps .pick{padding:5px 0;min-height:32px;font-size:14px}
  .grid{grid-template-columns:repeat(4,minmax(0,1fr))}
  .row{flex-wrap:wrap}
  .row .seed{min-width:110px}
  .row button{padding:8px 10px;font-size:14px}
  .zone-grid[data-mode="6x4"] .zone-cell .z-state{display:none}
}
@media(max-width:430px){
  body{padding:0 0 15px}
  header,.side,.regions,.examples,.extra,footer,.diagnosis,.copy-result{margin-left:14px;margin-right:14px}
  .copy-result{width:calc(100% - 28px)}
  .viewer{width:min(100%,384px);margin:auto}
  .window{border-radius:8px}
  .side h1{font-size:36px}
  .nav .secondary{display:none}
  .row{display:grid;grid-template-columns:minmax(0,1fr) 48px 48px}
  .row .seed{min-width:0}
  .row #flip{grid-column:1}
  .row button.primary{grid-column:2/4}
  .meter{padding-inline:10px;gap:8px;font-size:11px}
}
@media(max-width:355px){
  .wordmark{font-size:17px}
  .nav{gap:8px;font-size:12px}
  .meter #step{display:none}
  .zone-grid[data-mode="6x4"] .zone-cell{font-size:10px}
}
</style>
<noscript><style>
#editor,#regions,#vocabulary,.examples,.meter,.diagnosis,#replay,.side>p{display:none!important}
.side noscript{display:block;margin:14px 0}
main{grid-template-areas:"side view" "extra view";grid-template-rows:auto 1fr}
@media(max-width:870px){main{grid-template-areas:"side" "view" "extra";grid-template-rows:auto}}
</style></noscript>
</head>
<body>
<header>
  <a class="wordmark" href="../../"><svg aria-hidden="true" viewBox="0 0 40 40"><path fill="#ff5625" d="M8 4H32V8H36V12H40V32H36V36H28V32H24V28H16V32H12V36H4V32H0V12H4V8H8Z"/><path fill="#fff5df" d="M8 15H12V11H16V15H20V19H16V23H12V19H8ZM26 11H30V15H26ZM30 17H34V21H30ZM24 19H28V23H24Z"/></svg>Glyph Arcade</a>
  <nav class="nav" aria-label="Harbor navigation">
    <a href="../harbor/">Standard editor</a>
    <a href="./" aria-current="page">Harbor Lab</a>
    <a class="secondary" href="../harbor/one.html">One character</a>
    <a href="../harbor/proof.html">No JS</a>
    <a class="secondary" href="https://github.com/M4cs/Neuron.ttf/tree/research/latent/diffusion/varphoto">GitHub ↗</a>
  </nav>
</header>
<main id="app">
  <section class="side">
    <div class="stats">Harbor 85 Lab &nbsp;/&nbsp; 96 × 64 noise grid &nbsp;/&nbsp; PLAY 0–16</div>
    <h1>Harbor <em>Lab</em></h1>
    <p class="lead">Companion workbench using the untouched <strong>Harbor 85</strong> font. Lock spatial zones of the 12,296-character noise tape and resample only unlocked regions.</p>
    <form id="editor" autocomplete="off">
      <div class="live-line">
        <label class="eyebrow" for="prompt">Prompt</label>
        <label class="live-toggle"><input type="checkbox" id="livePreview" checked>Live preview</label>
      </div>
      <input class="term" id="prompt" type="text" maxlength="132" required spellcheck="false" value="${esc(initialPrompt)}">
      <div class="lex-diag" id="lexDiag" aria-live="polite">
        <div class="lex-tokens" id="lexTokens"></div>
        <div class="lex-suggestions" id="lexSuggestions" hidden></div>
        <div class="lex-note" id="lexNote"></div>
      </div>
      <div class="row">
        <label class="seed" for="seed"><small>Seed</small><input id="seed" type="text" inputmode="numeric" maxlength="10" value="0"></label>
        <button id="prev" type="button" aria-label="Previous seed">−</button>
        <button id="next" type="button" aria-label="Next seed">+</button>
        <button id="flip" type="button" title="Switch to another learned view by changing the seed">New view</button>
        <button class="primary" type="submit">Generate</button>
      </div>
    </form>
    <noscript>Harbor Lab requires JavaScript. <a href="../harbor/proof.html">Open the script-free Harbor 85 proof</a>.</noscript>
    <div class="view-links">
      <a id="openStandard" href="../harbor/">Open in Harbor 85 ↗</a>
      <a href="../harbor/one.html">One character ↗</a>
    </div>
  </section>

  <section class="regions" id="regions" aria-labelledby="regionsTitle">
    <div class="region-head">
      <h2 class="panel-title" id="regionsTitle">Regional noise locking</h2>
      <div class="mode-switch" role="group" aria-label="Zone grid resolution">
        <button type="button" id="mode3x2" data-grid-mode="3x2" aria-pressed="true">3×2</button>
        <button type="button" id="mode6x4" data-grid-mode="6x4" aria-pressed="false">6×4</button>
      </div>
    </div>
    <div class="zone-grid" id="zoneGrid" data-mode="3x2" role="group" aria-label="Click zones to lock or unlock"></div>
    <div class="region-checks">
      <label class="live-toggle"><input type="checkbox" id="lockGlobal" checked>Lock global composition (header 0–7)</label>
      <label class="live-toggle"><input type="checkbox" id="showOverlay">Show zone grid on image</label>
    </div>
    <div class="region-actions">
      <button type="button" id="lockAll">Lock all</button>
      <button type="button" id="unlockAll">Unlock all</button>
      <button type="button" id="invertLocks">Invert</button>
      <button type="button" class="primary" id="regenZones">Regenerate unlocked zones</button>
    </div>
    <div class="compare-row">
      <button type="button" id="compareToggle" disabled aria-pressed="false">Before / After</button>
      <button type="button" id="resetTape">Reset to seed</button>
    </div>
    <div class="history-row" id="variantList" role="group" aria-label="Recent noise variants"></div>
    <p class="region-status" id="regionStatus" aria-live="polite">All 6 zones unlocked · Global composition locked (tape[0..7]).</p>
  </section>

  <fieldset class="examples">
    <legend>Try a prompt<span class="legend-count">20 examples</span></legend>
    <div class="grid">${exampleButtons}</div>
  </fieldset>

  <section class="extra">
    <details id="vocabulary" open>
      <summary>Explore 85 subjects &amp; compatible cues</summary>
      <p class="fine">Select a subject (keeps your seed and preserves a compatible cue when possible), then pick a cue to compose a valid Harbor 85 prompt.</p>
      <div class="filter">
        <input type="search" id="filter" aria-label="Filter subjects and aliases" placeholder="Filter subjects or aliases (e.g. pelican, bike, rose)" autocomplete="off" spellcheck="false" maxlength="90">
        <small id="matches" role="status">85 subjects</small>
      </div>
      <div class="choices" id="subjectChoices" role="group" aria-label="85 Harbor subjects"></div>
      <div class="cue-tray" id="cueTray">
        <div class="cue-head">
          <span id="cueHeadTitle">Compatible cues</span>
          <small id="cueHeadMeta">· dot marks scenery-resampling cues</small>
        </div>
        <div class="cue-buttons" id="cueButtons" role="group" aria-label="Compatible cues for selected subject"></div>
      </div>
    </details>
    <details>
      <summary>How regional noise locking works</summary>
      <p class="fine">Harbor 85 reads a single unbroken line containing the normalized prompt, a vertical bar (<code>|</code>), exactly 12,296 base32 noise characters and a period (<code>.</code>).</p>
      <p class="fine"><strong>tape[0..7]</strong> acts as the global header: position 0 selects the style slot (<code>seed &amp; 31</code>) and position 3 switches the global view/lighting bit. Keep <em>Lock global composition</em> checked to preserve the overall silhouette and framing.</p>
      <p class="fine"><strong>tape[8..12295]</strong> maps row-major onto the 96 × 64 latent grid (2 characters per site, offset <code>8 + 2 * (gy * 96 + gx)</code>). Locking a zone preserves its exact characters verbatim; the 16-step discrete sampler naturally blends roughly 2–4 pixels along unlocked borders while distant locked regions stay identical.</p>
      <p class="fine">Share links (<code>#v=85</code>) carry the prompt and seed cleanly between Harbor Lab and the standard Harbor 85 editor. Use <em>Copy line</em> or <em>Save line</em> to preserve regionally edited noise tapes.</p>
    </details>
  </section>

  <figure class="viewer">
    <div class="window">
      <div class="bar"><b id="current">${esc(initialPrompt)}</b><small id="currentSeed">Seed 0</small></div>
      <div class="viewport">
        <pre class="print" tabindex="0" translate="no" spellcheck="false" dir="ltr" id="ink">${esc(firstLine)}</pre>
        <div class="zone-overlay" id="zoneOverlay" data-mode="3x2" aria-hidden="true" hidden></div>
      </div>
      <div class="toolbar">
        <button id="replay" type="button">Replay</button>
        <div class="steps" role="radiogroup" aria-label="Denoising step">${stepRadios}</div>
        <label class="pick toggle"><input type="checkbox" id="raw"><span class="show-text">Show text</span><span class="show-picture">Show image</span></label>
      </div>
      <div class="meter">
        <span id="step">16 / 16</span>
        <span id="count"></span>
        <button type="button" class="last" id="share">Copy link</button>
        <button type="button" id="copy">Copy line</button>
        <a download="Harbor.txt" id="save">Save line</a>
      </div>
    </div>
    <input class="copy-result" id="linkResult" aria-label="Share link" readonly hidden>
    <figcaption class="diagnosis" id="diagnosis" aria-live="polite"><span id="feedback"></span><p class="scope" id="scope"></p></figcaption>
  </figure>
</main>
<footer>
  <div>Neuron.ttf · Harbor 85 Lab<br>Non-destructive companion extension</div>
  <div class="links">
    <a href="../../">Glyph Arcade</a>
    <a href="../harbor/">Harbor 85</a>
    <a href="../harbor/one.html">One character</a>
    <a href="../harbor/proof.html">No-JS proof</a>
    <a href="../harbor/inputs.txt">All inputs</a>
  </div>
</footer>
<script type="application/json" id="metadata">${metadataJson}</script>
<script>'use strict'
;(() => {
  const spec = JSON.parse(document.getElementById('metadata').textContent)
  const $ = id => document.getElementById(id)
  const art = $('ink'), line = art.firstChild, prompt = $('prompt'), seed = $('seed')
  const hint = $('feedback'), scope = $('scope'), raw = $('raw')
  const list = [...document.querySelectorAll('[data-choice]')]
  const stages = [...document.querySelectorAll('[name=step]')]
  const zoneGrid = $('zoneGrid'), zoneOverlay = $('zoneOverlay')
  const lockGlobal = $('lockGlobal'), showOverlay = $('showOverlay')
  const compareToggle = $('compareToggle'), variantList = $('variantList')
  const regionStatus = $('regionStatus'), openStandard = $('openStandard')
  const lexTokens = $('lexTokens'), lexSuggestions = $('lexSuggestions'), lexNote = $('lexNote')
  const filterInput = $('filter'), matchesEl = $('matches')
  const subjectChoices = $('subjectChoices'), cueHeadTitle = $('cueHeadTitle'), cueButtons = $('cueButtons')

  const GRID_W = 96, GRID_H = 64, HEADER_LEN = 8, CHARS_PER_SITE = 2
  const MAX_VARIANTS = 5
  const MODES = {
    '3x2': {cols: 3, rows: 2},
    '6x4': {cols: 6, rows: 4},
  }
  const ROW_LETTERS = 'ABCD'

  let timer = 0
  let gridMode = '3x2'
  let locked = new Array(6).fill(false)
  let currentSubjectId = 5
  let currentCueName = null
  let currentPhrase = ${JSON.stringify(initialPrompt)}
  let currentSeed = 0
  let currentTape = ''
  let baseTape = ''
  let variants = []
  let activeVariantId = 0
  let nextVariantId = 0
  let baseVariantId = 0
  let mutationSeq = 0
  let comparePair = null
  let compareShowing = 'after'

  function tape(n) {
    let x = (n ^ 0xa5366b4d) >>> 0, s = ''
    for (let i = 0; i < spec.noise + 4; i++) {
      x ^= x << 13
      x ^= x >>> 17
      x ^= x << 5
      if (i >= 4) s += spec.alphabet[i === 4 ? n & 31 : x >>> 27]
    }
    return s
  }

  function freshRng(seedNum) {
    mutationSeq = (mutationSeq + 1) >>> 0
    let x = (Math.imul(seedNum ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(mutationSeq, 0xc2b2ae35) ^ (Date.now() & 0xffffffff)) >>> 0
    if (x === 0) x = 0x6d2b79f5
    for (let i = 0; i < 8; i++) {
      x ^= x << 13
      x ^= x >>> 17
      x ^= x << 5
    }
    return () => {
      x ^= x << 13
      x ^= x >>> 17
      x ^= x << 5
      return (x >>> 0) >>> 27
    }
  }

  function alert(text, bad = false, support = '') {
    hint.textContent = text
    hint.classList.toggle('bad', bad)
    scope.textContent = support
  }

  function setRegionStatus(text, warn = false) {
    regionStatus.textContent = text
    regionStatus.classList.toggle('warn', warn)
  }

  function token(word) {
    if (Object.hasOwn(spec.words, word)) return {noun: true, id: spec.words[word], word}
    if (Object.hasOwn(spec.sky, word)) return {noun: false, id: spec.sky[word], word}
    return null
  }
  const names = spec.names.map(([a, b, n], j) => [token(a), token(b), n, spec.phraseCues?.[j]])
  const loc = new Map(spec.locations)
  const same = (a, b) => b && a.noun === b.noun && a.id === b.id

  function diagnosis(phrase, n) {
    const tokens = [], ignored = []
    for (const w of phrase.split(' ')) {
      const t = token(w)
      if (t) tokens.push(t)
      else if ((w === 'air' || w === 'hot') && /\\bhot air balloons?\\b/.test(phrase)) continue
      else if (!/^(a|an|the|of|at|with|in|by|on|against|to|from|above|near|beside|up)$/.test(w)) ignored.push(w)
    }
    const merged = []
    for (let i = 0; i < tokens.length; i++) {
      const m = names.find(([a, b]) => same(a, tokens[i]) && same(b, tokens[i + 1]))
      if (!m) merged.push(tokens[i])
      else {
        merged.push({noun: true, id: m[2], word: tokens[i].word + ' ' + tokens[i + 1].word})
        if (m[3] !== undefined) merged.push({noun: false, id: m[3], word: tokens[i].word})
        i++
      }
    }
    for (let i = merged.length - 1; i > 0; i--) {
      const t = merged[i]
      if (t.noun && merged[i - 1].noun && loc.has(t.id)) {
        t.noun = false
        t.id = loc.get(t.id)
      }
    }
    const actor = i => merged[i]?.noun && spec.actorFirst.includes(merged[i].id)
    const cueAt = i => merged[i]?.noun === false
    for (let i = merged.length - 1; i >= 0; i--) {
      const t = merged[i]
      if (t.noun && loc.has(t.id) && (actor(i + 1) || (cueAt(i + 1) && actor(i + 2)) || (actor(i - 2) && cueAt(i - 1)))) {
        t.noun = false
        t.id = loc.get(t.id)
      }
    }
    for (let i = merged.length - 2; i >= 0; i--) {
      if (!cueAt(i)) continue
      const j = cueAt(i + 1) ? i + 1 : i + 2
      if (!cueAt(j)) continue
      const x = merged[i].id, y = merged[j].id
      const combo = spec.combinations.find(([a, b]) => x === a && y === b || y === a && x === b)
      if (combo) { merged[i].id = combo[2]; merged[i].also = merged[j] }
    }
    const noun = merged.find(t => t.noun), attr = merged.find(t => !t.noun)
    if (!noun) return null
    for (const t of merged) if (t !== noun && t !== attr && t !== attr?.also) ignored.push(t.word)
    const cue = attr ? spec.atmospheres[attr.id] : null
    const {styles, changes, scenery, forms, fallback} = spec.summaries[noun.id]
    const supported = Object.entries(forms).filter(([name]) => !fallback[name]).map(([name, t]) => t === name ? t : t + ' (' + name + ')')
    const approximate = Object.keys(forms).filter(name => fallback[name]).map(name => name + ' → ' + fallback[name])
    const environment = scenery.filter(c => !fallback[c]).map(c => forms[c]).filter(Boolean)
    let effect = ''
    if (cue && fallback[cue]) effect = ' (closest available cue is ' + fallback[cue] + ')'
    else if (cue && !Object.hasOwn(changes, cue)) effect = ' (ignored for this subject)'
    else if (cue) {
      const styled = changes[cue] & (1 << (n & 31))
      if (scenery.includes(cue)) effect = styled ? ' (changes style and resamples scenery)' : ' (resamples scenery)'
      else effect = styled ? ' (changes style)' : ' (same style for this seed)'
    }
    const fields = ['Subject · ' + spec.display[noun.id], 'Cue · ' + (cue || 'none') + effect]
    if (ignored.length) fields.push('Unused · ' + ignored.join(', '))
    const support = styles + ' trained style' + (styles === 1 ? '' : 's') + ' · ' +
      (supported.length ? 'Supported cues · ' + supported.join(', ') : 'No supported cues') +
      (environment.length ? '\\nScenery cues · ' + environment.join(', ') : '') +
      (approximate.length ? '\\nApproximate cues · ' + approximate.join(', ') : '')
    return {message: fields.join('     /     '), support, id: noun.id, cue}
  }

  // Lightweight EN/FR synonym map. Every candidate is filtered at runtime against
  // spec.words and spec.sky so unsupported suggestions can never appear.
  const RAW_SYNONYMS = {
    // English animals & nature
    hound: ['dog'], mutt: ['dog'], pooch: ['dog'], wolfhound: ['dog', 'wolf'],
    tabby: ['cat'], moggy: ['cat'], cougar: ['lion'], panther: ['leopard'], cheetah: ['leopard'],
    jaguar: ['leopard'], grizzly: ['bear'], polar: ['bear', 'snow'], panda: ['red panda'],
    bambi: ['deer'], elk: ['deer'], moose: ['deer'], buck: ['deer'], doe: ['deer'],
    hare: ['rabbit'], coney: ['rabbit'], rodent: ['squirrel'], chipmunk: ['squirrel'],
    hog: ['boar'], stallion: ['horse'], pony: ['horse'], colt: ['horse'], steed: ['horse'],
    mule: ['horse'], equine: ['horse'], bovine: ['cow'], bull: ['cow'], bison: ['cow'],
    ox: ['cow'], ram: ['sheep'], mutton: ['sheep'], llama: ['sheep'], billy: ['goat'],
    pachyderm: ['elephant'], mammoth: ['elephant'], rhino: ['elephant'],
    ape: ['monkey'], chimp: ['monkey'], gorilla: ['monkey'], baboon: ['monkey'], primate: ['monkey'],
    prancer: ['deer'], gecko: ['lizard'], iguana: ['lizard'], chameleon: ['lizard'], reptile: ['lizard'],
    python: ['snake'], cobra: ['snake'], viper: ['snake'], boa: ['snake'], adder: ['snake'],
    tortoise: ['turtle'], terrapin: ['turtle'], slug: ['snail'],
    moth: ['butterfly'], insect: ['bee', 'butterfly'], wasp: ['bee'], hornet: ['bee'],
    hawk: ['eagle'], falcon: ['eagle'], raptor: ['eagle'], crow: ['bird'], raven: ['bird'],
    sparrow: ['bird'], robin: ['bird'], swan: ['duck'], goose: ['duck'], mallard: ['duck'],
    stork: ['pelican'], flamingo: ['pelican'], seagull: ['pelican'], seabird: ['pelican'],
    orcas: ['whale'], orca: ['whale'], dolphin: ['dolphin'], porpoise: ['dolphin'],
    salmon: ['fish'], trout: ['fish'], tuna: ['fish'], goldfish: ['fish'], carp: ['fish'], koi: ['fish'],
    shark: ['shark'], jaws: ['shark'], toad: ['toad', 'frog'], tadpole: ['frog'], bullfrog: ['frog'],
    shroom: ['mushroom'], fungi: ['mushroom'], fungus: ['mushroom'],
    bloom: ['blossom', 'flower'], floral: ['flowers'], flora: ['flowers'], blossom: ['blossom'],
    pine: ['tree'], oak: ['tree'], birch: ['tree'], maple: ['tree'], willow: ['tree'], palm: ['tree'],
    jungle: ['forest'], grove: ['forest'], timber: ['forest'],
    canyon: ['mountains'], cliff: ['rock', 'mountain'], volcano: ['volcano'], lava: ['volcano'],
    glacier: ['iceberg'], iceberg: ['iceberg'], berg: ['iceberg'],
    stream: ['river'], brook: ['river'], pond: ['lake'], lagoon: ['lake'], pool: ['water'],
    oceanfront: ['beach'], bay: ['beach'], island: ['beach'], tropic: ['beach'],
    oasis: ['desert'], sahara: ['desert'], wasteland: ['desert'],
    // Vehicles & architecture
    vehicle: ['car'], sedan: ['car'], coupe: ['car'], taxi: ['car'], truck: ['bus'], van: ['bus'],
    coach: ['bus'], shuttle: ['bus'], trolley: ['tram'], subway: ['train'], metro: ['train'],
    express: ['train'], locomotive: ['train'], chopper: ['helicopter'], heli: ['helicopter'],
    jetliner: ['airplane'], glider: ['airplane'], blimp: ['balloon'], airship: ['balloon'],
    yacht: ['ship'], vessel: ['ship'], ferry: ['ship'], steamer: ['ship'], canoe: ['boat'], kayak: ['boat'],
    moped: ['motorcycle'], scooter: ['motorcycle'], cycle: ['bicycle'], ebike: ['bicycle'],
    fort: ['castle'], fortress: ['castle'], palace: ['castle'], citadel: ['castle'], tower: ['lighthouse', 'castle'],
    beacon: ['lighthouse'], home: ['house'], villa: ['house'], chalet: ['house'], hut: ['house'],
    shrine: ['temple'], mosque: ['temple'], abbey: ['church'], kirk: ['church'],
    overpass: ['bridge'], viaduct: ['bridge'], arch: ['bridge'],
    metropolis: ['city'], urban: ['city'], skyline: ['city'], village: ['house', 'city'],
    mill: ['windmill'], turbine: ['windmill'], grotto: ['cave'], tunnel: ['cave'],
    // Food
    pie: ['pizza'], slice: ['pizza'], pastry: ['cake'], dessert: ['cake'], tart: ['cake'],
    fruit: ['apple'], orchard: ['apple', 'tree'], vine: ['grapes'], berry: ['grapes'],
    // Cues, weather, lighting, colors, moods
    crimson: ['red'], ruby: ['red'], maroon: ['red'], scarlet: ['red'],
    navy: ['blue'], teal: ['blue'], cyan: ['blue'], cobalt: ['blue'], sapphire: ['blue'],
    lime: ['green'], olive: ['green'], jade: ['green'], mint: ['green'], verdant: ['green'],
    amber: ['orange'], tangerine: ['orange'], peach: ['orange'],
    violet: ['purple'], lilac: ['purple'], mauve: ['purple'], indigo: ['purple'], plum: ['purple'],
    cream: ['white'], pale: ['white'], silver: ['white'], gray: ['dark'], grey: ['dark'],
    noir: ['black'], ebony: ['black'], obsidian: ['black'],
    sunlit: ['sunny'], shiny: ['bright'], glowing: ['bright'], vibrant: ['bright'], vivid: ['bright'],
    moody: ['dark'], gloomy: ['dark'], dusk: ['sunset'], twilight: ['sunset'],
    mist: ['fog'], haze: ['fog'], foggy: ['fog'], hazy: ['fog'], overcast: ['clouds'],
    downpour: ['rain'], shower: ['rain'], monsoon: ['rain'], wet: ['rain'],
    tempest: ['storm'], hurricane: ['storm'], lightning: ['storm'], thunder: ['storm'],
    frost: ['snow'], blizzard: ['snow'], icy: ['snow'], snowy: ['snow'], freeze: ['winter'],
    chilly: ['winter'], cold: ['winter'], autumn: ['autumn'], fall: ['autumn'],
    sunny: ['bright'], warm: ['summer'], hot: ['summer'],
    galaxy: ['space'], nebula: ['space'], cosmos: ['space'], astronomy: ['space'],
    nocturne: ['night'], nocturnal: ['night'], evening: ['sunset'],
    macro: ['closeup'], zoom: ['closeup'], zoomed: ['closeup'], tight: ['closeup'],
    broad: ['wide'], panoramic: ['wide'], scenic: ['landscape'], vista: ['wide'],
    tiny: ['baby'], little: ['baby'], small: ['baby'], young: ['baby'], cute: ['baby'],
    solo: ['single'], lone: ['single'], flock: ['many'], herd: ['many'], swarm: ['many'],
    nap: ['sleeping'], snooze: ['sleeping'], rest: ['resting'], relax: ['resting'],
    sprint: ['running'], dash: ['running'], gallop: ['running'], chase: ['hunting'],
    leap: ['jumping'], hop: ['jumping'], soar: ['flying'], glide: ['flying'],
    stroll: ['walking'], wander: ['walking'], graze: ['eating'], nibble: ['eating'],
    float: ['swimming'], splash: ['swimming'], dive: ['swimming'],
    northern: ['aurora'], polarlight: ['aurora'], borealis: ['aurora'],
    // Common French terms (diacritics folded automatically)
    chat: ['cat'], chaton: ['kitten'], chien: ['dog'], chiot: ['puppy'],
    renard: ['fox'], loup: ['wolf'], ours: ['bear'], cerf: ['deer'],
    lapin: ['rabbit'], ecureuil: ['squirrel'], cheval: ['horse'], poulain: ['horse'],
    vache: ['cow'], mouton: ['sheep'], agneau: ['sheep'], chevre: ['goat'],
    cochon: ['boar'], lion: ['lion'], tigre: ['tiger'], leopard: ['leopard'],
    singe: ['monkey'], elephant: ['elephant'], girafe: ['giraffe'], zebre: ['zebra'],
    raton: ['raccoon'], loutre: ['otter'], hibou: ['owl'], chouette: ['owl'],
    aigle: ['eagle'], oiseau: ['bird'], canard: ['duck'], manchot: ['penguin'],
    pingouin: ['penguin'], baleine: ['whale'], requin: ['shark'], dauphin: ['dolphin'],
    poisson: ['fish'], grenouille: ['frog'], crapaud: ['toad'], tortue: ['turtle'],
    lezard: ['lizard'], serpent: ['snake'], escargot: ['snail'], abeille: ['bee'],
    papillon: ['butterfly'], libellule: ['dragonfly'], pelicans: ['pelican'],
    champignon: ['mushroom'], fleur: ['flowers'], marguerite: ['daisy'], pissenlit: ['dandelion'],
    tournesol: ['sunflower'], tulipe: ['tulip'], arbre: ['tree'], foret: ['forest'],
    bois: ['forest'], montagne: ['mountain'], montagnes: ['mountains'], volcan: ['volcano'],
    cascade: ['waterfall'], riviere: ['river'], fleuve: ['river'], lac: ['lake'],
    mer: ['ocean'], ocean: ['ocean'], plage: ['beach'], desert: ['desert'],
    dune: ['desert'], grotte: ['cave'], iceberg: ['iceberg'], prairie: ['field'],
    jardin: ['garden'], ville: ['city'], rue: ['street'], route: ['road'],
    pont: ['bridge'], chateau: ['castle'], eglise: ['church'], cathedrale: ['church'],
    maison: ['house'], cabane: ['house'], phare: ['lighthouse'], moulin: ['windmill'],
    voiture: ['car'], velo: ['bicycle'], moto: ['motorcycle'], camion: ['bus'],
    tramway: ['tram'], avion: ['airplane'], helicoptere: ['helicopter'], bateau: ['boat'],
    navire: ['ship'], ballon: ['balloon'], montgolfiere: ['balloon'],
    pomme: ['apple'], raisin: ['grapes'], gateau: ['cake'],
    neige: ['snow'], pluie: ['rain'], brouillard: ['fog'], brume: ['fog'],
    nuage: ['clouds'], nuages: ['clouds'], orage: ['storm'], tempete: ['storm'],
    ciel: ['sky'], etoile: ['stars'], etoiles: ['stars'], espace: ['space'],
    lune: ['moon'], soleil: ['sunny'], coucher: ['sunset'], aube: ['sunrise'],
    aurore: ['aurora'], arcenciel: ['rainbow'],
    nuit: ['night'], jour: ['bright'], sombre: ['dark'], noir: ['black'],
    blanc: ['white'], rouge: ['red'], bleu: ['blue'], vert: ['green'],
    jaune: ['yellow'], violet: ['purple'], rose: ['pink'],
    hiver: ['winter'], printemps: ['spring'], ete: ['summer'], automne: ['autumn'],
    bebe: ['baby'], petit: ['baby'], seul: ['single'], deux: ['pair'], groupe: ['many'],
    dort: ['sleeping'], dortoir: ['sleeping'], nage: ['swimming'], court: ['running'],
    saute: ['jumping'], vole: ['flying'], mange: ['eating'], marche: ['walking'],
    assis: ['sitting'], debout: ['standing'], joue: ['playing'],
    proche: ['closeup'], portrait: ['closeup'], large: ['wide'], paysage: ['landscape'],
    rocher: ['rock'], sous: ['underwater'],
  }

  const fold = s => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase()
  const isValidVocab = w => Object.hasOwn(spec.words, w) || Object.hasOwn(spec.sky, w)
  const SYNONYMS = {}
  for (const [k, list] of Object.entries(RAW_SYNONYMS)) {
    const clean = list.filter(item => item.split(' ').every(isValidVocab))
    if (clean.length) SYNONYMS[fold(k)] = clean
  }
  const ALL_WORDS = Object.keys(spec.words)
  const ALL_CUES = Object.keys(spec.sky)
  const ALL_VOCAB = [...new Set([...ALL_WORDS, ...ALL_CUES])]

  function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3
    const m = a.length, n = b.length
    const dp = new Array(n + 1)
    for (let j = 0; j <= n; j++) dp[j] = j
    for (let i = 1; i <= m; i++) {
      let prev = dp[0]
      dp[0] = i
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j]
        dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1])
        prev = tmp
      }
    }
    return dp[n]
  }

  function suggestFor(rawWord, activeSubjectId) {
    const f = fold(rawWord)
    if (!f) return []
    const out = []
    const push = w => { if (w && !out.includes(w) && out.length < 4) out.push(w) }
    if (Object.hasOwn(SYNONYMS, f)) {
      for (const c of SYNONYMS[f]) push(c)
    }
    const supportedSet = activeSubjectId !== null ? new Set(Object.keys(spec.summaries[activeSubjectId].forms)) : null
    if (out.length < 3 && f.length >= 3) {
      const candidates = []
      for (const v of ALL_VOCAB) {
        if (v === f) continue
        const d = editDistance(f, v)
        if (d <= (f.length >= 5 ? 2 : 1) || (f.length >= 4 && v.startsWith(f) && v.length - f.length <= 4)) {
          let bonus = 0
          if (supportedSet && Object.hasOwn(spec.sky, v) && supportedSet.has(spec.atmospheres[spec.sky[v]])) bonus = -0.5
          candidates.push({v, score: d + bonus + (v.startsWith(f) ? -0.2 : 0)})
        }
      }
      candidates.sort((a, b) => a.score - b.score || a.v.length - b.v.length)
      for (const c of candidates) push(c.v)
    }
    return out
  }

  const FILLER_RE = /^(a|an|the|of|at|with|in|by|on|against|to|from|above|near|beside|up)$/

  function analyzePrompt(rawText, n) {
    const matches = [...rawText.matchAll(/[a-zA-Z\\u00C0-\\u017F]+/g)]
    const asciiPhrase = rawText.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
    const hasHotAir = /\\bhot air balloons?\\b/.test(asciiPhrase)
    const rawItems = matches.map((m, idx) => ({
      idx, raw: m[0], low: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length,
      role: 'unknown', reason: '', token: null, merged: null,
    }))
    const tokEntries = []
    for (const item of rawItems) {
      const isAscii = /^[a-z]+$/.test(item.low)
      const t = isAscii ? token(item.low) : null
      if (t) {
        item.token = {noun: t.noun, id: t.id, word: t.word, items: [item]}
        tokEntries.push(item.token)
      } else if (isAscii && (item.low === 'air' || item.low === 'hot') && hasHotAir) {
        item.role = 'subject-part'
        item.reason = 'Part of compound subject hot air balloon'
      } else if (isAscii && FILLER_RE.test(item.low)) {
        item.role = 'filler'
        item.reason = 'Filler word skipped by the font'
      } else {
        item.role = 'ignored-unknown'
        item.reason = isAscii ? 'Not in Harbor 85 vocabulary' : 'Non-ASCII characters stripped before shaping'
      }
    }

    const merged = []
    for (let i = 0; i < tokEntries.length; i++) {
      const m = names.find(([a, b]) => same(a, tokEntries[i]) && same(b, tokEntries[i + 1]))
      if (!m) {
        merged.push(tokEntries[i])
      } else {
        const combo = {noun: true, id: m[2], word: tokEntries[i].word + ' ' + tokEntries[i + 1].word, items: [...tokEntries[i].items, ...tokEntries[i + 1].items]}
        merged.push(combo)
        if (m[3] !== undefined) {
          merged.push({noun: false, id: m[3], word: tokEntries[i].word, items: []})
        }
        i++
      }
    }
    for (let i = merged.length - 1; i > 0; i--) {
      const t = merged[i]
      if (t.noun && merged[i - 1].noun && loc.has(t.id)) {
        t.noun = false
        t.id = loc.get(t.id)
      }
    }
    const actor = i => merged[i]?.noun && spec.actorFirst.includes(merged[i].id)
    const cueAt = i => merged[i]?.noun === false
    for (let i = merged.length - 1; i >= 0; i--) {
      const t = merged[i]
      if (t.noun && loc.has(t.id) && (actor(i + 1) || (cueAt(i + 1) && actor(i + 2)) || (actor(i - 2) && cueAt(i - 1)))) {
        t.noun = false
        t.id = loc.get(t.id)
      }
    }
    for (let i = merged.length - 2; i >= 0; i--) {
      if (!cueAt(i)) continue
      const j = cueAt(i + 1) ? i + 1 : i + 2
      if (!cueAt(j)) continue
      const x = merged[i].id, y = merged[j].id
      const combo = spec.combinations.find(([a, b]) => x === a && y === b || y === a && x === b)
      if (combo) { merged[i].id = combo[2]; merged[i].also = merged[j] }
    }

    const noun = merged.find(t => t.noun)
    const attr = merged.find(t => !t.noun)
    const activeCue = attr ? spec.atmospheres[attr.id] : null
    const summary = noun ? spec.summaries[noun.id] : null

    for (const t of merged) {
      if (t === noun) {
        for (const it of t.items) {
          it.role = 'subject'
          it.reason = 'Active subject · ' + spec.display[noun.id]
          it.badgeLabel = 'subject: ' + spec.display[noun.id]
        }
      } else if (t === attr || t === attr?.also) {
        let role = 'cue-active', reason = 'Cue: ' + activeCue, badgeLabel = 'cue: ' + activeCue
        if (!noun) {
          reason = 'Cue: ' + activeCue + ' (add a subject)'
        } else if (summary.fallback[activeCue]) {
          reason = 'approx → ' + summary.fallback[activeCue]
          badgeLabel = activeCue + ' → ' + summary.fallback[activeCue]
        } else if (!Object.hasOwn(summary.changes, activeCue)) {
          role = 'cue-unsupported'
          reason = 'Unsupported cue for ' + spec.display[noun.id]
          badgeLabel = 'ignored for ' + spec.display[noun.id]
        } else {
          const styled = summary.changes[activeCue] & (1 << (n & 31))
          if (summary.scenery.includes(activeCue)) {
            reason = styled ? 'changes style & scenery' : 'resamples scenery'
          } else {
            reason = styled ? 'changes style' : 'same style for seed ' + n
          }
          badgeLabel = activeCue + ' · ' + reason
        }
        for (const it of t.items) {
          it.role = role
          it.reason = reason
          it.badgeLabel = badgeLabel
        }
      } else if (t.noun) {
        for (const it of t.items) {
          it.role = 'ignored-subject'
          it.reason = 'Extra subject ignored — font reads only 1 subject'
          it.badgeLabel = 'extra subject'
        }
      } else {
        for (const it of t.items) {
          it.role = 'ignored-cue'
          it.reason = '2nd cue ignored — font reads only the first cue'
          it.badgeLabel = '2nd cue ignored'
        }
      }
    }

    // Attach 1-click suggestions for unknown words and unsupported cues
    const suggestions = []
    for (const item of rawItems) {
      if (item.role === 'ignored-unknown') {
        const cands = suggestFor(item.raw, noun ? noun.id : null)
        for (const c of cands) suggestions.push({item, replacement: c, kind: 'replace'})
      } else if (item.role === 'cue-unsupported' && noun) {
        const cands = suggestFor(item.raw, noun.id).filter(c =>
          Object.hasOwn(spec.sky, c) && Object.hasOwn(summary.forms, spec.atmospheres[spec.sky[c]])
        )
        for (const c of cands) suggestions.push({item, replacement: c, kind: 'cue'})
      }
    }
    if (noun && activeCue && !summary.fallback[activeCue] && !Object.hasOwn(summary.changes, activeCue)) {
      const altCues = Object.keys(summary.forms).slice(0, 3)
      const attrItem = attr?.items?.[0]
      if (attrItem) {
        for (const c of altCues) {
          if (!suggestions.some(s => s.item === attrItem && s.replacement === c)) {
            suggestions.push({item: attrItem, replacement: c, kind: 'compatible'})
          }
        }
      }
    }

    // Fix 'hot'/'air' if balloon wasn't the active subject
    if (hasHotAir) {
      for (const item of rawItems) {
        if (item.role === 'subject-part') {
          if (noun && noun.id === 84) {
            item.role = 'subject'
            item.badgeLabel = 'part of hot air balloon'
          } else {
            item.role = 'ignored-subject'
            item.badgeLabel = 'ignored'
          }
        }
      }
    }

    return {
      phrase: asciiPhrase,
      items: rawItems,
      activeSubjectId: noun ? noun.id : null,
      activeCue,
      suggestions: suggestions.slice(0, 6),
    }
  }

  function renderLexDiag() {
    const n = /^\\d{1,10}$/.test(seed.value) ? Number(seed.value) : currentSeed
    const info = analyzePrompt(prompt.value, n)
    lexTokens.innerHTML = ''
    if (info.items.length === 0) {
      const empty = document.createElement('span')
      empty.className = 'lex-note'
      empty.textContent = 'Type a subject (e.g. "a fox in snow") to inspect lexical tokens.'
      lexTokens.append(empty)
      lexSuggestions.hidden = true
      lexNote.textContent = ''
      return info
    }

    for (const item of info.items) {
      if (item.role === 'filler') {
        const span = document.createElement('span')
        span.className = 'tok-filler'
        span.title = item.reason
        span.textContent = item.raw
        lexTokens.append(span)
        continue
      }
      const badge = document.createElement('span')
      badge.className = 'tok tok-' + item.role
      badge.title = item.reason
      const word = document.createElement('strong')
      word.textContent = item.raw
      badge.append(word)
      const tag = document.createElement('small')
      if (item.role === 'subject') tag.textContent = item.badgeLabel || 'subject'
      else if (item.role === 'cue-active') tag.textContent = item.badgeLabel || 'cue'
      else if (item.role === 'cue-unsupported') tag.textContent = 'ignored cue'
      else if (item.role === 'ignored-cue') tag.textContent = '2nd cue'
      else if (item.role === 'ignored-subject') tag.textContent = 'extra subject'
      else tag.textContent = 'unknown'
      badge.append(tag)
      lexTokens.append(badge)
    }

    lexSuggestions.innerHTML = ''
    if (info.suggestions.length) {
      lexSuggestions.hidden = false
      const lbl = document.createElement('span')
      lbl.className = 's-label'
      lbl.textContent = 'Try:'
      lexSuggestions.append(lbl)
      for (const sug of info.suggestions) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.dataset.replace = sug.item.raw
        btn.dataset.with = sug.replacement
        btn.textContent = sug.item.raw + ' → ' + sug.replacement
        btn.onclick = () => {
          const val = prompt.value
          prompt.value = (val.slice(0, sug.item.start) + sug.replacement + val.slice(sug.item.end)).replace(/\\s+/g, ' ').trim()
          go()
        }
        lexSuggestions.append(btn)
      }
    } else {
      lexSuggestions.hidden = true
    }

    if (info.activeSubjectId === null) {
      lexNote.textContent = 'No recognized subject yet — pick one below or apply a suggestion.'
    } else {
      const ignored = info.items.filter(i => i.role.startsWith('ignored') || i.role === 'cue-unsupported')
      if (ignored.length === 0) {
        lexNote.textContent = 'All tokens active for Harbor 85.'
      } else {
        const reasons = []
        if (info.items.some(i => i.role === 'ignored-cue')) reasons.push('2nd cue ignored by the font')
        if (info.items.some(i => i.role === 'ignored-subject')) reasons.push('extra subject ignored')
        if (info.items.some(i => i.role === 'cue-unsupported')) reasons.push('cue unsupported for ' + spec.display[info.activeSubjectId])
        if (info.items.some(i => i.role === 'ignored-unknown')) reasons.push('unknown word(s) skipped')
        lexNote.textContent = reasons.join(' · ') + '.'
      }
    }
    return info
  }

  const PRE_ADJ_CUES = new Set([
    'wide', 'bright', 'dark', 'green', 'red', 'pink', 'yellow', 'white', 'blue', 'orange', 'purple', 'black',
    'single', 'many', 'baby', 'flying', 'perched', 'sitting', 'eating', 'sleeping', 'swimming', 'running',
    'jumping', 'walking', 'playing', 'standing', 'hunting', 'resting', 'yawning', 'aerial',
  ])
  function article(word) {
    return /^[aeiou]/i.test(word) ? 'an' : 'a'
  }
  function composePrompt(subjectId, cueName) {
    const base = spec.prompts[subjectId]
    const disp = spec.display[subjectId]
    if (!cueName) return base
    if (cueName === 'closeup') return 'a closeup of ' + base
    if (cueName === 'front') return base + ' facing front'
    if (cueName === 'profile') return base + ' in profile'
    if (cueName === 'pair') return base + ' pair'
    if (cueName === 'many') return 'many ' + disp
    if (cueName === 'aurora') return base + ' under the aurora'
    if (cueName === 'underwater') return base + ' underwater'
    if (cueName === 'sunrise') return base + ' at dawn'
    if (cueName === 'sunset') return base + ' at sunset'
    if (cueName === 'rock') return base + ' on rock'
    if (cueName === 'blossom') return base + ' with blossom'
    const form = spec.summaries[subjectId]?.forms?.[cueName]
    if (cueName === disp && form && Object.hasOwn(spec.sky, form)) return article(form) + ' ' + form + ' ' + disp
    if (PRE_ADJ_CUES.has(cueName)) {
      if (subjectId === 5 && cueName === 'red') return base
      return article(cueName) + ' ' + cueName + ' ' + disp
    }
    return base + ' in ' + cueName
  }

  const labelAliases = spec.display.map(t => [t.toLowerCase()])
  for (const [w, i] of Object.entries(spec.words)) labelAliases[i].push(w)
  for (const [a, b, i] of spec.names) labelAliases[i].push(a + ' ' + b)
  const subjectOrder = spec.display.map((name, id) => ({name, id})).sort((a, b) => a.name.localeCompare(b.name))
  const subjectBtnEls = []
  for (const {name, id} of subjectOrder) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.dataset.subject = String(id)
    btn.textContent = name
    btn.setAttribute('aria-pressed', String(id === currentSubjectId))
    btn.onclick = () => {
      const keepCue = currentCueName && Object.hasOwn(spec.summaries[id].forms, currentCueName) ? currentCueName : null
      prompt.value = composePrompt(id, keepCue)
      go()
      if (matchMedia('(max-width:870px)').matches) $('editor').scrollIntoView()
    }
    subjectChoices.append(btn)
    subjectBtnEls.push(btn)
  }

  function renderExplorer(subjectId, activeCue) {
    for (const btn of subjectBtnEls) {
      btn.setAttribute('aria-pressed', String(+btn.dataset.subject === subjectId))
    }
    const {styles, forms, scenery, fallback} = spec.summaries[subjectId]
    cueHeadTitle.textContent = 'Compatible cues for ' + spec.display[subjectId] + ' (' + styles + ' style' + (styles === 1 ? '' : 's') + ')'
    cueButtons.innerHTML = ''
    const noneBtn = document.createElement('button')
    noneBtn.type = 'button'
    noneBtn.dataset.cue = ''
    noneBtn.textContent = 'none'
    noneBtn.setAttribute('aria-pressed', String(!activeCue))
    noneBtn.onclick = () => {
      prompt.value = spec.prompts[subjectId]
      go()
    }
    cueButtons.append(noneBtn)
    for (const [cueName, displayForm] of Object.entries(forms)) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.dataset.cue = cueName
      const isApprox = Object.hasOwn(fallback, cueName)
      const isScenery = scenery.includes(cueName) && !isApprox
      if (isScenery) btn.classList.add('is-scenery')
      if (isApprox) btn.classList.add('is-approx')
      btn.textContent = isApprox ? cueName + ' → ' + fallback[cueName] : cueName
      btn.title = isApprox ? 'Approximate cue mapped to ' + fallback[cueName] : (isScenery ? 'Resamples scenery (' + displayForm + ')' : displayForm)
      btn.setAttribute('aria-pressed', String(activeCue === cueName))
      btn.onclick = () => {
        prompt.value = composePrompt(subjectId, cueName)
        go()
      }
      cueButtons.append(btn)
    }
  }

  filterInput.oninput = () => {
    const term = filterInput.value.toLowerCase().trim().replace(/\\s+/g, ' ')
    let count = 0
    for (const btn of subjectBtnEls) {
      btn.hidden = !labelAliases[+btn.dataset.subject].some(t => t.includes(term))
      if (!btn.hidden) count++
    }
    matchesEl.textContent = count ? count + ' subject' + (count === 1 ? '' : 's') : 'No matches'
    subjectChoices.scrollTop = 0
  }

  function step(i) {
    stages[i].checked = true
    $('step').textContent = String(i).padStart(2, '0') + ' / 16'
  }

  function pause() {
    clearTimeout(timer)
    timer = 0
    $('replay').textContent = 'Replay'
  }

  function renderLine(phrase, n, noiseTape) {
    const text = phrase + '|' + noiseTape + '.'
    if (line.data !== text) line.data = text
    art.scrollTop = art.scrollLeft = 0
    art.setAttribute('aria-label', phrase + ', seed ' + n)
    $('current').textContent = phrase
    const edited = noiseTape !== baseTape
    $('currentSeed').textContent = edited ? 'Seed ' + n + ' · edited' : 'Seed ' + n
    $('count').textContent = text.length.toLocaleString('en-US') + ' characters'
    $('save').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text)
    $('copy').textContent = 'Copy line'
    $('share').textContent = 'Copy link'
    $('linkResult').hidden = true
    openStandard.href = '../harbor/#' + new URLSearchParams({v: '85', prompt: phrase, seed: String(n)})
  }

  function zoneLabel(idx) {
    const {cols} = MODES[gridMode]
    const r = Math.floor(idx / cols), c = idx % cols
    return ROW_LETTERS[r] + (c + 1)
  }

  function renderZones() {
    const {cols, rows} = MODES[gridMode]
    zoneGrid.dataset.mode = gridMode
    zoneOverlay.dataset.mode = gridMode
    zoneGrid.innerHTML = ''
    zoneOverlay.innerHTML = ''
    for (let i = 0; i < cols * rows; i++) {
      const label = zoneLabel(i)
      const isLocked = locked[i]
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'zone-cell'
      btn.dataset.zone = String(i)
      btn.setAttribute('aria-pressed', String(isLocked))
      btn.setAttribute('aria-label', 'Zone ' + label + ', ' + (isLocked ? 'locked' : 'unlocked'))
      const nameSpan = document.createElement('span')
      nameSpan.textContent = label
      const stateSpan = document.createElement('span')
      stateSpan.className = 'z-state'
      stateSpan.textContent = isLocked ? 'Lock' : 'Free'
      btn.append(nameSpan, stateSpan)
      btn.onclick = () => {
        locked[i] = !locked[i]
        renderZones()
        const lockedCount = locked.filter(Boolean).length
        setRegionStatus(lockedCount + '/' + locked.length + ' zones locked · Global composition ' + (lockGlobal.checked ? 'locked' : 'unlocked') + '.')
      }
      zoneGrid.append(btn)

      const cell = document.createElement('span')
      cell.className = isLocked ? 'is-locked' : ''
      cell.textContent = isLocked ? label + ' L' : label
      zoneOverlay.append(cell)
    }
    zoneOverlay.hidden = !showOverlay.checked
  }

  function setGridMode(nextMode) {
    if (nextMode === gridMode) return
    const nextLocked = new Array(MODES[nextMode].cols * MODES[nextMode].rows).fill(false)
    if (nextMode === '6x4') {
      for (let fr = 0; fr < 4; fr++) {
        for (let fc = 0; fc < 6; fc++) {
          nextLocked[fr * 6 + fc] = locked[Math.floor(fr / 2) * 3 + Math.floor(fc / 2)]
        }
      }
    } else {
      for (let cr = 0; cr < 2; cr++) {
        for (let cc = 0; cc < 3; cc++) {
          let count = 0
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              if (locked[(cr * 2 + dy) * 6 + (cc * 2 + dx)]) count++
            }
          }
          nextLocked[cr * 3 + cc] = count >= 3
        }
      }
    }
    gridMode = nextMode
    locked = nextLocked
    $('mode3x2').setAttribute('aria-pressed', String(nextMode === '3x2'))
    $('mode6x4').setAttribute('aria-pressed', String(nextMode === '6x4'))
    renderZones()
    const lockedCount = locked.filter(Boolean).length
    setRegionStatus('Grid ' + nextMode + ' · ' + lockedCount + '/' + locked.length + ' zones locked.')
  }

  function renderHistory() {
    variantList.innerHTML = ''
    const lbl = document.createElement('span')
    lbl.className = 'h-label'
    lbl.textContent = 'History (' + variants.length + '/' + MAX_VARIANTS + '):'
    variantList.append(lbl)
    for (const v of variants) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.dataset.variant = String(v.id)
      btn.textContent = v.label
      btn.title = v.note
      btn.setAttribute('aria-pressed', String(v.id === activeVariantId))
      btn.onclick = () => {
        pause()
        raw.checked = false
        step(16)
        currentTape = v.tape
        activeVariantId = v.id
        if (comparePair) {
          if (v.id === comparePair.before.id) compareShowing = 'before'
          else if (v.id === comparePair.after.id) compareShowing = 'after'
        }
        renderLine(currentPhrase, currentSeed, currentTape)
        renderCompareButton()
        renderHistory()
        setRegionStatus('Viewing ' + v.label + ' · ' + v.note)
      }
      variantList.append(btn)
    }
  }

  function renderCompareButton() {
    if (!comparePair) {
      compareToggle.disabled = true
      compareToggle.textContent = 'Before / After'
      compareToggle.setAttribute('aria-pressed', 'false')
      return
    }
    compareToggle.disabled = false
    const showingBefore = compareShowing === 'before'
    compareToggle.textContent = showingBefore ? 'Showing: Before' : 'Showing: After'
    compareToggle.setAttribute('aria-pressed', String(showingBefore))
  }

  function resetHistory(phrase, n, noiseTape) {
    baseVariantId = ++nextVariantId
    const entry = {id: baseVariantId, label: 'Base', prompt: phrase, seed: n, tape: noiseTape, note: 'Seed ' + n, isBase: true}
    variants = [entry]
    activeVariantId = entry.id
    comparePair = null
    compareShowing = 'after'
    renderCompareButton()
    renderHistory()
  }

  function regenerateUnlocked() {
    const {cols, rows} = MODES[gridMode]
    const totalZones = cols * rows
    const unlocked = []
    for (let i = 0; i < totalZones; i++) if (!locked[i]) unlocked.push(i)
    const mutateHeader = !lockGlobal.checked
    if (unlocked.length === 0 && !mutateHeader) {
      setRegionStatus('Unlock at least one zone or global composition to regenerate.', true)
      return
    }
    pause()
    raw.checked = false
    step(16)
    const prevTape = currentTape
    const prevSnapshot = variants.find(v => v.id === activeVariantId) || {id: activeVariantId, label: 'Prev', prompt: currentPhrase, seed: currentSeed, tape: prevTape, note: 'Previous state'}
    const chars = prevTape.split('')
    const rng = freshRng(currentSeed)

    if (mutateHeader) {
      const oldHeader = prevTape.slice(0, HEADER_LEN)
      let attempts = 0
      do {
        for (let i = 0; i < HEADER_LEN; i++) chars[i] = spec.alphabet[rng()]
        attempts++
      } while (attempts < 4 && chars.slice(0, HEADER_LEN).join('') === oldHeader)
    }

    const cellW = GRID_W / cols
    const cellH = GRID_H / rows
    let changedChars = mutateHeader ? HEADER_LEN : 0
    for (const z of unlocked) {
      const zr = Math.floor(z / cols), zc = z % cols
      const x0 = zc * cellW, y0 = zr * cellH
      for (let gy = y0; gy < y0 + cellH; gy++) {
        for (let gx = x0; gx < x0 + cellW; gx++) {
          const pos = HEADER_LEN + CHARS_PER_SITE * (gy * GRID_W + gx)
          chars[pos] = spec.alphabet[rng()]
          chars[pos + 1] = spec.alphabet[rng()]
          changedChars += CHARS_PER_SITE
        }
      }
    }

    const nextTape = chars.join('')
    const id = ++nextVariantId
    const label = 'V' + (id - baseVariantId)
    const note = unlocked.length + '/' + totalZones + ' zones (' + changedChars.toLocaleString('en-US') + ' chars) · header ' + (mutateHeader ? 'mutated' : 'locked')
    const entry = {id, label, prompt: currentPhrase, seed: currentSeed, tape: nextTape, note, isBase: false}
    variants.push(entry)
    while (variants.length > MAX_VARIANTS) variants.shift()
    currentTape = nextTape
    activeVariantId = id
    comparePair = {before: prevSnapshot, after: entry}
    compareShowing = 'after'
    renderLine(currentPhrase, currentSeed, currentTape)
    renderCompareButton()
    renderHistory()
    setRegionStatus('Regenerated ' + note + '.')
  }

  function bindLivePreview(fields, renderPreview, pausePreview, message, delay) {
    const toggle = $('livePreview')
    let pending = 0, composing = false
    function cancel() {
      clearTimeout(pending)
      pending = 0
    }
    function schedule(event) {
      cancel()
      if (composing || event?.isComposing) return
      if (!toggle.checked) return message(false)
      pausePreview()
      message(true)
      pending = setTimeout(() => {
        pending = 0
        if (toggle.checked && !composing) renderPreview()
      }, delay)
    }
    for (const field of fields) {
      field.addEventListener('compositionstart', () => { composing = true; cancel() })
      field.addEventListener('compositionend', event => { composing = false; schedule(event) })
      field.addEventListener('input', schedule)
    }
    toggle.addEventListener('change', schedule)
    window.addEventListener('pagehide', cancel)
    return cancel
  }

  const cancelPreview = bindLivePreview([prompt, seed], () => go(true), pause, live => {
    hint.classList.remove('bad')
    hint.textContent = live ? 'Updating preview…' : 'Live preview is off. Press Enter or Generate to apply edits.'
  }, 230)
  prompt.addEventListener('input', () => renderLexDiag())
  seed.addEventListener('input', () => renderLexDiag())

  function go(preview = false) {
    cancelPreview()
    const phrase = prompt.value.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
    const n = Number(seed.value)
    if (!/^\\d{1,10}$/.test(seed.value) || n > 4294967295) {
      renderLexDiag()
      return alert('Use a whole seed from 0 to 4294967295. The displayed line is unchanged.', true)
    }
    const diag = diagnosis(phrase, n)
    if (!diag) {
      pause()
      renderLexDiag()
      return alert('No supported subject. Try a known label from Harbor 85. The displayed line is unchanged.', true)
    }
    pause()
    raw.checked = false
    step(16)
    currentSubjectId = diag.id
    currentCueName = diag.cue
    renderExplorer(diag.id, diag.cue)
    if (preview && phrase === currentPhrase && n === currentSeed && currentTape) {
      renderLexDiag()
      alert(diag.message, false, diag.support)
      return
    }
    currentPhrase = phrase
    currentSeed = n
    baseTape = tape(n)
    currentTape = baseTape
    renderLine(phrase, n, currentTape)
    if (!preview) {
      prompt.value = phrase
      seed.value = String(n)
    }
    renderLexDiag()
    for (const button of list) {
      const [p, v] = spec.examples[Number(button.dataset.choice)]
      button.setAttribute('aria-pressed', String(p === phrase && n === v))
    }
    resetHistory(phrase, n, baseTape)
    setRegionStatus(locked.filter(Boolean).length + '/' + locked.length + ' zones locked · Global composition ' + (lockGlobal.checked ? 'locked' : 'unlocked') + '.')
    alert(diag.message, false, diag.support)
  }

  $('editor').addEventListener('submit', e => { e.preventDefault(); go() })
  for (const [id, d] of [['prev', -1], ['next', 1]]) {
    $(id).onclick = () => { seed.value = String((Number(seed.value) + d) >>> 0); go() }
  }
  for (const btn of list) btn.onclick = () => {
    const [p, n] = spec.examples[Number(btn.dataset.choice)]
    prompt.value = p
    seed.value = String(n)
    go()
    if (matchMedia('(max-width:870px)').matches) $('editor').scrollIntoView()
  }
  $('flip').onclick = () => {
    if (!/^\\d{1,10}$/.test(seed.value) || Number(seed.value) > 4294967295) return go()
    const n = Number(seed.value)
    const mask = 0b1011111
    const pos = spec.viewSeeds.indexOf(n & mask)
    const next = spec.viewSeeds[(pos + 1) % spec.viewSeeds.length]
    seed.value = String(((n & ~mask) | next) >>> 0)
    go()
  }

  $('mode3x2').onclick = () => setGridMode('3x2')
  $('mode6x4').onclick = () => setGridMode('6x4')
  $('lockAll').onclick = () => { locked.fill(true); renderZones(); setRegionStatus('All ' + locked.length + ' zones locked.') }
  $('unlockAll').onclick = () => { locked.fill(false); renderZones(); setRegionStatus('All ' + locked.length + ' zones unlocked.') }
  $('invertLocks').onclick = () => { locked = locked.map(v => !v); renderZones(); setRegionStatus('Inverted · ' + locked.filter(Boolean).length + '/' + locked.length + ' zones locked.') }
  lockGlobal.onchange = () => { setRegionStatus(locked.filter(Boolean).length + '/' + locked.length + ' zones locked · Global composition ' + (lockGlobal.checked ? 'locked' : 'unlocked') + '.') }
  showOverlay.onchange = () => { zoneOverlay.hidden = !showOverlay.checked }
  $('regenZones').onclick = regenerateUnlocked
  compareToggle.onclick = () => {
    if (!comparePair) return
    pause()
    raw.checked = false
    step(16)
    compareShowing = compareShowing === 'before' ? 'after' : 'before'
    const snap = comparePair[compareShowing]
    currentTape = snap.tape
    activeVariantId = snap.id
    renderLine(currentPhrase, currentSeed, currentTape)
    renderCompareButton()
    renderHistory()
    setRegionStatus((compareShowing === 'before' ? 'Before: ' : 'After: ') + snap.label + ' · ' + snap.note)
  }
  $('resetTape').onclick = () => {
    pause()
    raw.checked = false
    step(16)
    currentTape = baseTape
    resetHistory(currentPhrase, currentSeed, baseTape)
    renderLine(currentPhrase, currentSeed, currentTape)
    setRegionStatus('Reset to pure seed ' + currentSeed + ' tape.')
  }

  for (const [i, item] of stages.entries()) item.onchange = () => { pause(); step(i) }
  raw.onchange = () => { pause(); art.scrollTop = art.scrollLeft = 0 }
  $('replay').onclick = () => {
    if (timer) return pause()
    raw.checked = false
    $('replay').textContent = 'Pause'
    let i = 0
    function tick() {
      step(i++)
      if (i <= 16) timer = setTimeout(tick, 220)
      else pause()
    }
    tick()
  }
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(line.data)
      $('copy').textContent = 'Copied'
    } catch {
      pause()
      raw.checked = true
      const range = new Range()
      range.selectNodeContents(art)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      alert('The full line is selected. Press Ctrl+C or Command+C to copy it.')
    }
  }
  $('share').onclick = async () => {
    const url = new URL('https://glyphs.maxbridgland.com/neuron/harbor-lab/')
    if (location.protocol !== 'file:') url.href = location.href
    url.hash = new URLSearchParams({v: '85', prompt: currentPhrase, seed: String(currentSeed)})
    try {
      await navigator.clipboard.writeText(url.href)
      $('share').textContent = 'Copied!'
      if (currentTape !== baseTape) {
        setRegionStatus('Share link carries prompt & seed; use Copy line or Save line for edited noise.')
      }
    } catch {
      const input = $('linkResult')
      input.hidden = false
      input.value = url.href
      input.focus()
      input.select()
    }
  }

  function restore() {
    const params = new URLSearchParams(location.hash.slice(1))
    if (params.get('v') !== '85') return
    const p = params.get('prompt'), n = params.get('seed')
    if (!p || p.length > prompt.maxLength || !/^[a-z]+(?: [a-z]+)*$/.test(p) ||
        !/^\\d{1,10}$/.test(n || '') || Number(n) > 4294967295) return
    prompt.value = p
    seed.value = n
    go()
  }
  window.addEventListener('hashchange', restore)

  renderZones()
  go()
  restore()
})()
</script>
</body>
</html>
`
}
