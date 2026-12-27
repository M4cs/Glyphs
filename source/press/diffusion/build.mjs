// Compile the denoiser to a standard TrueType/OpenType font. Every
// runtime operation below is a GSUB substitution or a COLR paint layer.
import fs from 'node:fs'
import {withCheckpoint} from './checkpoint.mjs'
import {range,invariant} from '../glyph/binary.mjs'
import {Typeface} from '../glyph/ttf.mjs'
import {Layout} from '../glyph/layout.mjs'
import {table,dispatch,lig,axis,permutation,reverse} from './type.mjs'
import {language} from './prompt.mjs'
const root='diffusion/out/'
const spec=JSON.parse(fs.readFileSync(root+'spec.json'))
const model=fs.readFileSync(root+'reverse.u8')
const w=spec.w,h=spec.h,n=w*h,S=n*spec.subjects.length
const colors=[
 ['mint','#89ffe2','#00b6a3','#f7ffce'],
 ['coral','#ffac63','#f03d42','#ffefb4'],
 ['blue','#8fdbff','#4365ff','#edfaff'],
 ['pink','#ffabde','#f7458c','#fff1e5'],
 ['lilac','#d8bcff','#8757ee','#fbf2ff'],
 ['lime','#eaff8e','#56bc56','#feffd9'],
 ['gold','#ffef99','#ff9022','#fffbe2'],
 ['silver','#f1f7ff','#81a0c8','#ffffff']
]
const f=new Typeface('Dither',w*2+2,h+2),l=new Layout()
const alloc=k=>range(k).map(()=>f.allocate())
const palette=alloc(colors.length),site=alloc(S),noise=alloc(10000),states=alloc(3)
const phrases=[]
const aliases=[['teal','aqua'],['orange','red'],['sky'],['rose'],['purple','violet'],['green'],['yellow','amber'],['gray','grey','white']]
for(const [j,name] of spec.subjects.entries()){
   const normal=[3,1,0,4,7,2,5,6][j]
   const article=name==='owl'?'an ':'a '
   for(const word of [name,article+name])phrases.push([word,normal,j])
   for(const [i,[color]] of colors.entries()){
      for(const label of [color,...aliases[i]]){
          const noun=label+' '+name
          const phrase=(/^[aeiou]/.test(label)?'an ':'a ')+noun
          phrases.push([noun,i,j],[phrase,i,j])
          if(phrase.startsWith('an '))phrases.push(['a '+noun,i,j])
      }
   }
}
const c={f,l,spec,colors,phrases,n,alloc,palette,site,noise,states}
const seeds=language(c)
const prefix=l.main.slice(),steps=[]
const work=alloc(S),ctx=alloc(27),del=f.allocate()
const blank=f.allocate()
const outcome=alloc(3)
const thresholds=[]
const grid=range(spec.bins+1).map(a=>range(spec.bins+1).map(b=>{
 if(b<a)return null
 thresholds.push([a,b])
 return f.allocate()
}))
const base=grid[0][0]
invariant(model.length===S*27*2*spec.steps,'Reverse kernel size mismatch')
// One step. Input is [noise, state, site]. Duplicate the old states
// so all predictions use exactly the same snapshot of the image.
const expand=l.multiple(new Map([
   ...states.map((g,i)=>[g,[ctx[i],g]]),
   ...site.map((g,i)=>[g,[work[i],g]])
]))
// [noise, context, old, prediction, site]. Neighbours contribute base-3
// digits to the context. Entries outside the denoising field are zero.
const any=range(f.glyphs.length)
const neighbours=[]
for(const [pos,delta] of [-4,6].entries()){
   const weight=3**(pos+1)
   const limit=weight
   const before=Array(Math.max(-delta,0)).fill(any)
   const after=Array(Math.max(delta,0)).fill(any)
   const rules=[]
   for(let j=1;j<=2;j++){
      if(delta<0)before[0]=states[j]
      else after[delta-1]=states[j]
      rules.push(reverse(l,ctx.slice(0,limit),ctx.slice(j*weight,j*weight+limit),before,after))
   }
   neighbours.push(l.add(8,rules))
}
// Sample the resulting 3-way CDF using 64 equal-width quantiles.
const sample=l.add(8,range(spec.bins).map(b=>{
   const start=Math.ceil(b*noise.length/spec.bins),end=Math.ceil((b+1)*noise.length/spec.bins)
   const draw=thresholds.map(([x,y])=>outcome[b<x?0:b<y?1:2])
   return reverse(l,range(thresholds.length,base),draw,[noise.slice(start,end),ctx,states])
}))
const remove=l.single(new Map([...ctx,...states].map(g=>[g,del])))
const compact=lig(l,outcome.map((g,i)=>[[del,del,g],states[i]]))
for(let t=0;t<spec.steps;t++){
   const random=permutation(noise.length,554231+t*761)
   const roll=table(l,noise[0],random.map(i=>noise[i]))
   const predict=dispatch(l,ctx[0],ctx.map((_,i)=>{
      const offset=2*S*(t*27+i)
      const ids=site.map((_,j)=>grid[model[offset+2*j]][model[offset+2*j+1]])
      return table(l,work[0],ids)
   }),2)
   // Layout engines execute the union of selected feature indices in
   // lookup-list order. Give every pass its own increasing index.
   const phase=[expand,...(t?neighbours:[]),predict,roll,sample,remove,compact].map(id=>{
      const {type,parts}=l.items[id]
      return l.add(type,parts)
   })
   for(const id of phase)l.run(id)
   steps.push(phase)
}
const start=l.main.length
// Rendering is a separate lossless decoder of individual categorical
// sites. Each colored glyph covers at most two mirrored square pixels.
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>{
   const channel=s=>parseInt(s.slice(i,i+2),16)
   return Math.round(channel(a)*(1-t)+channel(b)*t).toString(16).padStart(2,'0')
}).join('')
const shade=alloc(3*n)
const paints=colors.map(([name,top,low,light])=>shade.map((_,j)=>{
   const state=Math.floor(j/n),at=spec.path[j%n],x=at%w,y=Math.floor(at/w)
   if(!state)return f.allocate()
   const color=state===2?light:mix(top,low,y/(h-1))
   return f.picture([[w-x,y+1,1,1,color],[w+1+x,y+1,1,1,color]])
}))
l.run(table(l,noise[0],noise.map(()=>blank)))
l.run(dispatch(l,states[0],states.map((s,v)=>table(l,site[0],site.map((g,i)=>shade[v*n+(i%n)])))))
const colorize=l.add(6,paints.map((ids,i)=>l.rule([[palette[i],...ids],blank,states,shade],[[3,table(l,shade[0],ids)]])))
l.run(l.chain([[...palette,...paints.flat()]],[[0,colorize]]))
const background=f.picture([[0,0,f.w,f.h,'#11162c']])
l.run(table(l,palette[0],palette.map(()=>background)))
const suffix=l.main.slice(start)
const gsub=axis(l,f,prefix,steps,suffix)
const bytes=withCheckpoint(f,f.write(gsub,null),root)
const meta={...spec,colors,phrases,site:site[0],context:ctx[0],noise:noise[0],work:work[0],palette,states,shade:shade[0],paints,blank,background,seed:seeds,
   stats:{bytes:bytes.length,glyphs:f.glyphs.length,lookups:l.items.length,passes:l.main.length,stage:steps[0].length,tables:f.sizes}}
fs.writeFileSync(root+'Dither.ttf',bytes)
fs.writeFileSync(root+'Dither.json',JSON.stringify(meta))
console.log(meta.stats)

