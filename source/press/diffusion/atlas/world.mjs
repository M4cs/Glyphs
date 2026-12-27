// Semantic codebook decoder. A patch never exceeds 24 x 27 logical pixels.
// The sky is selected independently, before the learned layers are painted.
import fs from 'node:fs'
import {range,invariant} from '../../glyph/binary.mjs'
import {table} from '../type.mjs'
import {raster} from './paint.mjs'
export const atmosphere={
 sunset:'272056 a53568 ff7463 ffbe70 fff1a7 ff8877',
 night:'080f2e 11254c 1c4771 4795ac dfffe9 71dfe6',
 sunrise:'41458e df83a2 ffc497 ffe7af fffcea ffb682',
 aurora:'0c1233 232367 275fa1 42bfbe 95fff0 35f7ad',
 eclipse:'180e24 57203b b23443 ff834d ffdb9b fe664a',
 twilight:'26164c 692d86 de579e ff9b84 ffe79b ff6690',
 day:'246bc3 3a9bd5 74d4e8 f3ecd0 fffbd7 fbe19a',
 neon:'120d3a 421079 bd209c 19ecff ffd198 ff4fbd',
 cosmic:'070b25 201849 513372 864486 9ad4ff db85ff',
 underwater:'2fc6c6 157d9a 144e73 0b2d5c 90f9dd 26ddf1',
 fire:'320e34 962135 e14434 ffa135 ffed88 ff3e14',
 winter:'415897 82accb bed9e8 faeeef ffedd1 9befff',
 violet:'361558 703683 dc61be f6aaa9 ffd5c0 f088da',
 overcast:'233252 4b6380 8496a4 c8b8a0 fff1d4 8599c0'
}
export const rand=(x,y)=>{
 let a=(Math.imul(x+512,0x2f71de57)^Math.imul(y+881,0x6db92bd3))>>>0
 a=Math.imul(a^(a>>>16),0x7feb352d)
 return ((a^(a>>>17))>>>0)/4294967296
}
const rgb=v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16))
const hex=v=>v.map(c=>Math.max(0,Math.min(255,Math.round(c))).toString(16).padStart(2,'0')).join('')
export const mix=(a,b,v)=>hex(rgb(a).map((c,i)=>c*(1-v)+rgb(b)[i]*v))
const inks={
 pine:'9ccdd5 57959f 32786f 1d4751 10243c ffeca8 8bcc74 fffbb8',
 pink:'efa8a8 b66f94 7b4f83 432958 201833 ffd7bd e1618c ffeb93',
 royal:'a595cf 7367a4 49447d 282356 161332 ffbebd f77394 ffe896',
 gold:'ffc580 f48351 b74c44 672b44 261739 ffe4a2 ff9b4e fff291',
 ghost:'857fb2 58588b 353661 1e1e41 0c102a a6def3 8361cc 83ffef',
 blue:'8cc2e3 4287c2 3458a1 242d67 120f3d f4f0dc 53c7e5 ffe997',
 lagoon:'5adcd3 3295a9 1f5f83 213762 151742 bcfbe2 f67c80 fce998',
 jade:'6fc7b9 419693 17636b 173c55 111d39 a6ffe5 538a70 e5f99a',
 meadow:'afcfab 7db58c 5a9862 28585c 16334b fff6bf f8ab50 ffee87',
 snow:'9dc4e1 6996c4 4971a9 34457c 201e4c e5f4ff fac6aa fffafa',
 sand:'ffd492 fba75d ba6249 773647 351b34 ffe1a1 feae49 fffab8',
 coral:'78caee 2faaba 408aa6 285281 142450 fffcca ffbc77 fffdbe',
 neon:'6682d5 5256ac 273473 171e47 0e102a 6ff2ff ff5baa fffa9d',
 red:'d46068 b43850 752342 431c38 1e132a ffcb77 ff552c fff3a1',
 amber:'f9cc93 c18960 a05b42 66354b 351e40 ffe6c2 f96b45 fff59a',
 green:'a5dbc6 599eae 286274 1f4659 11273a ffefb1 6acd87 fff293',
 brown:'fcbe86 bd795f 905158 543357 2c2041 ffe0a5 ef6243 ffe690'
}
const themes={
 blue:'mountains bridge sky airport station road',
 neon:'city street lab',
 royal:'castle temple ruins',
 jade:'islands jungle swamp',
 pine:'forest cabin lake camp',
 sand:'desert pyramids canyon',
 coral:'beach ocean harbor',
 meadow:'meadow farm park savanna stadium',
 snow:'snow moon',
 ghost:'graveyard space cave',
 red:'volcano mars',
 lagoon:'underwater waterfall',
 pink:'garden stage',
 brown:'village kitchen room school factory',
 amber:'library cafe'
}
const inkName=Object.fromEntries(Object.entries(themes).flatMap(([k,s])=>s.split(' ').map(v=>[v,k])))
function sky(f,name){
 const colors=atmosphere[name].split(' ')
 const stars=['aurora','night','neon','cosmic','twilight','violet','eclipse'].includes(name)
 const pixels=range(108).map(y=>{
    const r=Math.min(2.999,3*y/74),i=Math.floor(r)
    const band=mix(colors[i],colors[i+1],r-i)
    return range(192).map(x=>{
       const n=rand(x,y),cx=['night','aurora','cosmic','violet'].includes(name)?125:112
       const r=Math.hypot(x-cx,y-32)
       if(name==='underwater'){
          if((x+y*.52)%29<3&&y<55)return colors[4]+'3a'
          return band
       }
       if(stars&&n>.986)return n>.996?colors[4]:'b1d2f8'
       if(name==='aurora'&&y<50){
          const lift=y-10-7*Math.sin(x*.088)-7*Math.sin(x*.031)
          if(lift>0&&lift<26){
             const v=lift+4*rand(x,3)
             if(v>20&&v<22)return '87f7d6'
             if(v<22&&v>4)return ['264485','256291','319799','36c998'][Math.min(3,v>>2)-1]||'215282'
          }
       }
       if(name==='cosmic'){
          const z=y-61+x*.33
          if(Math.abs(z)+n*15<18)return ['532d8b','6d40a2','9e50bb','af63b6'][Math.floor(rand(y,x)*4)]
          return band
       }
       if(name==='neon'&&y>50&&((x-y*2)%29===0||(x+y*2)%29===0))return 'ec5fd7'
       const radius=({neon:20,eclipse:15,night:11,sunset:15,day:10})[name]||12.5
       if(name!=='overcast'&&r<radius+6){
          if(name==='eclipse'&&r<radius-1)return '240e28'
          if(name==='neon'&&y>30&&y%4===0)return band
          if(name==='night'&&Math.hypot(x-cx+4,y-29)<10&&r<radius)return '233c60'
          if(r<radius)return name==='neon'&&y>31?'ff7594':colors[4]
          if(r<radius+2)return colors[5]
          if(r<radius+4&&n>.38)return mix(colors[5],colors[2],.52)
       }
       return band
    })
 })
 const base=[[0,0,192,108,'#'+colors[1]]]
 return f.picture([...base,...raster(192,108,(x,y)=>'#'+pixels[y][x])])
}
function overlay(f,id){
 const r=[],add=(x,y,w,h,col)=>{if(x<192&&y<108&&x+w>0&&y+h>0)r.push([Math.max(0,x),Math.max(0,y),Math.min(x+w,192)-Math.max(0,x),Math.min(y+h,108)-Math.max(0,y),col])}
 const line=(x,y,x2,y2,col)=>{
    const n=Math.max(1,Math.abs(x-x2),Math.abs(y-y2))
    for(let i=0;i<=n;i++)add(Math.round(x+(x2-x)*i/n),Math.round(y+(y2-y)*i/n),1,1,col)
 }
 if(id==='rain'||id==='storm'){
    for(const k of range(id==='rain'?120:175)){
       const x=Math.floor(rand(k,1)*192),y=Math.floor(rand(k,3)*108)
       const h=1+Math.floor(rand(k,5)*6)
       line(x,y,x-Math.round(h*.44),y+h,k%3?'#c2dffe88':'#90b1ec66')
    }
    if(id==='storm'){
       for(const [x,y,u,v] of [[132,-1,142,10],[142,10,134,15],[134,15,148,20],[148,20,138,36],[138,36,143,39],[143,39,135,51],[136,15,122,19],[122,19,117,26],[140,34,161,40]]){
          line(x-1,y,u-1,v,'#79b1ffcc');line(x,y,u,v,'#f0ffff');line(x+1,y,u+1,v,'#a496ffcc')
       }
    }
 }else if(id==='fog'){
    for(const k of range(128)){
       const y=Math.floor(41+rand(k,41)*65)
       add(Math.floor(rand(k,11)*232)-40,y,12+Math.floor(rand(k,32)*86),1+Math.floor(rand(k,65)*6),'#dbd9f820')
    }
 }else if(id==='rainbow'){
    const bands=['#fc5355dc','#ff8945dc','#ffff6adc','#52e69bdc','#52b3ecdc','#7657dadc','#d835b4dc']
    for(let x=0;x<192;x++){
       const d=x-88
       for(let j=0;j<7;j++)if(Math.abs(d)<84-j*2){
          const y=94-Math.round(Math.sqrt((84-j*2)**2-d*d))
          if(y<62)add(x,y,1,3,bands[j])
       }
    }
 }else if(id==='fireworks'){
    for(const [x,y,d,col] of [[24,28,19,'#ffe986'],[147,24,25,'#ff7996'],[81,23,13,'#93ffe7']]){
       for(let k=0;k<32;k++){
          const a=k*.196,rad=d*(.63+rand(x,k)*.46)
          line(Math.round(x+Math.cos(a)*rad*.63),Math.round(y+Math.sin(a)*rad*.63),Math.round(x+Math.cos(a)*rad),Math.round(y+Math.sin(a)*rad),k%4?col:'#ffffc3')
       }
    }
 }else{
    const n=({snow:164,stars:110,bubbles:31,hearts:22,leaves:60,petals:84,sparks:87})[id]
    for(let i=0;i<n;i++){
       const x=Math.floor(rand(i,343)*192),y=Math.floor(rand(i,415)*(id==='stars'?56:108))
       const col=({snow:'#f4faffed',stars:'#fffed4',bubbles:'#bdfafeaa',hearts:i%2?'#ff74a5':'#ff4756',leaves:i%2?'#ffbf46':'#ff7336',petals:i%2?'#ffc0e6':'#ff6396',sparks:i%2?'#ffee58':'#ff9871'})[id]
       if(id==='hearts'){add(x,y,2,1,col);add(x+3,y,2,1,col);add(x,y+1,5,1,col);add(x+1,y+2,3,1,col);add(x+2,y+3,1,1,col)}
       else if(id==='bubbles'){
          const a=i%3+1
          for(const d of [-1,1]){add(x+d*a,y-a+1,1,2*a-1,col);add(x-a+1,y+d*a,2*a-1,1,col)}
       }else{
          add(x,y,i%6||id==='stars'?1:2,1,col)
          if(id==='leaves'||id==='petals')add(x-1,y+1,2,1,col)
          if(i%13===0&&(id==='stars'||id==='snow')){add(x-1,y,3,1,col);add(x,y-1,1,3,col)}
       }
    }
 }
 return f.picture(r)
}
export function landscapes(c){
 const {f,vocab:v,spec,l,g,dir}=c
 const data=fs.readFileSync(dir+'patches.u8'),[w,h]=spec.tile
 const cache=new Map(),n=spec.path.length
 invariant(data.length===w*h*n*v.scenes.length*3,'Wrong patch book')
 const patches=range(4).map((code)=>v.scenes.flatMap((scene,j)=>{
    const theme=inkName[scene]
    invariant(theme,'Missing scene palette '+scene)
    const colors=inks[theme].split(' ').map(v=>'#'+v)
    return spec.path.map(pos=>{
       const offset=((j*n+pos)*3+code)*w*h
       const key=code===3?'noise '+pos:theme+' '+pos+' '+data.toString('base64',offset,offset+w*h)
       if(!cache.has(key)){
          const left=(pos%spec.w)*w,top=Math.floor(pos/spec.w)*h
          const cell=code===3?(x,y)=>['#171a43','#402956','#1c507d','#b866a3','#92d1ef','#222456'][Math.floor(rand(x+left,y+top)*6)]:
             (x,y)=>colors[data[offset+y*w+x]-1]
          const rects=raster(w,h,cell,left,top)
          cache.set(key,rects.length?f.picture(rects):f.allocate())
       }
       return cache.get(key)
    })
 }))
 const skies=v.lights.map(key=>sky(f,key))
 const fronts=v.weathers.map(id=>overlay(f,id))
 const tints=['#f0353416','#000a4376','#ffab7726','#0c217345','#550a194a','#52206638','#fff8d400','#3d086739','#0c005c33','#046c9536','#ff230626','#a8cfff28','#9b41ee25','#26345058']
 const grades=v.lights.map((id,j)=>f.picture([[0,0,192,108,tints[j]],[0,95,192,13,'#1b163117'],[0,103,192,5,'#141a3115']]))
 l.run(table(l,g.sky[0],skies));l.run(table(l,g.grade[0],grades));l.run(table(l,g.front[0],fronts))
 return {patches,skies,fronts,grades}
}
