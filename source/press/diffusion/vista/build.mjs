// OpenType compiler for a trained, text-conditioned discrete latent
// diffusion model. No complete landscape, training image or prompt result
// is stored. The decoder only has patch-sized symbols.
import fs from 'node:fs'
import {withCheckpoint} from '../checkpoint.mjs'
import {range,invariant} from '../../glyph/binary.mjs'
import {Typeface} from '../../glyph/ttf.mjs'
import {Layout} from '../../glyph/layout.mjs'
import {table,dispatch,lig,axis,permutation,reverse} from '../type.mjs'
import {language} from '../prompt.mjs'
import {tileDecoder,skies} from './light.mjs'
const dir='diffusion/vista/out/'
const spec=JSON.parse(fs.readFileSync(dir+'spec.json'))
const model=fs.readFileSync(dir+'reverse.u8'),patches=fs.readFileSync(dir+'patches.u8')
const n=spec.w*spec.h,S=n*spec.subjects.length,C=spec.symbols,M=C**3
const colors=skies.map(k=>[k.name])
const f=new Typeface('Vista',spec.w*spec.tile[0],spec.h*spec.tile[1]),l=new Layout()
const alloc=k=>range(k).map(()=>f.allocate())
const palette=alloc(colors.length),site=alloc(S),noise=alloc(10000),states=alloc(C)
const phrases=[]
for(const [i,{name}] of skies.entries()){
 for(const [j,place] of spec.subjects.entries()){
    const article=['city','castle'].includes(place)?'a ':'the '
    const alias={moonlight:'moonlit',aurora:'northern lights over',sunset:'sunset',dawn:'sunrise',eclipse:'eclipse',twilight:'twilight'}[name]
    for(const line of [alias+' '+place,'a '+alias+' '+place,name+' over '+article+place,name+' over the '+place,name+' over '+place,
       name+' '+place,place+' at '+name,'the '+place+' at '+name,'a view of '+article+place+' at '+name,article+place+' at '+name]){
        if(!phrases.some(x=>x[0]===line))phrases.push([line,i,j])
    }
 }
}
const noiseCuts=[0]
for(const p of spec.noise)noiseCuts.push(noiseCuts.at(-1)+Math.round(p*10000))
invariant(noiseCuts.at(-1)===10000,'Bad noise partition')
const c={f,l,spec,colors,n,alloc,palette,site,noise,states,phrases,noiseCuts}
const seeds=language(c)
const prefix=l.main.slice(),stages=[]
const work=alloc(S),ctx=alloc(M),del=f.allocate(),blank=f.allocate(),outcome=alloc(C)
const thresholds=[],cdf=new Map(),rows=[]
for(let i=0;i<model.length;i+=C-1){
   let key=0
   for(let j=0;j<C-1;j++)key=key*(spec.bins+1)+model[i+j]
   if(!cdf.has(key)){
      thresholds.push([...model.subarray(i,i+C-1)])
      cdf.set(key,f.allocate())
   }
   rows.push(cdf.get(key))
}
const base=rows[0]
invariant(rows.length===S*M*spec.steps,'Reverse kernel size mismatch')
const expand=l.multiple(new Map([
   ...states.map((g,i)=>[g,[ctx[i],g]]),
   ...site.map((g,i)=>[g,[work[i],g]])
]))
const any=range(f.glyphs.length)
const neighbours=[-4,6].map((delta,k)=>{
   const weight=C**(k+1)
   const before=Array(Math.max(-delta,0)).fill(any)
   const after=Array(Math.max(delta,0)).fill(any)
   const rules=[]
   for(let j=1;j<C;j++){
      if(delta<0)before[0]=states[j]
      else after[delta-1]=states[j]
      rules.push(reverse(l,ctx.slice(0,weight),ctx.slice(j*weight,(j+1)*weight),before,after))
   }
   return l.add(8,rules)
})
const sample=l.add(8,range(spec.bins).map(b=>{
   const start=Math.ceil(b*noise.length/spec.bins),end=Math.ceil((b+1)*noise.length/spec.bins)
   const draw=thresholds.map(cuts=>outcome[cuts.filter(v=>b>=v).length])
   return reverse(l,range(thresholds.length,base),draw,[noise.slice(start,end),ctx,states])
}))
const remove=l.single(new Map([...ctx,...states].map(g=>[g,del])))
const compact=lig(l,outcome.map((g,i)=>[[del,del,g],states[i]]))
for(let t=0;t<spec.steps;t++){
   const random=permutation(noise.length,554231+t*761)
   const roll=table(l,noise[0],random.map(i=>noise[i]))
   const predict=dispatch(l,ctx[0],ctx.map((_,i)=>{
      const off=S*(t*M+i)
      return table(l,work[0],rows.slice(off,off+S))
   }),2)
   const phase=[expand,...(t?neighbours:[]),predict,roll,sample,remove,compact].map(id=>{
      const {type,parts}=l.items[id]
      return l.add(type,parts)
   })
   for(const id of phase)l.run(id)
   stages.push(phase)
}
const start=l.main.length
const shade=alloc(S*C)
const paints=tileDecoder(c,patches)
l.run(table(l,noise[0],noise.map(()=>blank)))
l.run(dispatch(l,states[0],states.map((s,v)=>table(l,site[0],site.map((_,i)=>shade[v*S+i])))))
const colorize=l.add(6,paints.map((ids,i)=>l.rule([[palette[i],...ids],blank,states,shade],[[3,table(l,shade[0],ids)]])))
l.run(l.chain([[...palette,...paints.flat()]],[[0,colorize]]))
const background=c.skies
l.run(table(l,palette[0],background))
const suffix=l.main.slice(start)
const gsub=axis(l,f,prefix,stages,suffix)
console.log('Palette',f.palette.size,'glyphs',f.glyphs.length,'bases',f.images.length,'layers',f.images.reduce((n,[,a])=>n+a.length,0))
const bytes=withCheckpoint(f,f.write(gsub,null),dir)
const meta={...spec,colors,phrases,site:site[0],noiseGlyph:noise[0],work:work[0],palette,states,shade:shade[0],paints,blank,background,seed:seeds,
   stats:{bytes:bytes.length,glyphs:f.glyphs.length,lookups:l.items.length,passes:l.main.length,distributions:thresholds.length,tables:f.sizes}}
fs.writeFileSync(dir+'Vista.ttf',bytes)
fs.writeFileSync(dir+'Vista.json',JSON.stringify(meta))
console.log(meta.stats)

