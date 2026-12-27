import {range,invariant} from '../../glyph/binary.mjs'
import {table,lig,reverse,permutation} from '../type.mjs'

export function readWords(c){
 const {l,f,vocab:v,alloc}=c
 const punctuation=f.space
 const ab='abcdefghijklmnopqrstuvwxyz0123456789'
 const chars=alloc(ab.length),middle=alloc(ab.length),first=alloc(ab.length),inner=alloc(ab.length)
 const alphabet=[...chars,...middle,...first,...inner]
 const glyph=x=>chars[ab.indexOf(x)]??punctuation
 const normalized=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 for(const [a,b] of [[32,126],[160,255],[0x2010,0x2027]])for(let j=a;j<=b;j++)f.chars.set(j,glyph(normalized(String.fromCharCode(j))))
 const groups={o:alloc(v.objects.length),l:alloc(v.lights.length),w:alloc(v.weathers.length),
    s:alloc(v.scenes.length),c:alloc(v.colors.length),q:alloc(2),p:alloc(5),z:alloc(2),h:alloc(100),u:alloc(100)}
 const extras=Object.values(groups).flat()
 const token=key=>groups[key[0]][Number(key.slice(1))]
 const duplicate=id=>{const {type,parts}=l.items[id];return l.add(type,parts)}
 const collapse=lig(l,[[[punctuation,punctuation],punctuation]])
 l.run(collapse)
 for(let i=1;i<6;i++)l.run(duplicate(collapse))
 // Mark the left and right boundaries before consulting any word entries.
 // The previous letter can't have changed yet in the first (reverse) pass.
 l.run(l.add(8,[reverse(l,chars,middle,[chars])]))
 l.run(l.add(8,[reverse(l,[...chars,...middle],[...first,...inner],[],[alphabet])]))
 // Split the initial match by the first two letters so every group
 // remains addressable with a 16-bit LigatureSet offset.
 const prefixes=new Map(),pairs=[]
 const prefix=(a,b)=>{
    const k=a*65536+b
    if(!prefixes.has(k)){
       const id=f.allocate()
       prefixes.set(k,id);pairs.push([[a,b],id])
    }
    return prefixes.get(k)
 }
 const encodeWord=w=>{
    const plain=[...w].map(x=>ab.indexOf(x))
    if(plain.length===1)return [chars[plain[0]]]
    const end=middle[plain.at(-1)],start=first[plain[0]]
    if(plain.length===2)return [start,end]
    return [prefix(start,inner[plain[1]]),...plain.slice(2,-1).map(i=>inner[i]),end]
 }
 const encode=s=>s.split(' ').flatMap((word,i)=>i?[punctuation,...encodeWord(word)]:encodeWord(word))
 const rules=[],single=new Map()
 for(const [s,[key]] of Object.entries(v.words)){
    const g=encode(s),out=token(key)
    invariant(out!=null&&g.every(x=>x!=null),'Unknown term '+s)
    if(g.length===1)single.set(g[0],out)
    else rules.push([g,out])
 }
 for(let i=0;i<100;i++){
    const a=26+Math.floor(i/10),b=26+i%10
    pairs.push([[first[a],inner[b]],groups.h[i]],[[inner[a],middle[b]],groups.u[i]])
 }
 // The dictionary contains no three-digit words with a digit prefix.
 l.run(lig(l,pairs))
 l.run(lig(l,rules))
 if(single.size)l.run(l.single(single))
 // Reduce filler to a single empty marker, then absorb it with a neighbour.
 // A word can never match just the first or last part of an unknown word.
 const filler=[...alphabet,...prefixes.values()]
 l.run(l.single(new Map(filler.map(k=>[k,punctuation]))))
 for(let i=0;i<7;i++)l.run(duplicate(collapse))
 const absorb=lig(l,extras.flatMap(t=>[[[t,punctuation],t],[[punctuation,t],t]]))
 l.run(absorb);l.run(duplicate(absorb))
 // Quantity modifiers bind to one noun, including a color or size in between.
 const paint=[...groups.c,...groups.z]
 const copy=alloc(3)
 for(const [j,q] of groups.q.entries()){
    const many=mark=>l.multiple(new Map(groups.o.map(k=>[k,[k,...Array(j+1).fill([...mark,k]).flat()]])))
    const repeat=[many([]),many([copy[0]]),many(copy.slice(1))]
    l.run(l.add(6,[l.rule([q,groups.o],[[1,repeat[0]]]),l.rule([q,paint,groups.o],[[2,repeat[1]]]),
                   l.rule([q,paint,paint,groups.o],[[3,repeat[2]]])]))
 }
 l.run(l.add(6,paint.flatMap(g=>copy.map((id,i)=>l.rule([id],[[0,table(l,id,[g])]],
      i===0?[g,groups.o]:i===1?[g,paint,groups.o]:[g,groups.o,paint])))))
 return groups
}

