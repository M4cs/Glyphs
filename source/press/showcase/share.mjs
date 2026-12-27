// Compose the cards entirely with type. capture.py renders these in Chrome.
import fs from 'node:fs'
import {brand} from './art/brand.mjs'
import {modelFolder,rawURL} from './paths.mjs'
const model=process.argv[2]||process.env.MODEL||'xl'
const high=process.argv[3]||process.env.ULTRA||''
const max=process.argv[4]||process.env.MAX_MODEL||''
const examples=JSON.parse(fs.readFileSync('showcase/prompts.json','utf8').replace(/^\uFEFF/,''))
if(!/^[a-zA-Z0-9_-]+$/.test(model))throw Error('Supply a model folder name.')
if(high&&!/^[a-zA-Z0-9_-]+$/.test(high))throw Error('Supply a model folder name.')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const choices=[
 ['gallery',examples.xl[0],'A diffusion model in a font.','Image generation, 3D graphics and games in TrueType.','glyphs.maxbridgland.com'],
 ['lab',examples.lab,'Type your own pixel art.','Enter a prompt. Watch the font turn noise into a picture.','glyphs.maxbridgland.com/neuron/']
]
if(high)choices.push(['ultra',examples.ultra,'Neuron Ultra','Explore the larger diffusion model, one line of text at a time.','glyphs.maxbridgland.com/neuron/ultra/'])
if(max)choices.push(['max',examples.max,'Neuron Max','Try the largest image grid with the same words and seed.','glyphs.maxbridgland.com/neuron/max/'])
fs.mkdirSync('showcase/check',{recursive:true})
for(const [id,phrase,label,desc,route] of choices){
 const name=id==='max'?max:id==='ultra'?high:model
 const folder=modelFolder(name)
 const {w,h,steps}=JSON.parse(fs.readFileSync(folder+'spec.json'))
 const noise=fs.readFileSync(folder+'noise.txt','utf8').trim()
 const font=rawURL(name)
 const unit=w>96?8:12
 const line=/ [0-9]{4}$/.test(phrase)?phrase:phrase+' 5218'
 const page=`<!doctype html><html lang="en"><meta charset="utf-8"><title>${id}</title>
 <style>
 @font-face{font-family:Grotesk;src:url('../seed/type/grotesk.woff2');font-weight:300 700}
 @font-face{font-family:Plex;src:url('../seed/type/mono.woff2')}
 @font-face{font-family:Neuron;src:url('${font}')}
 *{margin:0;box-sizing:border-box}
 body{font:500 24px/1.2 Grotesk,system-ui;color:#1d1d1b;background:#f7f5ee;width:1200px;height:630px;padding:0 55px}
 header,section,footer,strong{display:flex;align-items:center;justify-content:space-between}
 header{height:96px;border-bottom:2px solid;font-size:34px;letter-spacing:-.06em}
 strong{gap:14px}svg{width:45px;height:45px}
 code,footer{font:500 18px/1.2 Plex,monospace;letter-spacing:-.035em}
 section{height:456px}
 article{width:490px;padding:0 0 5px}
 h1{font-size:105px;letter-spacing:-.075em;line-height:.98;margin-left:-3px}
 em{color:#f44f21;font-style:normal;letter-spacing:-.048em}
 h2{font-size:32px;font-weight:650;letter-spacing:-.055em;margin:24px 0 13px}
 p{font-size:25px;letter-spacing:-.035em;line-height:1.3;color:#53514c;max-width:415px}
 figure{position:relative;width:576px;height:384px;overflow:hidden;border-radius:14px;background:#101722;box-shadow:0 4px #101722}
 pre{position:absolute;inset:0 auto auto 0;transform-origin:0 0;transform:scale(${576/(w*unit)});width:${w*unit}px;height:${h*unit}px;letter-spacing:0;white-space:pre;overflow:hidden;font:${h*unit}px/1 Neuron;font-feature-settings:"rlig" 1,"kern" 1;font-kerning:normal;font-variation-settings:"PLAY" ${steps}}
 footer{height:78px;border-top:1px solid #b9b5a9;color:#595751}
 </style>
 <header><strong>${brand.replace('currentColor','#fc512a')} Glyph Arcade</strong><code>${route}</code></header>
 <section><article><h1>Neuron<em>.ttf</em></h1><h2>${label}</h2><p>${desc}</p></article><figure><pre translate="no">${esc(line+'|'+noise)}</pre></figure></section>
 <footer><span>MAX BRIDGLAND</span><span>${esc(line)}</span></footer></html>`
 fs.writeFileSync('showcase/check/'+id+'-share.html',page)
}

