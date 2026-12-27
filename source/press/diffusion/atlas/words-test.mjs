import fs from 'node:fs'
import {range} from '../../glyph/binary.mjs'
import {Typeface} from '../../glyph/ttf.mjs'
import {Layout} from '../../glyph/layout.mjs'
import {readWords,interpret} from './language.mjs'
const dir='diffusion/atlas/out/'
const vocab=JSON.parse(fs.readFileSync(dir+'vocab.json'))
const f=new Typeface('AtlasTest',192,108),l=new Layout(),alloc=k=>range(k).map(()=>f.allocate())
const c={f,l,vocab,alloc}
const words=readWords(c)
console.log('Terms',Object.keys(vocab.words).length,'Glyphs',f.glyphs.length,'Lookups',l.items.length)
const g=interpret(c,words)
f.picture([[1,1,1,1,'#f46711']])
const bytes=f.write(l.build(),null)
console.log(bytes.length,'bytes',f.glyphs.length,'glyphs',l.items.length,'lookups')
fs.writeFileSync(dir+'Test.ttf',bytes)
fs.writeFileSync(dir+'test.json',JSON.stringify({g,words}))