const defaults={
 mountains:'sunset',city:'neon',castle:'twilight',islands:'sunrise',desert:'sunset',forest:'day',
 beach:'day',ocean:'sunset',meadow:'day',snow:'winter',space:'cosmic',moon:'cosmic',
 mars:'fire',underwater:'underwater',jungle:'day',volcano:'fire',canyon:'sunset',cave:'violet',
 lake:'sunrise',swamp:'aurora',park:'day',garden:'sunrise',village:'day',farm:'sunset',
 road:'sunset',temple:'sunset',ruins:'sunrise',pyramids:'sunset',bridge:'sunset',harbor:'twilight',
 cabin:'sunset',camp:'night',waterfall:'day',savanna:'sunset',graveyard:'night',room:'day',
 kitchen:'day',library:'sunset',lab:'neon',stage:'twilight',street:'neon',cafe:'sunrise',
 school:'day',factory:'fire',airport:'day',station:'sunset',stadium:'day',sky:'day'
}
export function interpret(c,t){
 const {l,f,alloc,vocab:v}=c
 const [start,join,empty,noObject,trigger,bad]=alloc(6)
 const [blankL,blankW,blankS,blankH,blankU,blankA,blankX,blankY,blankC,blankZ]=alloc(10)
 const fallbackScene=alloc(t.s.length)
 const plane=alloc(3),leftCount=alloc(4),rightCount=alloc(4)
 const x=alloc(8),y=alloc(3)
 const cls=alloc(t.s.length),hi=alloc(100),lo=alloc(100)
 const sky=alloc(t.l.length),grade=alloc(t.l.length),front=alloc(t.w.length)
 const meta={start,join,empty,noObject,trigger,bad,fallbackScene,plane,leftCount,rightCount,x,y,cls,hi,lo,sky,grade,front}
 const priority=[blankX,blankY,blankZ,blankC]
 const [L,W,S,H,U,A,PX,PY,Z,C,R,B,YD,MX,O,MY,T,E]=range(18)
 const gap=19
 const records=new Map()
 for(const [type,group] of Object.entries(t))for(const [k,g] of group.entries()){
    const a=[blankL,blankW,blankS,blankH,blankU,blankA,...priority,rightCount[0],leftCount[0],plane[0],empty,noObject,empty,empty,empty]
    const reg={l:L,w:W,s:S,h:H,u:U,z:Z,c:C,p:k<3?PX:PY}[type]
    if(reg!=null)a[reg]=g
    if(type==='o'){
       const [,category,scene,altitude]=v.objects[k]
       a[A]=fallbackScene[v.scenes.indexOf(scene)]
       a[O]=g;a[YD]=plane[altitude];a[R]=rightCount[1]
    }
    records.set(g,[start,...a,f.end])
 }
 const recordRows=[...records]
 for(let i=0;i<recordRows.length;i+=1100)l.run(l.multiple(new Map(recordRows.slice(i,i+1100))))
 l.run(lig(l,[[[f.end,start],join]]))
 const all=range(f.glyphs.length)
 const wild=k=>Array(k).fill(all)
 const set=(from,to)=>l.single(new Map((Array.isArray(from)?from:[from]).map(k=>[k,to])))
 const convert=(from,to)=>l.single(new Map(from.map((g,i)=>[g,to[i]])))
 // Read the first recognized global meaning in any position. Reverse
 // chains copy one register at a time from the following word record.
 for(const [slot,values] of [[blankL,t.l],[blankW,t.w],[blankS,t.s],[blankH,t.h],[blankU,t.u],[blankA,fallbackScene]]){
    l.run(l.add(8,values.map(v=>reverse(l,[slot],[v],[],[...wild(gap-1),v]))))
 }
 l.run(l.add(8,rightCount.slice(1).map((g,i)=>reverse(l,rightCount.slice(0,2),[g,rightCount[Math.min(i+2,3)]],[],[...wild(gap-1),g]))))
 // Carry modifiers only until a noun consumes them. Count prior objects
 // independently, so all objects can choose positions with the full context.
 const behind=(i,prev,allow)=>{
    const context=[prev,...wild(gap-1)]
    context[O-i]=allow
    return context
 }
 const mods=[[PX,t.p.slice(0,3),blankX],[PY,t.p.slice(3),blankY],[Z,t.z,blankZ],[C,t.c,blankC]]
 for(const [slot,ids,blank] of mods)l.run(l.add(6,ids.map(g=>l.rule([blank],[[0,set(blank,g)]],behind(slot,g,noObject)))))
 l.run(l.add(6,leftCount.flatMap((g,i)=>[noObject,t.o].map((enabled,incr)=>
     l.rule([leftCount[0]],[[0,set(leftCount[0],leftCount[Math.min(i+incr,3)])]],behind(B,g,enabled))))))
 // If the sentence doesn't specify a scene, use the subject's habitat.
 const relatedScene=fallbackScene.map((g,i)=>l.rule([blankS],[[0,set(blankS,t.s[i])]],[],[...wild(A-S-1),g]))
 l.run(l.add(6,relatedScene))
 const weatherDefaults={snow:'snow',rain:'street',storm:'ocean',fog:'forest',stars:'mountains',hearts:'garden',rainbow:'meadow',leaves:'forest',bubbles:'underwater',sparks:'camp',petals:'garden',fireworks:'city'}
 l.run(l.add(6,t.w.map((g,i)=>l.rule([blankS],[[0,set(blankS,t.s[v.scenes.indexOf(weatherDefaults[v.weathers[i]])])]], [g]))))
 l.run(table(l,blankS,[t.s[v.scenes.indexOf('mountains')]]))
 const defaultLights=v.scenes.map(s=>v.lights.indexOf(defaults[s]))
 invariant(defaultLights.every(k=>k>=0),'Missing lighting default')
 const weatherLights={rain:'overcast',storm:'night',stars:'night',fireworks:'night',snow:'winter'}
 l.run(l.add(6,Object.entries(weatherLights).map(([fx,color])=>l.rule([blankL],[[0,set(blankL,t.l[v.lights.indexOf(color)])]],[],[t.w[v.weathers.indexOf(fx)]]))))
 l.run(l.add(6,t.s.map((g,i)=>l.rule([blankL],[[0,set(blankL,t.l[defaultLights[i]])]],[],[all,g]))))
 l.run(l.single(new Map([[blankH,t.h[52]],[blankU,t.u[18]]])))
 // Forward the chosen sky and weather to two overlay slots at the end.
 for(const group of [t.l,[...t.w,blankW]]){
    l.run(l.add(6,group.map(k=>l.rule([group],[[0,set(group,k)]],[k,...wild(gap-1)]))))
 }
 const atEnd=(slot,source,values,results)=>l.run(l.add(6,values.map((g,j)=>
     l.rule([empty],[[0,set(empty,results[j])]], [g,...wild(slot-source-1)],[...wild(E-slot),f.end]))))
 atEnd(T,L,t.l,grade)
 atEnd(E,W,t.w,front)
 const first=[start,t.l,[blankW,...t.w],t.s,t.h,t.u,[blankA,...fallbackScene]]
 const mixHi=permutation(100,310705),mixLo=permutation(100,192708)
 l.run(l.chain(first,[[1,convert(t.l,sky)],[3,convert(t.s,cls)],
     [4,convert(t.h,mixHi.map(i=>hi[i]))],[5,convert(t.u,mixLo.map(i=>lo[i]))],
     [6,set(first[6],trigger)]]))
 // Only the first three foreground subjects are visible.
 l.run(l.chain([leftCount[3],all,all,t.o],[[3,set(t.o,noObject)]]))
 const xOffsets=[0,-33,33,-58,58,-51,51,0],yOffsets=[0,-26,-11]
 const placement=[]
 for(let i=0;i<3;i++)for(let j=1;j<4;j++){
    const p=i===0?(j===1?0:j===2?1:3):i===1?(j===1?2:0):4
    placement.push(l.rule([empty],[[0,set(empty,x[p])]],[rightCount[j],leftCount[i],plane],[t.o]))
 }
 for(let i=0;i<3;i++)placement.unshift(l.rule([empty],[[0,set(empty,x[5+i])]], [t.p[i],...wild(MX-PX-1)],[t.o]))
 l.run(l.add(6,placement))
 const altitude=[]
 for(let i=0;i<2;i++)altitude.push(l.rule([empty],[[0,set(empty,y[1-i])]], [t.p[3+i],...wild(MY-PY-2),t.o]))
 for(let i=0;i<3;i++)altitude.push(l.rule([empty],[[0,set(empty,y[i])]], [plane[i],x,t.o]))
 l.run(l.add(6,altitude))
 l.run(set(f.space,bad))
 return {...meta,xOffsets,yOffsets,blankC,blankZ,defaultLights,weatherLights,weatherDefaults,gap,offsets:{L,W,S,H,U,A,PX,PY,Z,C,R,B,YD,MX,O,MY,T,E}}
}
