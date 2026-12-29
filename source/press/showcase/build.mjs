// Build the unpublished local release from the verified arcade ZIP and Neuron lab.
// Run in the parent directory with Node. No dependency install or network I/O.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {brand} from './art/brand.mjs'
import {glyph} from './art/icons.mjs'
import {transport} from './playhead.mjs'
import {spotlight} from './harbor.mjs'
import {buildHarborLab} from './harbor_lab.mjs'
import {classicLive} from './classic_live.mjs'
import {verify} from './verify-fonts.mjs'
import {modelFolder,labRoot,labFolder} from './paths.mjs'
import {bitsCSS} from './art/clock.mjs'
const options=Object.fromEntries(process.argv.slice(2).map(key=>{
 const [name,value]=key.replace(/^--/,'').split('=')
 return [name,value||true]
}))
const draft=options.draft===true
const rawDir=options.model||process.env.MODEL||'xl'
const highDir=options.ultra===true?'hd':options.ultra||process.env.ULTRA||''
const maxDir=options.max===true?'max':options.max||process.env.MAX_MODEL||''
if(maxDir&&!highDir)throw Error('Include Ultra when adding Max.')
if(highDir&&!/^[a-zA-Z0-9_-]+$/.test(highDir))throw Error('Supply a valid Ultra model folder name.')
if(!/^[a-zA-Z0-9_-]+$/.test(rawDir))throw Error('Supply a model folder name.')
const model=modelFolder(rawDir)
const source='showcase/',base=source+'seed/',art=source+'art/'
const lab=labFolder()
const site=source+(draft?'draft/':'site/')
const outputs='../../outputs/'
const host='https://glyphs.maxbridgland.com/'
const read=s=>fs.readFileSync(s)
const string=s=>read(s).toString('utf8').replace(/^\uFEFF/,'')
const json=s=>JSON.parse(string(s))
const hash=b=>createHash('sha256').update(b).digest('hex')
const exists=s=>fs.existsSync(s)
const url=(name,type)=>'data:'+type+';base64,'+read(name).toString('base64')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const show=n=>Number(n).toLocaleString('en-US')
const write=(file,d)=>{
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,d)
}
const written=new Set()
const save=(file,d)=>{
 if(!/^[a-zA-Z0-9_.\/-]+$/.test(file)||file.includes('..')||file.startsWith('/'))throw Error('Unexpected path '+file)
 write(site+file,d);written.add(file)
}
const copy=(file,dest)=>save(dest,read(file))
const list=dir=>fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isFile()).map(d=>d.name)
const spec=json(model+'spec.json')
const {w,h,steps,subjects,scenes}=spec
const tape=string(model+'noise.txt').trim()
if(tape.length!==w*h*(spec.channels||1)||[...tape].some(ch=>!spec.alphabet.includes(ch)))throw Error('Noise does not match this model.')
const examples=json(source+'prompts.json')
const promptList=['prism','ultra'].includes(rawDir)?examples.prism:examples.xl
const ultra=highDir?json(modelFolder(highDir)+'spec.json'):null
const highLab=labFolder('ultra')
const maximum=maxDir?json(modelFolder(maxDir)+'spec.json'):null
const models=[{folder:rawDir,slug:'Neuron-XL',route:'neuron/',source:lab,label:'Neuron.ttf',preview:'lab'}]
if(ultra)models.push({folder:highDir,slug:'Neuron-Ultra',route:'neuron/ultra/',source:highLab,label:'Neuron Ultra',preview:'ultra'})
if(maximum)models.push({folder:maxDir,slug:'Neuron-Max',route:'neuron/max/',source:labFolder('max'),label:'Neuron Max',preview:'max'})
const labConfig=dir=>{
 const text=string(dir+'index.html').match(/\bconst cfg=(\{[^\n]+\})/)?.[1]
 if(!text)throw Error('Inspect the lab manifest for '+dir)
 return JSON.parse(text)
}
const headline=labConfig(lab)
// A compact shortcut row for the existing native prompt radio group.
const designs={
 Drive:'M4 2h6v1h1v2h1v1h1v5h-1v1h-2v-1H4v1H2v-1H1V6h1V5h1V3h1ZM5 3v1H4v2h6V4H9V3ZM2 7v2h2V7ZM10 7v2h2V7Z',
 Duet:'M5 2h4V1h4v9h-1v1H9v-1H8V8h1V7h2V4L6 5v6H5v1H2v-1H1V9h1V8h2V2Z',
 Paint:'M6 1h2v2h5v7h-3v1h1v2H9v-1H8v-2H6v2H5v1H3v-2h1v-1H1V3h5ZM3 5v3h8V5ZM4 7h1V6h1v1h1v1H4ZM8 6h2v1H8Z',
 Chase:'M8 1h4L8 6h4L5 13H3l3-5H2Z',
 Magic:'M6 1h2v2h2v2H8v2H6V5H4V3h2ZM1 5h2v2H1Zm10-3h2v2h-2ZM1 8h12v2h-2v3H3v-3H1Z',
 Dream:'M5 1h3v1H6v2H5v3h1v2h2v1h3V9h2v2h-2v1H9v1H5v-1H3v-1H2V9H1V5h1V3h1V2h2ZM10 2h1v1h1v1h-1v1h-1V4H9V3h1Z',
}
const cues=promptList===examples.xl&&maximum&&headline.quad?examples.cues:[]
if(cues.length&&(cues.length!==promptList.length||new Set(cues).size!==cues.length||!cues.includes('Duet')||cues.some(name=>!Object.hasOwn(designs,name))))throw Error('Check the live scene labels in prompts.json')
const topics=cues.length?'<div class="topics">'+cues.map((name,i)=>
 `<label for="choice${i}" title="${esc(promptList[i])}"><svg viewBox="0 0 14 14" aria-hidden="true" fill="currentColor" fill-rule="evenodd"><path d="${designs[name]}"/></svg>${esc(name)}</label>`
).join('')+'</div>':''
const rawPreview=draft&&exists(lab+'Neuron-XL.ttf')&&string(lab+'proof.html').includes('Neuron-XL.ttf"')
const modelFile=rawPreview?'Neuron-XL.ttf':'Neuron-XL.woff2'
const labfont=lab+modelFile
const logo=brand.replace('currentColor','#fc512a')
const svg=(d,fill='none')=>`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="${fill}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
const icons={
 GRID:svg('M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z'),
 CARET:svg('m3 5 6 7-6 7M12 19h9'),
 PIC:svg('M3 4h18v16H3ZM3 17l6-7 5 5 3-3 4 5M14 8h1v1h-1Z'),
 STOP:svg('M6 6h12v12H6Z','currentColor'),
 CODE:glyph('code'),PLAY:glyph('play'),PAUSE:glyph('pause'),PLANE:glyph('plane'),ARROW:glyph('up'),DOWN:glyph('download')
}
const desc='A diffusion model inside a font. Type a prompt and watch text turn into pixel art.'
const pairDesc='See a font draw a red panda. Try 85 subjects in Harbor, make pixel art in Trail or play a game inside a TrueType font.'
const metadata=(route,title,info,social)=>`<link rel="canonical" href="${host+route}">
<meta property="og:url" content="${host+route}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(info)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${host+social}">
<meta name="twitter:card" content="summary_large_image">`
function withMeta(markup,route,title,info,social) {
 return markup.replace(/<link rel="canonical"[^>]*>/gi,'').replace(/<meta [^>]*(?:property="og:[^"]*"|name="twitter:card")[^>]*>/gi,'')
 .replace(/<title>/i,()=>metadata(route,title,info,social)+'\n<title>')
}
const seedRoot=string(base+'index.html')
const archive=/class="entry ([^"]+)" href="([^"]+)" data-id="([^"]+)">\s*<img [^>]*?src="([^"]+)"[^>]*>\s*<div class="caption"><div><b>([^<]+)<\/b><small>([^<]+)<\/small>/g
const cards=Object.fromEntries(Array.from(seedRoot.matchAll(archive),([,tag,route,id,img,title,info])=>[id,{id,tag,route,img,title,info}]))
if(Object.keys(cards).length!==23||!cards.neuron)throw Error('Review the baseline gallery.')
cards.classic={...cards.neuron,id:'classic',route:'neuron/classic/',title:'Neuron Classic',info:'Try the first 32 × 24 pixel model'}
const thumbnail=(name,file)=>{
 const data=read(art+file)
 const img='cards/'+name+'-'+hash(data).slice(0,12)+path.extname(file)
 save(img,data)
 return img
}
cards.neuron={id:'neuron',tag:'lab',route:'neuron/',img:thumbnail('neuron-xl','neuron.png'),title:'Neuron XL',info:'Generate pixel art from a prompt'}
cards.studio={id:'studio',tag:'game lab',route:'studio/',img:thumbnail('studio','studio.webp'),title:'Glyph Studio',info:'Build and compile a playable font'}
const order='neuron studio recursorii facet orbit flight film dungeonii lantern dither vista atlas sunvault afterburn crownfall recursor classic bramble relay dungeon echo clash pip firststeps cube'.split(' ')
const links=json(art+'links.json')
// These standalone editions are frozen web programs. A clean release build
// uses only the reviewed files listed here, never the private training store.
const pair=json(art+'latent-release.json')
const frozen=process.env.GLYPHS_RELEASE_SITE||path.resolve('../../site')
for(const id of ['harbor','trail','harbor-19']){
 const {files,title,info}=pair[id],route='neuron/'+id+'/'
 for(const [file,pin] of Object.entries(files)){
   if(!/^(?:inputs\/)?[a-zA-Z0-9.-]+$/.test(file)||file.includes('..'))throw Error('Invalid frozen path '+file)
   const bytes=read(path.join(frozen,route,file))
   if(hash(bytes)!==pin)throw Error('Check frozen '+route+file)
   save(route+file,bytes)
 }
 cards[id]={id,tag:'lab',route,img:route+'preview.png',title,info}
 links[id]=host+route
}
save('neuron/harbor-lab/index.html',buildHarborLab({
 harborHtml:string(site+'neuron/harbor/index.html'),
 firstLine:string(site+'neuron/harbor/inputs/p0.txt').trim()
}))
if(ultra){
 const hero='ultra.png'
 cards.ultra={id:'ultra',tag:'lab',route:'neuron/ultra/',img:thumbnail('neuron-ultra',hero),title:'Neuron Ultra',info:'Try the larger '+ultra.w+' × '+ultra.h+' model'}
 order.splice(3,0,'ultra')
 links.ultra='Neuron-Ultra.html'
}
if(maximum){
 cards.max={id:'max',tag:'lab',route:'neuron/max/',img:thumbnail('neuron-max','max.png'),title:'Neuron Max',info:'Explore the '+maximum.w+' × '+maximum.h+' image grid'}
 links.max='Neuron-Max.html'
 order.splice(2,2,'ultra','max','recursorii')
}
order.unshift('harbor','trail')
order.splice(order.indexOf('classic'),0,'harbor-19')
if(new Set(order).size!==Object.keys(cards).length||order.some(key=>!cards[key]||!links[key]))throw Error('Review card and offline link lists.')
const sheet=spec.channels===2?json(art+'lines.json'):null
const cells=[]
if(sheet){
 if(JSON.stringify(sheet.prompts)!==JSON.stringify(examples.wall)||sheet.noise!==hash(read(model+'noise.txt')))throw Error('Refresh prompt captures and noise manifest.')
 const raw=model+'Neuron.ttf'
 if(exists(raw)&&hash(read(raw))!==sheet.ttf)throw Error('Refresh prompt captures from the current font.')
 for(const [i,[text,seed]] of sheet.prompts.entries()){
   const filename='line-'+i+'.png'
   if(hash(read(art+filename))!==sheet.shots[i])throw Error('Unexpected capture bytes in '+filename)
   cells.push({text,seed,file:thumbnail('text-'+i,filename)})
 }
}
const changed=new Set(['index.html','share.png','sitemap.xml','404.html'])
const baselinePaths=json(source+'baseline.json')
for(const key of baselinePaths){
 if(changed.has(key))continue
 if(key.startsWith('neuron/')){
    const newname='neuron/classic/'+key.split('/').at(-1)
    if(key==='neuron/index.html'){
       const old=string(base+key).replace('href="../#collection"','href="../../#collection"')
       save(newname,classicLive(withMeta(old,cards.classic.route,'Neuron Classic · Glyph Arcade',cards.classic.info,'neuron/classic/share.jpg')))
    }else copy(base+key,newname)
 }else copy(base+key,key)
}
for(const variant of models){
 const {source:here,route,slug,label,preview}=variant
 const labfiles=list(here)
 const cfg=labConfig(here)
 variant.trio=!!cfg.trio
 variant.quad=!!cfg.quad
 variant.groups=!!cfg.groupGuide
 variant.cameras=!!cfg.cameras
 variant.multilingual=!!cfg.multilingual
 const ref=modelFolder(variant.folder)
 const raw=!cfg.compressed
 const dims=json(ref+'spec.json')
 if(cfg.fixture||dims.w!==cfg.w||dims.h!==cfg.h||dims.channels!==cfg.channels||(raw&&cfg.bytes>128*1024*1024))throw Error('Incompatible lab for '+route)
 variant.width=cfg.w
 variant.height=cfg.h
 variant.steps=cfg.steps
 if(maximum&&!draft){
   if(['trio','relations','cameras','multilingual','quad','groupGuide'].some(k=>Boolean(cfg[k])!==Boolean(headline[k]))||cfg.steps!==headline.steps)throw Error('Inconsistent controls on '+route)
   if(JSON.stringify(subjects)!==JSON.stringify(dims.subjects)||JSON.stringify(scenes)!==JSON.stringify(dims.scenes))throw Error('The model vocabulary differs on '+route)
 }
 if(cfg.local||cfg.slug!==slug||cfg.steps!==json(ref+'spec.json').steps||cfg.noise!==string(ref+'noise.txt').trim())throw Error('Lab config mismatch for '+route)
 if(raw&&!draft)throw Error('Use a compressed lab or --draft.')
 if(exists(ref+'Neuron.ttf')&&fs.statSync(ref+'Neuron.ttf').size!==cfg.bytes)throw Error('Unexpected TTF byte count for '+route)
 const parts=Array.from({length:cfg.shards},(_,i)=>slug+'.ttf.gz'+(cfg.shards===1?'':'.'+(i+1)))
 if(!raw){
   for(const part of parts)if(!labfiles.includes(part))throw Error('Missing '+route+part)
 }
 for(const file of labfiles){
   if(file===slug+'.ttf'){
     if(raw)copy(here+file,route+file)
     continue
   }
   if(raw&&file.startsWith(slug+'.'))continue
   if(file.startsWith(slug+'.ttf.gz')&&!parts.includes(file))continue
   if(!/^(?:index\.html|proof\.html|MODEL\.woff2|MODEL\.ttf\.gz(?:\.\d+)?|share\.(?:png|jpg)|licenses\.txt)$/.test(file.replace(slug,'MODEL')))throw Error('Review lab release file '+file)
   if(file==='index.html'){
     const root=route==='neuron/'?'./':'../'
     const nav='<div data-latent-links style="display:flex;justify-content:flex-end;gap:1.1em;flex-wrap:wrap;align-items:center;padding:12px 0 0;font-size:14px"><span>Latent diffusion</span><a href="'+root+'harbor/" style="text-decoration:underline;text-underline-offset:4px">Harbor ↗</a><a href="'+root+'trail/" style="text-decoration:underline;text-underline-offset:4px">Trail ↗</a><a href="https://github.com/M4cs/Neuron.ttf" style="text-decoration:underline;text-underline-offset:4px">Source on GitHub ↗</a></div>'
     const original=string(here+file).replace(/<div data-latent-links [^\n]*?<\/div>/,'')
     save(route+file,withMeta(original.replace('</header>','</header>'+nav),route,label+' · Glyph Arcade',desc,route+'share.png'))
   }
   else copy(here+file,route+file)
 }
 if(!draft){
   for(const expected of ['index.html','proof.html',slug+'.woff2'])if(!labfiles.includes(expected))throw Error(route+expected+' required.')
   const identity=verify(read(here+slug+'.woff2'),Buffer.concat(parts.map(part=>read(here+part))),json(ref+'spec.json'),cfg.bytes)
   if(exists(ref+'Neuron.ttf')&&hash(read(ref+'Neuron.ttf'))!==identity.ttf)throw Error('Unexpected TrueType download for '+route)
   variant.identity=identity
   console.log(slug,identity.tables,'web tables checked against the original TTF',identity.ttf)
   copy(art+preview+'-share.png',route+'share.png')
 }
}
copy(art+'Slipstream.woff2','type/Slipstream.woff2')
const modelPath='neuron/'+modelFile
const {stepView,compact,frameCSS,lampCSS}=transport(steps)
const promptView=promptList.map((s,i)=>`<input type="radio" id="choice${i}" name="prompt" aria-label="${esc(s)}"${i===0?' checked':''}>
   <div class="prompt sample${i}"><code>${esc(s)}</code><small>${i+1} / ${promptList.length}</small>
     <label for="choice${(i+promptList.length-1)%promptList.length}" title="Previous sample">${glyph('left')}</label>
     <label for="choice${(i+1)%promptList.length}" title="Next sample">${glyph('right')}</label>
   </div>`).join('\n')
const locales=headline.multilingual?examples.languages:[]
const languageCSS=locales.map(([code])=>`.polyglot:has(#tag-${code}:checked) .words-${code}{display:flex}`).join('\n')
const generatedCSS=`${languageCSS}
.specimen,.polyglot{--nx:${w};--ny:${h};--passes:${steps};--length:${Math.max(14,Math.ceil((w*h/3456)**1.4*(spec.channels===2?28:14)))}s;--frame:${steps}}
${promptList.map((s,i)=>`#choice${i}:checked+.prompt{display:flex}
.specimen:has(#choice${i}:checked) .field pre.sample${i}{display:block}
.feature:has(#choice${i}:checked) .actions .sample${i}{display:inline-flex}
.specimen:has(#choice${i}:checked) .topics label[for=choice${i}]{background:#101722;color:white;border-color:#ff7040}
.specimen:has(#choice${i}:checked) .topics label[for=choice${i}] svg{color:#ff784d}
.feature:has(#choice${i}:checked) .lineup .sample${i}{display:flex}`).join('\n')}
${frameCSS}`
const active=promptList.map((s,i)=>`<pre class="sample${i}" translate="no" spellcheck="false" aria-label="${esc(s)}, rendered in Neuron XL">${esc(s+' 5218|'+tape)}</pre>`).join('\n')
function output(isLocal){
 const route=(url,file)=>isLocal?file:url
 const showcase=spotlight({
    records:pair.harbor.picks,lines:string(site+'neuron/harbor/inputs.txt').trim().split(/\r?\n/),
    png:f=>isLocal?url(site+'neuron/harbor/'+f,'image/png'):'neuron/harbor/'+f,
    icons,esc,href:route(cards.harbor.route,links.harbor)
 })
 const format=name=>name.endsWith('.ttf')?'ttf':'woff2'
 const font=name=>isLocal?url(site+name,'font/'+format(name)):name
 const face=(family,file)=>`@font-face{font-family:${family};src:url("${font(file)}") format("${format(file)==='ttf'?'truetype':'woff2'}");font-display:block}`
 const style=[string(art+'base.css').replace('GROTESK',font('type/grotesk.woff2')).replace('MONOFONT',font('type/mono.woff2')),
   face('Air','type/Slipstream.woff2'),face('Neuron',modelPath),face('Ghost','type/mono.woff2').replace('font-display:block','font-display:block;size-adjust:.1%'),string(source+'home.css'),showcase.rules,generatedCSS,lampCSS,bitsCSS('.sample .render')].join('\n')
 const favicon='data:image/svg+xml;base64,'+Buffer.from(logo.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')).toString('base64')
 const meta=(isLocal?'':metadata('','Glyph Arcade · Neuron.ttf and the TrueType game engine',pairDesc,'share.png')+`
<link rel="apple-touch-icon" href="icon.png">`)+'\n<link rel="icon" href="'+favicon+'">'
 const openLine=(text,seed='5218',lang='en',edition=models[0])=>{
    const q=new URLSearchParams({input:text,seed,mode:'stepped',step:String(edition.steps)})
    if(lang!=='en')q.set('lang',lang)
    return esc(route(edition.route,edition.slug+'.html')+'#'+q)
 }
 const choices=maximum?promptList.map((phrase,i)=>{
   const targets=models.map(m=>{
      const name=m.slug.slice(7)
      return `<a class="edition" href="${openLine(phrase,undefined,'en',m)}" aria-label="Open this prompt in Neuron ${name} at ${m.width} by ${m.height} pixels" data-font="${m.slug}"><strong>${name} ${icons.ARROW}</strong><span>${m.width} × ${m.height}</span></a>`
   }).join('')
   return '<nav class="chooser sample'+i+'" aria-label="Open the selected prompt at another resolution">'+targets+'</nav>'
 }).join('\n'):''
 const editions=maximum?`<div class="specs lineup">${choices}<div class="inventory"><span>${show(subjects.length-1)} subjects</span><span>${show(scenes.length-1)} scenes</span><span>${steps} steps</span></div></div>`:
 `<dl class="specs"><div><dt>Resolution</dt><dd>${w} × ${h}</dd></div><div><dt>Subjects</dt><dd>${show(subjects.length-1)}</dd></div><div><dt>Scenes</dt><dd>${show(scenes.length-1)}</dd></div>${ultra?'<div class="hires"><dt>'+ultra.w+' × '+ultra.h+'</dt><dd><a href="'+route('neuron/ultra/',links.ultra)+'">Ultra '+icons.ARROW+'</a></dd></div>':''}</dl>`
 const translations=locales.map(([code,name,text],i)=>{
   if(!/^[a-z]{2}$/.test(code)||text.includes('|')||code==='en'&&i!==0)throw Error('Review locale '+code)
   const tag=i?'lang'+code+' ':''
   return {
     choice:`<label title="${esc(name)}" lang="${code}"><input type="radio" name="locale" id="tag-${code}" aria-label="${esc(name)}"${i?'':' checked'}>${code.toUpperCase()}</label>`,
     line:`<div class="words words-${code}"><div class="phrase-tape"><pre translate="no" spellcheck="false" aria-label="A blue toad driving a red car">${esc(tag+text+' 5218|'+tape)}</pre></div><a class="locale-link" href="${openLine(text,undefined,code)}" title="Edit this prompt in Neuron XL"><code>${tag?'<b>'+tag+'</b>':''}<span lang="${code}">${esc(text)}</span></code>${icons.ARROW}</a></div>`
   }
 })
 const languages=translations.length?`<section class="lingua" aria-labelledby="tongue"><h3 id="tongue">Six ways to say it</h3>
   <p>Change the language. The font reads a different line of text and draws the same scene.</p>
   <div class="polyglot" translate="no"><div role="radiogroup" class="languages" aria-label="Prompt language">${translations.map(t=>t.choice).join('')}</div>
   ${translations.map(t=>t.line).join('\n')}</div></section>`:''
 const frames=headline.cameras?examples.camera.map(([name,prompt])=>`<a class="lens" href="${openLine(prompt)}">${esc(name)}</a>`):[]
 const camera=frames.length?`<p>The seed also sets the framing. Try a ${frames[0]} or a ${frames[1]} of the driver with the same seed. In the editor, select <b>Fixed shot</b> to keep the camera still when changing seeds.</p>`:''

 const edit=promptList.map((phrase,i)=>'<a class="link orange remix sample'+i+'" href="'+openLine(phrase)+'" aria-label="Edit this prompt in Neuron XL">Edit prompt '+icons.ARROW+'</a>').join('\n')
 const rows=cells.map(({text,seed,file})=>{
   const img=isLocal?url(site+file,'image/png'):file
   return '<a class="line" href="'+openLine(text,seed)+'" aria-label="Edit prompt, '+esc(text)+'">'+
   '<img alt="" width="288" height="192" src="'+img+'" decoding="async"><span><code translate="no">'+esc(text)+'</code>'+icons.ARROW+'</span></a>'
 }).join('\n')
 const dreamLink=topics?`<a class="dream-max" href="${openLine(examples.max,undefined,'en',models.at(-1))}" aria-label="Open ${esc(examples.max)} in Neuron Max">See the astronaut’s dream in Max ${icons.ARROW}</a>`:''
 const contact=rows?`<section class="press" aria-labelledby="press-label"><div class="pick"><h2 id="press-label">Same font, twelve prompts.</h2><div class="pick-links"><span>Pick a capture to edit it${dreamLink?'':' '+icons.ARROW}</span>${dreamLink}</div></div><div class="sheet">${rows}</div></section>`:''
 const items=order.map((id,i)=>{
    const {route:link,img,info,title,tag}=cards[id]
    const src=isLocal?url(site+img,'image/'+path.extname(img).slice(1)):img
    return `<a class="entry ${tag}" href="${esc(route(link,links[id]))}" data-id="${id}">
      <img alt="" class="preview" src="${src}" loading="lazy" decoding="async">
      <div class="caption"><div><b>${esc(title)}</b><small>${esc(info)}</small></div><span>${glyph('up')}</span></div>
    </a>`
 }).join('\n')
 const values={
   TRYHARBOR:showcase.launch,HARBORSHOW:showcase.viewer,
   ORIGINAL:route(cards['harbor-19'].route,links['harbor-19']),
   XLSTILL:isLocal?url(site+cards.neuron.img,'image/png'):cards.neuron.img,
   ...icons,META:meta,STYLE:style,BRAND:logo,COUNT:order.length,CARDS:items,WALL:contact,EDIT:edit,FLIGHTLINE:esc(string(site+'flight/Slipstream.txt')),
   EDITIONS:editions,TOPICS:topics,
   HARBOR:route(cards.harbor.route,links.harbor),HARBORLAB:route('neuron/harbor-lab/',host+'neuron/harbor-lab/'),TRAIL:route(cards.trail.route,links.trail),
   ONELINE:route(cards.harbor.route,links.harbor)+'one.html',
   HPROOF:route(cards.harbor.route,links.harbor)+'proof.html',TPROOF:route(cards.trail.route,links.trail)+'proof.html',
   TIMAGE:isLocal?url(site+cards.trail.img,'image/png'):cards.trail.img,
   EDITIONNOTE:maximum?'<p>Open the same prompt in XL, Ultra or Max. The editors carry your words and seed across sizes. Each font uses its own noise grid.</p>':'',
   ULTRAPROOF:models.slice(1).map(m=>'<a href="'+route(m.route+'proof.html',m.slug+'-noJS.html')+'">Inspect '+m.slug.slice(7)+' at '+m.width+' × '+m.height+' '+icons.ARROW+'</a>').join(''),
   LANGUAGES:languages,CAMERA:camera,
   COMPOSE:topics?`Combine up to four subjects, including props. <a class="duet" href="${openLine(promptList[cues.indexOf('Duet')])}">Open the duet</a> and swap the sax for a guitar, or give the drums to a rabbit.`:headline.quad?'Combine subjects with actions. Give the driver a crown and a passenger, then move the car to a rainy town.':headline.trio?'Combine up to three subjects. Give the driver a crown or a passenger, then move the car to a rainy town.':spec.channels===2?'Action words arrange two subjects. Try a toad driving a car, then swap the driver or change the setting.':promptList===examples.xl?'Pair two subjects, choose a setting and change the seed to vary the details.':'A subject, a setting and a seed can produce different combinations.',
   NOTICES:string(site+'licenses.txt').replaceAll('-->','—>'),NEURON:route('neuron/',links.neuron),CLASSIC:route('neuron/classic/',links.classic),
   PROOF:route('neuron/proof.html','Neuron-XL-noJS.html'),
   FONTSIZE:(fs.statSync(labfont).size/1e6).toFixed(1),PROMPTS:promptView,STEPS:steps,STEPBTNS:stepView,COMPACT:compact?' long':'',NEURONTEXT:active,NOISECOUNT:show(tape.length),
   FLIGHT:route('flight/',links.flight),STUDIO:route('studio/',links.studio),FILM:route('film/',links.film),
   ORBITCSS:route('orbit/proof.html','Orbit-noJS.html'),FLIGHTCSS:route('flight/proof.html','Slipstream-noJS.html'),
   FACETCSS:route('facet/proof.html','Facet-noJS.html'),SOURCE:route('downloads/Facet-SDK.zip','Facet-SDK.zip')
 }
 return string(source+'home.html').replace(/@@([A-Z]+)@@/g,(s,key)=>{if(values[key]==null)throw Error(key);return values[key]})
}
const offline=output(true)
write(draft?source+'check/home.html':outputs+'Glyphs-Preview.html',offline)
save('index.html',output(false))
const allowed=['',...order.map(id=>cards[id].route)]
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+allowed.map(url=>'<url><loc>'+host+url+'</loc></url>').join('\n')+'\n</urlset>\n')
save('404.html',string(base+'404.html').replace('There’s no game at this address.','There’s no experiment at this address.'))
if(!draft){
 copy(art+'pair-share.png','share.png')

}
const records=models.map(m=>({...m,source:m.source.slice(labRoot.length)}))
write(source+(draft?'draft-models.json':'release-models.json'),JSON.stringify(records,null,2))
write(source+(draft?'draft-paths.json':'release-paths.json'),JSON.stringify(Array.from(written).sort(),null,2))
console.log('Staged',written.size,'files for',order.length,'entries and',promptList.length,'live prompts. Offline size',Buffer.byteLength(offline),'bytes.')

