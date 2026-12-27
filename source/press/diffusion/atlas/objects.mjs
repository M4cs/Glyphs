import fs from 'node:fs'
import {range,invariant} from '../../glyph/binary.mjs'
import {positionTables} from '../../glyph/layout.mjs'
import {table} from '../type.mjs'
import {raster} from './paint.mjs'
import {mix} from './world.mjs'
const ramps={
 red:'471128 d5313f ff5651 ffb985',orange:'572039 b74030 ff8834 ffdb72',yellow:'59352b af691f ffcc33 ffff8d',
 green:'153535 0c8056 57dc69 b8ff84',blue:'172566 2541bd 318dff 77eaff',purple:'2c144e 7a2eb0 b568ff ff9bea',
 pink:'47143d b7246f ff6ca2 ffbfd1',black:'090918 151829 282841 62587b',white:'3a3557 9094b6 d7e7fa fffff1',
 cyan:'0f2640 08798a 23ddd2 a7ffec',brown:'3f172c 703733 aa5e3a ffb476',gold:'64302b c57419 ffb917 fff687'
}
const paint=(rgb)=>'#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('')
const luminance=([r,g,b])=>r*.24+g*.60+b*.16
function variation(hex,values){
 const bv=values.map(luminance)
 const floor=Math.min(50,...bv)
 const transformed=values.map((row,i)=>{
    const light=bv[i]
    if(light<35)return '#151326'
    if(light>241&&Math.max(...row)-Math.min(...row)<12)return '#fffde2'
    const scale=1.94/(Math.max(...bv)-floor||1)
    const q=Math.round(10*(.67+(light-floor)*scale))*.1
    const k=Math.min(2,Math.floor(q)),ramps=hex.split(' ')
    return '#'+mix(ramps[k],ramps[k+1],q-k)
 })
 return transformed
}
const priority='cat dog fox bear lion wolf rabbit mouse dragon owl bird astronaut robot automobile racing-car unicorn dinosaur t-rex elephant horse penguin tiger whale fish shark butterfly rocket airplane flying-saucer ghost frog monkey turtle red-apple rose guitar alien panda gorilla dog-face cat-face gorilla ship sailboat tree deciduous-tree evergreen-tree sunflower person-mage woman-mage bear duck chicken bee honeybee giraffe octopus bat butterfly snake tiger dolphin dinosaur dragon-face panda raccoon poodle hedgehog cow pig deer parrot koala cherry-blossom llama sheep cat-face balloon bike bicycle banana avocado cherry-blossom camera coffee hot-beverage telephone desktop-computer pizza hamburger ice-cream book open-book laptop castle ringed-planet witch skull spider ant polar-bear penguin crab eagle house desert-island palm-tree ship plane glass-of-milk motorcycle train cake cow-face guitar piano painting video-game television i-phone flower heart red-heart clown-face car panda female-person'.split(' ')
export function glyphs(c){
 const {vocab:v,dir,f,g,l,t}=c
 const shapes=JSON.parse(fs.readFileSync(dir+'shapes.json'))
 const byObject=[]
 for(const [key,category,defaultScene,height] of v.objects){
    const [w,palette,body]=shapes[key],data=Buffer.from(body,'base64')
    const at=(x,y)=>x<0||y<0||x>=w||y>=w?0:data[y*w+x]
    let top=w,bottom=-1
    for(let j=0;j<data.length;j++)if(data[j]){top=Math.min(top,Math.floor(j/w));bottom=Math.max(bottom,Math.floor(j/w))}
    const inky='#16132a',ox=96-w/2,oy=87-bottom
    const colored=palette.map(paint)
    const r=raster(w+4,w+4,(u,v)=>{
       const x=u-2,y=v-2,k=at(x,y)
       if(k)return colored[k-1]
       return (at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)||at(x,y-2))?inky:null
    },ox-2,oy-2)
    if(height===0)r.unshift([70,86,52,3,'#120f3080'],[75,85,42,5,'#120f3070'])
    if(height===2)r.unshift([74,87,44,2,'#aef3f57d'],[83,90,37,1,'#79eae3a0'])
    const natural=f.picture(r)
    const sheets=f.images.at(-1)[1]
    const indices=colored.map(hex=>f.color(hex))
    const tinted=v.colors.map(color=>{
       const alt=variation(ramps[color],palette)
       const paints=sheets.map(([id,p])=>{
          const k=indices.indexOf(p)
          return [id,k<0?p:f.color(alt[k])]
       })
       return f.variant(paints)
    })
    byObject.push([natural,...tinted])
 }
 const normal=byObject[0].map((_,i)=>byObject.map(row=>row[i]))
 const small=normal[0].map(id=>f.scaled(id,.62))
 const large=normal[0].map(id=>f.scaled(id,1.26))
 const count=normal[0].length
 const order=[...new Set([...priority,...v.objects.filter(r=>r[1]==='Animals & Nature').map(x=>x[0]),...v.objects.map(x=>x[0])])]
 const max=Math.floor((65470-f.glyphs.length)/24)
 const selected=new Set(order.filter(x=>shapes[x]).slice(0,max))
 const variants=[small,large].map((defaultIDs,z)=>normal.map((base,i)=>i===0?defaultIDs:
      base.map((id,k)=>selected.has(v.objects[k][0])?f.scaled(id,z===0?.62:1.26):id)))
 console.log('Scalable tints',selected.size,'of',count)
 const sizes=[g.blankZ,...t.z],colors=[g.blankC,...t.c]
 const any=range(f.glyphs.length)
 const rules=[]
 for(const [i,s] of sizes.entries())for(const [j,col] of colors.entries()){
    const ids=i===0?normal[j]:variants[i-1][j]
    const which=table(l,t.o[0],ids)
    const gap=g.offsets.O-g.offsets.C-1
    rules.push(l.rule([t.o],[[0,which]], [s,col,...Array(gap).fill(any)]))
 }
 // Foreground lexical glyphs appear midway through the reverse process.
 // They are distinct from the generated latent terrain.
 const draw=l.run(l.add(6,rules))
 const ids=[...new Set([...normal.flat(),...variants.flat(2)])].sort((a,b)=>a-b)
 const xs=new Map(g.x.map((id,i)=>[id,f.scale*g.xOffsets[i]]))
 const ys=new Map(g.y.map((id,i)=>[id,-f.scale*g.yOffsets[i]]))
 const gpos=positionTables(ids,xs,ys)
 invariant(f.glyphs.length<65535,'Object vocabulary exceeds the font index space')
 return {gpos,draw,ids:{normal,variants,scalable:[...selected]}}
}
