// A COLR v1 writer, with shared PaintGlyph/PaintSolid nodes. Unlike
// version 0, the layer pool uses 32-bit indices. No raster image strikes.
import fs from 'node:fs'
import {Bytes,invariant,sfnt} from '../../glyph/binary.mjs'
import {Typeface} from '../../glyph/ttf.mjs'

export function directory(bytes){
 const buf=Buffer.from(bytes),tables={}
 for(let i=0;i<buf.readUInt16BE(4);i++){
    const a=12+16*i,key=buf.toString('ascii',a,a+4),off=buf.readUInt32BE(a+8)
    tables[key]=buf.subarray(off,off+buf.readUInt32BE(a+12))
 }
 tables.head.writeUInt32BE(0,8)
 return tables
}
export function creditTable(name,data){
 const n=name.readUInt16BE(2),base=name.readUInt16BE(4)
 const prev=[]
 for(let i=0;i<n;i++){
    const a=6+i*12,st=base+name.readUInt16BE(a+10)
    prev.push([name.readUInt16BE(a+6),name.subarray(st,st+name.readUInt16BE(a+8))])
 }
 for(const [id,str] of data)prev.push([id,Buffer.from(str,'utf16le').swap16()])
 const b=new Bytes().words([0,prev.length,6+12*prev.length]),raw=new Bytes()
 for(const [id,txt] of prev.sort((a,b)=>a[0]-b[0])){
    b.words([3,1,0x409,id,txt.length,raw.length]);raw.blob(txt)
 }
 return b.blob(raw.finish()).finish()
}
function paints(images,scales){
 const b=new Bytes().u16(1).u16(0).u32(0).u32(0).u16(0)
 const glyphStart=b.ref32(),layerStart=b.ref32()
 b.zero(12)
 const base=b.length;b.set32(glyphStart,base)
 const items=[...images,...scales].sort((a,b)=>a[0]-b[0])
 const roots=[],layers=[]
 b.u32(items.length)
 for(const [glyph,sheets] of items){
    b.u16(glyph);roots.push(b.ref32())
 }
 for(let i=0;i<items.length;i++){
    const [glyph,parts]=items[i]
    b.set32(roots[i],b.length-base)
    if(!Array.isArray(parts)){
       const {id,k,x,y}=parts
       b.u8(22).u8(0).u16(10).words([Math.round(k*16384),x,y])
       b.u8(11).u16(id)
       continue
    }
    // More than 255 children use sub-layers of up to 250 paints.
    invariant(parts.length>0&&parts.length<=255,'Layer group too deep at glyph '+glyph+' ('+parts.length+')')
    b.u8(1).u8(parts.length).u32(layers.length)
    layers.push(...parts)
 }
 const list=b.length;b.set32(layerStart,list);b.u32(layers.length)
 const offsets=layers.map(()=>b.ref32())
 const nodes=new Map()
 for(let i=0;i<layers.length;i++){
    const [id,p]=layers[i]
    const key=id*65536+p
    if(!nodes.has(key)){
       nodes.set(key,b.length-list)
       b.u8(10).u8(0).u16(6).u16(id)
       b.u8(2).words([p,16384])
    }
    b.set32(offsets[i],nodes.get(key))
 }
 return b.finish()
}
export class AtlasFace extends Typeface{
 constructor(){super('Atlas',192,108);this.scales=[]}
 color(hex){
    if(!this.palette.has(hex))this.palette.set(hex,this.palette.size)
    return this.palette.get(hex)
 }
 variant(sheets){
    const id=this.allocate([[0,0,192,108]])
    this.images.push([id,sheets])
    return id
 }
 scaled(id,k){
    const glyph=this.allocate([[0,0,192,108]])
    this.scales.push([glyph,{id,k,x:96*this.scale,y:20*this.scale}])
    return glyph
 }
 write(gsub,gpos){
    const items=this.images
    this.images=items.slice(0,1)
    const tables=directory(super.write(gsub,gpos))
    this.images=items
    tables.COLR=paints(items,this.scales)
    const license=['Fluent-LICENSE.txt','WordNet-LICENSE.txt'].map(file=>fs.readFileSync('diffusion/atlas/data/'+file,'utf8')).join('\n\n')
    tables.name=creditTable(tables.name,[[0,'Atlas / Glyph Arcade / Max Bridgland. Includes Microsoft Fluent Emoji Flat artwork and WordNet 3.0 data. See License Description.'],[13,license]])
    this.sizes.COLR=tables.COLR.length;this.sizes.name=tables.name.length
    return sfnt(tables)
 }
}
export function raster(w,h,ink,left=0,top=0){
 const rows=[],active=new Map()
 for(let y=0;y<h;y++){
    for(let x=0;x<w;){
       const color=ink(x,y)
       let end=x+1
       while(end<w&&ink(end,y)===color)end++
       if(color){
          const key=(x*w+w+end)+'/'+color
          const last=active.get(key)
          if(last&&last[1]+last[3]===y+top)last[3]++
          else{
            const r=[x+left,y+top,end-x,1,color]
            rows.push(r);active.set(key,r)
          }
       }
       x=end
    }
 }
 return rows
}
