// The decoder gives each semantic label a color. Sky gradients, distant
// stars and a light source are analytic palette effects. The image layout
// is sampled from the learned semantic patch codebooks.
export const skies=[
 ['sunset','34235f a84070 f6846b ffcd7a','ffb268 f77562 ffd792 c6556d 863d68 ffe5ac 512d57 321d46 17152c ffd978 de5a62 a13e64 ffe396 ff8862','fff5bb ffbe66 ff9366'],
 ['moonlight','08102b 14345e 32537e 67a8b4','273e74 3b6292 6287ae 335b83 23395c a2e8ef 192541 131b37 080f20 ffda9b 244668 192e4e 97e4db 42739d','edffe9 8dd5df 436fa0'],
 ['dawn','5954a5 cd7fab ffbe9b ffe5ae','ffbbad ed95a7 ffe4bb bc83a8 8f659c fff6df 5f5186 3d3664 242041 ffe6a2 eaaeaa b37ba5 fff4b8 ffcfbb','fffbdb fff0b5 ffd79f'],
 ['aurora','111838 302c76 3964a3 4bd0bb','3656a7 2f4f8f 569fc0 405a98 284081 8cead7 1b2c61 101943 090d26 caffc2 286099 1e3d70 8ff5cd 4b89be','adffea 68e6c6 54bebc'],
 ['eclipse','190f2b 4d213d a13242 ff7746','b64046 792643 e65a44 7e213f 571d3a ff8860 33162f 211127 110e20 ff9a5d 8e2841 571737 ffcc79 d03c3b','fff2ac ffaf4c f96039'],
 ['twilight','2d185e 792788 e15093 ff9469','ef7098 bf4794 ff9b9f a84688 6c398b ffbec6 432366 2a1c52 161433 fbd170 8646a3 572882 ffa6c4 b852a3','ffe9c9 ff88b0 ff629b']
].map(([name,ramp,ink,disc])=>({name,ramp:ramp.split(' '),ink:ink.split(' '),disc:disc.split(' ')}))
const mix=(a,b,t)=>[0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
const hash=(x,y)=>{
 let v=(Math.imul(x,34514591)+Math.imul(y,5838701))>>>0
 v=Math.imul(v^(v>>>16),0x7feb352d)
 return (v^(v>>>15))>>>0
}
function shade(light,x,y,t){
 const {name,ramp,ink,disc}=light
 const dark=name==='moonlight'||name==='twilight'||name==='aurora'
 const noon=name==='sunset'||name==='dawn'
 const v=Math.min(2.999,Math.floor(y/3)*.149)
 const cy=name==='moonlight'?22:name==='eclipse'?29:32
 const r=name==='moonlight'?11:name==='twilight'?16:name==='aurora'?9:18
 const dx=x-106,dy=y-cy
 const d=dx**2+dy**2
 if(t===0){
    if(d<=r*r){
       if(name==='eclipse'&&(dx+1)**2+(dy+1)**2<=(r-2)**2)return '26152a'
       if(name==='moonlight'&&(dx-4)**2+(dy+3)**2<=(r-1)**2)return '294f78'
       if(name==='sunset'&&dy>6&&dy%4===0)return disc[1]
       return disc[0]
    }
    if(dark&&y<43&&d>(r+3)**2&&hash(x,y)%76===0)return hash(x,y)%3?'dadced':disc[0]
    if(d<=(r+2)**2)return disc[1]
    let c=mix(ramp[Math.floor(v)],ramp[1+Math.floor(v)],v%1)
    if(d<=(r+6)**2)c=mix(c,disc[2],.54)
    else if(d<=(r+13)**2)c=mix(c,disc[2],.22)
    if(name==='aurora'){
       const wave=Math.sin(x/18)*8+Math.sin(x/11)*6+Math.sin(x/50)*9
       const band=Math.floor((y+wave+(x%12<5?2:0))/4)
       if(band>=0&&band<11)c=mix(c,'57ffc6',[.04,.10,.16,.27,.37,.52,.7,.84,.48,.2,.08][band])
    }
    return c
 }
 if(t===1&&noon&&y>28)return ink[2]
 return ink[t-1]
}
export function tileDecoder(c,data){
 const {f,spec,n,l}=c,[tw,th]=spec.tile
 const {symbols,subjects,w,h,path}=spec
 const width=w*tw,height=h*th
 const caches=skies.map(()=>new Map())
 const ids=[]
 c.skies=[]
 for(let p=0;p<skies.length;p++){
    const light=skies[p]
    const sky=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>'#'+shade(light,x,y,0)))
    // One reusable sky per light. A learned tile exposes sky by
    // predicting the transparent sky label, the other 14 labels cover it.
    const band=[]
    for(let y=0;y<height;y++){
       let prev
       for(let x=0;x<width;x++){
          const col=sky[y][x]
          if(prev&&prev[4]===col)prev[2]++
          else{prev=[x,y,1,1,col];band.push(prev)}
       }
    }
    c.skies.push(f.picture(band))
    const sets=[]
    for(let token=0;token<symbols;token++){
      const byPosition=[]
      for(let k=0;k<subjects.length;k++)for(let step=0;step<n;step++){
         const i=path[step],left=(i%w)*tw,top=Math.floor(i/w)*th
         const offset=((k*n+i)*(symbols-1)+token)*tw*th
         const noise=token===symbols-1
         const key=noise?'noise'+i:i+' '+data.toString('base64',offset,offset+tw*th)
         if(!caches[p].has(key)){
            const rects=[]
            for(let y=0;y<th;y++){
               let prev=null
               for(let x=0;x<tw;x++){
                  const code=noise?[7,8,1,3,4,9][hash(x+left,y+top)%6]:data[offset+x+y*tw]
                  if(!code){prev=null;continue}
                  const col='#'+shade(light,left+x,y+top,code)
                  if(prev&&col===prev[4])prev[2]++
                  else{prev=[left+x,top+y,1,1,col];rects.push(prev)}
               }
            }
            caches[p].set(key,rects.length?f.picture(rects):f.allocate())
         }
         byPosition.push(caches[p].get(key))
      }
      sets.push(...byPosition)
    }
    ids.push(sets)
 }
 return ids
}

