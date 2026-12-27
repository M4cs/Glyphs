// Assemble Atlas, the compositional scene generator. The browser sees a
// standalone OpenType font. Nothing in the generated glyphs calls JavaScript.
import fs from 'node:fs'
import {range,invariant} from '../../glyph/binary.mjs'
import {Layout,positionTables} from '../../glyph/layout.mjs'
import {axis,table} from '../type.mjs'
import {withCheckpoint} from '../checkpoint.mjs'
import {readWords,interpret} from './language.mjs'
import {denoise,paintField} from './model.mjs'
import {AtlasFace} from './paint.mjs'
import {landscapes} from './world.mjs'
import {glyphs} from './objects.mjs'
const dir='diffusion/atlas/out/'
const read=file=>JSON.parse(fs.readFileSync(dir+file))
const vocab=read('vocab.json'),spec=read('spec.json')
const f=new AtlasFace(),l=new Layout()
const alloc=k=>range(k).map(()=>f.allocate())
const c={f,l,vocab,spec,alloc,dir}
c.t=readWords(c)
c.g=interpret(c,c.t)
console.log('Parser',f.glyphs.length,l.items.length)
const field=c.field=denoise(c)
console.log('Diffusion',f.glyphs.length,l.items.length)
const start=l.main.length
const world=landscapes(c)
paintField(c,world.patches)
console.log('Landscape',f.glyphs.length,l.items.length,f.images.length)
const {gpos,draw,ids:objects}=glyphs(c)
field.stages[3].push(draw)
const suffix=l.main.slice(start).filter(id=>id!==draw)
const gsub=axis(l,f,field.prefix,field.stages,suffix)
const bytes=withCheckpoint(f,f.write(gsub,gpos),dir)
const stats={bytes:bytes.length,glyphs:f.glyphs.length,lookups:l.items.length,passes:l.main.length,drawings:f.images.length+f.scales.length,colors:f.palette.size,distributions:field.distributions,tables:f.sizes}
const meta={...spec,...world,objects,g:c.g,t:c.t,states:field.states,blank:field.blank,stats}
fs.writeFileSync(dir+'Atlas.ttf',bytes)
fs.writeFileSync(dir+'Atlas.json',JSON.stringify(meta))
console.log(stats)
