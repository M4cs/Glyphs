// This page is a text editor and transport. The shaping engine receives
// the exact typed line and the PLAY coordinate. There is no neural runtime.
const $=id=>document.getElementById(id)
const file=location.protocol==='file:'
const screen=$('screen'),viewer=$('viewer'),promptBox=$('prompt')
const baseName=config.name,land=baseName==='Vista',steps=config.steps
const noMotion=matchMedia('(prefers-reduced-motion:reduce)').matches
const bank=new Map(config.phrases.map(([a,p,s])=>[a,[p,s]]))
const titleCase=s=>s[0].toUpperCase()+s.slice(1)
const seedCode=n=>String(n).padStart(4,'0')
const dice=n=>Math.floor(Math.random()*n)
const selected=(el,v)=>el.setAttribute('aria-pressed',String(!!v))
const on=(id,fn)=>$(id).addEventListener('click',fn)
let current,position=steps,nextTimer,notice,revision=0
function toast(message){
 clearTimeout(notice);$('toast').textContent=message;$('toast').hidden=false
 notice=setTimeout(()=>$('toast').hidden=true,2900)
}
if(file){
 $('Vista').href='Vista.html';$('Dither').href='Dither.html'
 $('brand').href='Glyphs.html';$('all').href='Glyphs.html#collection'
}
$(baseName).setAttribute('aria-current','page')
function frame(text,step){
 const box=document.createElement('span')
 box.className='frame';box.setAttribute('aria-hidden','true')
 const art=document.createElement('span')
 art.translate=false;art.spellcheck=false;art.className='art'
 art.style.fontVariationSettings='"PLAY" '+step
 art.textContent=text;box.append(art)
 return box
}
function phrase(p,s,n){
 const a=config.colors[p],b=config.subjects[s]
 const link=land?(['castle','city'].includes(b)?' over a ':' over the '):' '
 return a+link+b+' '+seedCode(n)
}
function parse(line){
 const value=line.trim().replace(/\s+/g,' ')
 const match=value.match(/^([a-zA-Z -]+?)(?:[ -](\d{4}))?$/)
 if(!match)return null
 const info=bank.get(match[1].replace(/-/g,' ').toLowerCase())
 if(!info)return null
 return {value,p:info[0],s:info[1],seed:Number(match[2]||5218)}
}
function stop(){
 clearTimeout(nextTimer);nextTimer=null
 viewer.classList.remove('playing')
 $('run').setAttribute('aria-label',position===steps?'Replay steps':'Resume steps')
}
function show(k){
 position=k
 screen.style.fontVariationSettings='"PLAY" '+k
 $('scrub').value=k
 $('scrub').style.setProperty('--fill',100*k/steps+'%')
 $('counter').textContent=k+' / '+steps
 for(const [i,b] of Array.from($('steps').children).entries())selected(b,i===k)
}
function reveal(on){
 viewer.classList.toggle('literal',on);selected($('plain'),on)
}
function play(index=0){
 stop();reveal(false)
 viewer.classList.add('playing')
 $('run').setAttribute('aria-label','Pause')
 const advance=()=>{
   show(index)
   if(index>=steps)stop()
   else{index++;nextTimer=setTimeout(advance,land?265:290)}
 }
 advance()
}
function setPrompt(value,animate=true){
 const valid=parse(value)
 const wrong=!valid
 $('error').hidden=!wrong
 promptBox.setAttribute('aria-invalid',String(wrong))
 if(wrong){
    $('error').textContent=land?'Try “moonlight over the city” with an optional four-digit seed.':'Try “mint owl” with an optional four-digit seed.'
    return
 }
 current=valid
 const {value:text,p,s,seed}=current
 revision++
 stop();reveal(false)
 screen.textContent=text
 screen.setAttribute('aria-label',text)
 promptBox.value=text
 $('object').value=String(s)
 $('seed').value=seedCode(seed)
 $('current').textContent=config.colors[p]
 for(const [i,b] of Array.from($('colors').children).entries())selected(b,i===p)
 for(const [i,b] of Array.from($('steps').children).entries())b.replaceChildren(frame(text,i))
 if(animate&&!noMotion)play()
 else show(steps)
}
function refresh(p=current.p,s=current.s,seed=current.seed){
 setPrompt(phrase(p,s,seed))
}
function switchSeed(){
 const txt=$('seed').value.trim()
 if(!/^\d{1,4}$/.test(txt)){$('seed').value=seedCode(current.seed);toast('Enter a number from 0000 to 9999.');return}
 const v=Number(txt)
 if(v===current.seed){$('seed').value=seedCode(v);return}
 setPrompt(current.value.replace(/[ -]\d{4}$/,'')+' '+seedCode(v))
}
function cards(change){
 $('cards').replaceChildren()
 for(const sample of config.samples){
    const p=parse(sample)
    const text=change?phrase(p.p,p.s,dice(10000)):sample
    const b=document.createElement('button');b.className='card'
    b.innerHTML='<span class="preview"></span><span class="label"><b></b><small></small></span>'
    b.firstChild.append(frame(text,steps))
    b.querySelector('b').textContent=titleCase(text.slice(0,-5))
    b.querySelector('small').textContent=text.slice(-4)
    b.title=text;b.setAttribute('aria-label','Use prompt '+text)
    b.onclick=()=>{
       setPrompt(text)
       if(viewer.getBoundingClientRect().top<0)$('lab').scrollIntoView({behavior:noMotion?'auto':'smooth',block:'start'})
    }
    $('cards').append(b)
 }
}
for(let i=0;i<=steps;i++){
 const b=document.createElement('button');b.className='pic'
 b.title=i?'Step '+i:'Initial noise';b.setAttribute('aria-label',b.title)
 b.onclick=()=>{stop();reveal(false);show(i)}
 $('steps').append(b)
}
for(const [i,name] of config.subjects.entries())$('object').add(new Option(titleCase(name),String(i)))
for(const [i,name] of config.colors.entries()){
 const b=document.createElement('button')
 b.title=titleCase(name);b.setAttribute('aria-label',b.title)
 b.style.background='linear-gradient(155deg,'+config.swatches[i].join(',')+')'
 b.onclick=()=>refresh(i)
 $('colors').append(b)
}
$('object').onchange=()=>refresh(current.p,Number($('object').value))
$('seed').onchange=switchSeed
$('seed').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('seed').blur()}}
$('promptForm').onsubmit=e=>{e.preventDefault();setPrompt(promptBox.value)}
promptBox.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();setPrompt(promptBox.value)}
 if(e.key==='Escape'){promptBox.value=current.value;$('error').hidden=true;promptBox.removeAttribute('aria-invalid')}
}
promptBox.oninput=()=>{$('error').hidden=true;promptBox.removeAttribute('aria-invalid')}
on('roll',()=>setPrompt(current.value.replace(/[ -]\d{4}$/,'')+' '+seedCode((current.seed+1+dice(9999))%10000)))
on('random',()=>refresh(dice(config.colors.length),dice(config.subjects.length),dice(10000)))
on('remix',()=>cards(true))
$('scrub').oninput=()=>{stop();reveal(false);show(+$('scrub').value)}
on('plain',()=>reveal(!viewer.classList.contains('literal')))
on('run',()=>{if(nextTimer)stop();else play(position===steps?0:position)})
on('full',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await viewer.requestFullscreen()}
 catch{toast('Use your browser’s fullscreen command.')}
})
on('copy',async()=>{
 try{await navigator.clipboard.writeText(current.value);toast('Prompt copied.')}
 catch{
    promptBox.focus();promptBox.select()
    toast(document.execCommand('copy')?'Prompt copied.':'Copy the selected prompt.')
 }
})
on('help',()=>$('how').open=true)
if(location.hash==='#how')$('how').open=true
const url=()=>$('typeface').textContent.match(/url\("([^"]+)"\)/)[1]
function save(href,name){
 const a=document.createElement('a');a.href=href;a.download=name
 document.body.append(a);a.click();a.remove()
}
on('get',()=>save(url(),baseName+'.ttf'))
async function embed(){
 if(url().startsWith('data:'))return url()
 const response=await fetch(url(),{credentials:'omit'})
 if(!response.ok)throw Error('Font unavailable')
 const data=await response.blob()
 return await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result);reader.onerror=reject
    reader.readAsDataURL(new Blob([data],{type:'font/ttf'}))
 })
}
on('proof',async()=>{
 try{
    const line=current.value
    const html=minimal(line,await embed(),land)
    const blob=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
    save(blob,baseName+'-'+line.toLowerCase().replaceAll(' ','-')+'.html')
    setTimeout(()=>URL.revokeObjectURL(blob),30000)
    toast('Saved your prompt in a script-free HTML page.')
 }catch{toast('Could not read the font for export. Try downloading the .ttf.')}
})
setPrompt(config.opening,false)
cards(false)
const initial=revision
document.fonts.load('108px Sample',current.value).then(()=>{
 if(!noMotion&&initial===revision&&!viewer.classList.contains('literal'))play()
}).catch(()=>toast('The font did not load. Try a current desktop Chrome or Edge browser.'))


