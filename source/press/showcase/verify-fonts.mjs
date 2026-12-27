// Validate that the browser receives the same executable tables as the TTF
// download. The private training archive may be omitted from the web face.
import assert from 'node:assert/strict'
import {brotliDecompressSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'

const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const limit=256*1024*1024
const known={0:'cmap',1:'head',2:'hhea',3:'hmtx',4:'maxp',5:'name',6:'OS/2',7:'post',
             10:'glyf',11:'loca',26:'GDEF',27:'GPOS',28:'GSUB',34:'COLR',35:'CPAL',47:'fvar',48:'gvar'}

function original(file) {
 assert.equal(file.readUInt32BE(0),0x00010000,'Expected a TrueType font')
 const tables=new Map()
 for(let i=0;i<file.readUInt16BE(4);i++){
   const at=12+i*16,tag=file.toString('ascii',at,at+4)
   const offset=file.readUInt32BE(at+8),size=file.readUInt32BE(at+12)
   assert(!tables.has(tag)&&offset+size<=file.length,'Invalid source table '+tag)
   tables.set(tag,file.subarray(offset,offset+size))
 }
 return tables
}

function web(file) {
 assert.equal(file.toString('ascii',0,4),'wOF2')
 assert.equal(file.readUInt32BE(4),0x00010000)
 assert.equal(file.readUInt32BE(8),file.length)
 assert(file.readUInt32BE(16)<=128*1024*1024,'The browser font exceeds the Chromium OpenType limit')
 let cursor=48
 const readLength=()=>{
   let n=0
   for(let i=0;i<5;i++){
     const byte=file.readUInt8(cursor++)
     n=n*128+(byte&127)
     if(byte<128)return n
   }
   throw Error('Invalid WOFF2 table length')
 }
 const entries=new Map()
 for(let i=0;i<file.readUInt16BE(12);i++){
   const flags=file.readUInt8(cursor++),key=flags&63
   const tag=key===63?file.toString('ascii',cursor,cursor+4):known[key]
   if(key===63)cursor+=4
   assert(tag&&!entries.has(tag),'Review WOFF2 table '+key)
   assert.equal(flags>>6,tag==='glyf'||tag==='loca'?3:0,'Unexpected transform in '+tag)
   entries.set(tag,readLength())
 }
 const size=file.readUInt32BE(20)
 assert(cursor+size<=file.length)
 const data=brotliDecompressSync(file.subarray(cursor,cursor+size),{maxOutputLength:limit})
 const tables=new Map()
 let pos=0
 for(const [tag,len] of entries){
   tables.set(tag,data.subarray(pos,pos+len))
   pos+=len
 }
 assert.equal(pos,data.length)
 return tables
}

export function verify(woff,gzip,spec,expectedBytes) {
 const raw=gunzipSync(gzip,{maxOutputLength:limit})
 assert.equal(raw.length,expectedBytes)
 const ttf=original(raw),face=web(woff)
 const manifest=JSON.parse(ttf.get('DIFS').toString('utf8'))
 assert.deepEqual(manifest.spec,spec,'Spec differs from the original TTF')
 assert.equal(manifest.samplerSha256,hash(ttf.get('GSUB')))
 assert.equal(manifest.weightsSha256,hash(ttf.get('DIFW')))
 for(const [tag,bytes] of ttf){
   if(tag==='DIFW'&&!face.has(tag))continue
   assert(face.has(tag),'Missing web table '+tag)
   // A WOFF2 writer updates the global checksum and encoding flags in head.
   if(tag==='head'){
     const head=Buffer.from(face.get(tag))
     bytes.copy(head,8,8,12)
     bytes.copy(head,16,16,18)
     assert(head.equals(bytes),'Unexpected header modification')
   }else assert(face.get(tag).equals(bytes),'Changed table '+tag)
 }
 for(const tag of face.keys())assert(ttf.has(tag),'Unexpected web-only table '+tag)
 return {ttf:hash(raw),web:hash(woff),tables:face.size,includesCheckpoint:face.has('DIFW')}
}

