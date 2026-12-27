import fs from 'node:fs'
import {minimal} from './proof.mjs'
import {brand} from './web/brand.mjs'
import {skies} from './vista/light.mjs'
const read=f=>fs.readFileSync('diffusion/web/'+f,'utf8').replace(/^\uFEFF/,'')
const ui=f=>'data:font/woff2;base64,'+fs.readFileSync('diffusion/web/'+f).toString('base64')
const icons={
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 file:'M14 2H5v20h14V7l-5-5Z M14 2v6h5 M9 12h6m-6 4h4',
 pause:'M8 5v14m8-14v14',replay:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 copy:'M8 8h12v13H8ZM4 16V3h12',
 image:'M3 3h18v18H3ZM3 17l6-7 5 5 3-3 4 5M14 7h1v1h-1Z',
 pixel:'M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z',
 dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM8 8h.4M8 16h.4M16 8h.4M16 16h.4M12 12h.4',
 enter:'M20 5v10H4m5 5-5-5 5-5',
 shuffle:'M3 6h2q3 0 6.5 6t6.5 6h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q2-3 4-3h3m-3-3 3 3-3 3'
}
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${id==='pause'?3:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`
const symbol=brand.replace('currentColor','#fc512a').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
const style=read('style.css').replace('GROTESK',ui('grotesk.woff2')).replace('MONOFONT',ui('mono.woff2'))
for(const [name,dir] of [['Dither','diffusion/out/'],['Vista','diffusion/vista/out/']]){
 const land=name==='Vista'
 const {colors,subjects,phrases,steps}=JSON.parse(fs.readFileSync(dir+name+'.json'))
 const config={name,colors:colors.map(c=>c[0]),subjects,phrases,steps,
    opening:land?'aurora over the city 5486':'coral fox 4026',
    swatches:land?skies.map(t=>t.ramp.map(c=>'#'+c)):colors.map(c=>c.slice(1,3)),
    samples:land?['sunset over the mountains 5218','twilight over a castle 6802','moonlight over the islands 8458','eclipse over the dunes 4819']:
     ['mint owl 5218','lilac ghost 7676','blue robot 1480','gold cat 5246']}
 const js='const config='+JSON.stringify(config)+'\n'+minimal.toString()+'\n'+read('controller.mjs')
 const tokens={
   MODEL:name,ROUTE:name.toLowerCase(),STEPS:steps,NFRAMES:steps+1,OPENING:config.opening,
   TAGLINE:land?'Type a landscape into existence.':'Type a tiny pixel character.',
   SUBJECTLABEL:land?'Scene':'Subject',COLORLABEL:land?'Lighting':'Palette',DIMENSIONS:land?'192 × 108':'24 × 24',
   DENOISING:land?'A neural network learned which patches fit together. Eight rounds of font substitutions resample a 16 × 6 grid. Each choice depends on the scene, the position, the step and the previous noisy values.':'Six rounds of substitutions update 288 cells. Each rule uses the subject, position, step and three noisy values to sample the next color label. The cells follow a zigzag through half the image.',
   PAINTING:land?'Each generated index selects one of five small patches learned for that position and scene. The lighting word selects colors and a vector sky. The sixth index represents noise and appears as static while sampling.':'The font mirrors each cell to paint a symmetric 24 × 24 image. The palette changes the colors without changing the sampled shape. Try two different colors with the same subject and seed.',
   LIMITS:land?'Vista understands five scene families and six lighting choices. The compositions are intentionally constrained. Tile edges and mismatched reflections can show.':'Dither understands eight subjects and eight palettes. Its training examples have similar silhouettes, and some seeds change just a few details.',
   GUIDE:(land?'<p>Try <b>a castle at sunset</b> or <b>aurora over the mountains 6721</b>.</p>':'<p>Try <b>a mint owl</b>, <b>lilac ghost 8914</b> or just <b>fox</b>.</p>')+
     '<p><b>'+(land?'Scenes':'Subjects')+'</b> &nbsp; '+subjects.join(' · ')+'</p><p><b>'+(land?'Lighting':'Palettes')+'</b> &nbsp; '+config.colors.join(' · ')+'</p><p>Use one space between words. Four optional digits set the seed. Hyphens also work in apps that split text at spaces.</p>',
   ICONURL:'data:image/svg+xml;base64,'+Buffer.from(symbol).toString('base64'),
   BRAND:symbol,LABCSS:style,LABSCRIPT:js,NOTICES:read('licenses.txt').replaceAll('-->','—>'),
   FONTFILE:'data:font/ttf;base64,'+fs.readFileSync(dir+name+'.ttf').toString('base64')
 }
 const html=read('page.html')
    .replace(/\[([a-z]+)\]/g,(s,key)=>Object.hasOwn(icons,key)?icon(key):s)
    .replace(new RegExp(Object.keys(tokens).join('|'),'g'),key=>tokens[key])
 fs.writeFileSync(dir+name+'.html',html)
}

