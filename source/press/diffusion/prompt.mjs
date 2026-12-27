import {range} from '../glyph/binary.mjs'
import {dispatch,lig,permutation,table} from './type.mjs'

// Grammar: a phrase from the vocabulary, optionally followed by a seed. Hyphens may
// replace spaces on hosts that segment runs at ordinary word spaces.
export function language(c){
 const {f,l,alloc,spec,palette,site,noise,states,colors,n}=c
 const get=s=>{
    const i=s.charCodeAt(0)
    if(!f.chars.has(i))f.chars.set(i,f.allocate())
    return f.chars.get(i)
 }
 for(const x of 'abcdefghijklmnopqrstuvwxyz0123456789 -'){
    f.chars.set(x.toUpperCase().charCodeAt(0),get(x))
 }
 f.chars.set(45,f.space)
 const fromWord=s=>[...s].map(get)
 const cls=alloc(spec.subjects.length)
 const d=fromWord('0123456789')
 const pairs=alloc(100)
 const hi=alloc(100),lo=alloc(100),a=alloc(1)[0],b=alloc(1)[0]
 const raw=alloc(n)
 const trigger=f.allocate()
 const codes=palette.flatMap(p=>cls.map(s=>[f.allocate(),[p,s]]))
 const extra=codes.map(([,g])=>[f.allocate(),[...g,pairs[52],pairs[18]]])
 const grammar=c.phrases.flatMap(([text,i,j])=>[
    [fromWord(text+' '),codes[i*cls.length+j][0]],
    [fromWord(text),extra[i*cls.length+j][0]]
 ])
 l.run(lig(l,[...grammar,...pairs.map((out,i)=>[[d[Math.floor(i/10)],d[i%10]],out])]))
 l.run(l.multiple(new Map([...codes,...extra])))
 const mixHi=permutation(100,310705),mixLo=permutation(100,192708)
 const startHi=table(l,pairs[0],mixHi.map(v=>hi[v]))
 const startLo=table(l,pairs[0],mixLo.map(v=>lo[v]))
 l.run(l.chain([pairs,pairs],[[0,startHi],[1,startLo]]))
 l.run(l.multiple(new Map(lo.map(g=>[g,[g,trigger]]))))
 const row=raw.flatMap((id,i)=>i===n-1?[id,f.end]:[id,a,b])
 l.run(l.multiple(new Map([[trigger,row]])))
 // [palette, subject, H, L, site0, blank, blank, site1, ...].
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
 const boundaries=c.noiseCuts||[0,3334,6667,10000]
 l.run(l.add(6,states.map((g,i)=>l.rule([token],[[0,table(l,token,[g])]],
    [noise.slice(boundaries[i],boundaries[i+1])]))))
 l.run(lig(l,palette.flatMap(p=>cls.map(t=>[[p,t],p]))))
 return {mixHi,mixLo}
}

