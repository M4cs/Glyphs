// Expand a sentence into a field of 32 latent patches. Every intermediate
// value, including the random number at each site, is an OpenType glyph.
import fs from 'node:fs'
import {range,invariant} from '../../glyph/binary.mjs'
import {table,dispatch,lig,permutation,reverse} from '../type.mjs'
export function denoise(c){
 const {l,f,g,spec,alloc,dir}=c
 const model=fs.readFileSync(dir+'reverse.u8')
 const {hi,lo,cls,trigger}=g
 const n=spec.w*spec.h,S=n*spec.subjects.length,C=spec.symbols,M=C**3
 const noise=alloc(10000),states=alloc(C),site=alloc(S),raw=alloc(n)
 const [a,b]=alloc(2)
 const row=raw.flatMap((id,i)=>i===n-1?[id]:[id,a,b])
 l.run(l.multiple(new Map([[trigger,row]])))
 // Carry the class along the stream. The first two slots of the next
 // record are the next decimal counter in the deterministic seed stream.
 const all=[...cls,...site]
 const h=dispatch(l,hi[0],hi.map(x=>table(l,a,[x])),3)
 const inc=table(l,hi[0],hi.map((_,i)=>hi[(i+1)%100]))
 const low=dispatch(l,lo[0],lo.map((_,i)=>table(l,b,[lo[(i+1)%100]])),3)
 const carry=l.chain([lo[99],site,hi],[[2,inc]])
 const transfer=l.chain([hi,lo,site,a,b],[[0,h],[1,low],[1,carry]])
 const select=l.add(6,spec.subjects.map((_,i)=>{
    const ids=site.slice(i*n,(i+1)*n)
    return l.rule([[cls[i],...ids],[...hi,a],[...lo,b],raw],[[3,table(l,raw[0],ids)]])
 }))
 l.run(l.chain([all],[[0,select]]))
 l.run(l.chain([hi],[[0,transfer]]))
 const init=permutation(10000,871361)
 l.run(lig(l,noise.map((g,i)=>[[hi[Math.floor(i/100)],lo[i%100]],noise[init[i]]])))
 // With the clock at zero, independent categorical noise is visible.
 const token=f.allocate()
 l.run(l.multiple(new Map(site.map(g=>[g,[token,g]]))))
 const boundaries=[0,625,1250,1875,10000]
 l.run(l.add(6,states.map((g,i)=>l.rule([token],[[0,table(l,token,[g])]],
    [noise.slice(boundaries[i],boundaries[i+1])]))))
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
 return {site,states,noise,prefix,stages,blank,distributions:thresholds.length}
}
export function paintField(c,patches){
 const {l,g,vocab,field,matrix}=c
 const {site,states,noise,blank}=field
 l.run(table(l,noise[0],noise.map(()=>blank)))
 l.run(dispatch(l,states[0],states.map((s,j)=>table(l,site[0],patches[j]))))
}