// This inspector reads the actual directory and bytes of the font on demand.
// It has no role in rendering prompts. The two private tables are optional.
function binaryFile(bytes,name){
 const href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
 save(href,name)
 setTimeout(()=>URL.revokeObjectURL(href),30000)
}
async function fontData(){
 const src=url()
 if(src.startsWith('data:')){
    const raw=atob(src.slice(src.indexOf(',')+1))
    const bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
    return bytes
 }
 const res=await fetch(src,{credentials:'omit'})
 if(!res.ok)throw Error('No font')
 return new Uint8Array(await res.arrayBuffer())
}
const tokenNumber=v=>Number(v).toLocaleString('en-US')
const size=v=>v>=1e6?(v/1e6).toFixed(2)+' MB':(v/1e3).toFixed(1)+' kB'
let inspected=false
$('inspect').addEventListener('toggle',async()=>{
 if(!$('inspect').open||inspected)return
 inspected=true
 const status=$('inspectStatus')
 status.textContent='Reading '+baseName+'.ttf…'
 try{
    const bytes=await fontData(),view=new DataView(bytes.buffer)
    const tables=new Map(),decode=data=>new TextDecoder().decode(data)
    for(let i=0;i<view.getUint16(4);i++){
       const at=12+i*16,off=view.getUint32(at+8),length=view.getUint32(at+12)
       const tag=decode(bytes.subarray(at,at+4))
       tables.set(tag,bytes.subarray(off,off+length))
    }
    const read=(tag,i)=>view.getUint16(tables.get(tag).byteOffset+i)
    if(!tables.has('DIFW')||!tables.has('DIFS')){
       status.textContent='This build contains just the runtime font. It has no embedded training checkpoint.'
       return
    }
    const info=JSON.parse(decode(tables.get('DIFS')))
    const checked=window.crypto?.subtle
    if(checked)for(const [key,expected] of [['GSUB',info.samplerSha256],['DIFW',info.weightsSha256]]){
       const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',tables.get(key)))
       if(Array.from(sum,x=>x.toString(16).padStart(2,'0')).join('')!==expected)throw Error('Hash mismatch')
    }
    $('countParameters').textContent=tokenNumber(info.training.params)
    $('countRows').textContent=tokenNumber(info.rows)
    $('countLookups').textContent=tokenNumber(read('GSUB',read('GSUB',8)))
    $('countGlyphs').textContent=tokenNumber(read('maxp',4))
    const paints=['glyf','COLR','CPAL'].reduce((v,k)=>v+tables.get(k).length,0)
    const model=tables.get('DIFW').length,program=tables.get('GSUB').length
    for(const [text,amount,col] of [
       ['GSUB',program,'#fd5021'],['Outlines & color',paints,'#4649bd'],
       ['Weights',model,'#078166'],['Other',bytes.length-model-program-paints,'#ada99c']
    ]){
       const bar=document.createElement('span'),label=document.createElement('span')
       bar.style.width=(100*amount/bytes.length)+'%';bar.style.background=col
       label.textContent=text+' '+size(amount);label.style.setProperty('--key',col)
       $('sizebar').append(bar);$('legend').append(label)
    }
    on('getWeights',()=>binaryFile(tables.get('DIFW'),baseName+'-weights.npz'))
    on('getSpec',()=>binaryFile(JSON.stringify(info,null,2)+'\n',baseName+'-manifest.json'))
    $('content').hidden=false
    status.textContent=baseName+'.ttf contains '+tables.size+' tables in '+size(bytes.length)+'. '+(checked?'The sampler and weight checksums match the embedded manifest.':'')
 }catch{
    status.textContent='Could not verify the font. Download the .ttf to inspect it offline.'
    inspected=false
 }
})
if(location.hash==='#inspect')$('inspect').open=true
