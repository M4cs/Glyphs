import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const root=fileURLToPath(new URL('./',import.meta.url))
const option=key=>process.argv.slice(2).find(s=>s.startsWith('--'+key+'='))?.slice(key.length+3)
const folder=p=>path.resolve(p).replaceAll('\\','/')+'/'
const data=folder(option('data-root')||process.env.GLYPHS_DATA||path.resolve(root,'../diffusion'))
export const labRoot=folder(option('lab-root')||process.env.GLYPHS_LAB||data+'lab')

export function labFolder(suffix='') {
 for(const base of [labRoot+'editions/site/',labRoot+'site/']){
   if(fs.existsSync(base+'max/index.html'))return base+(suffix?suffix+'/':'')
 }
 return labRoot+(suffix||'out')+'/site/'
}

export function modelFolder(name) {
 if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Expected a model folder name')
 const base=data+name+'/'
 return fs.existsSync(base+'out/spec.json')?base+'out/':base
}

export function rawURL(name) {
 const src=modelFolder(name)+'Neuron.ttf'
 const tmp=path.resolve(root,'check/original',name,'Neuron.ttf')
 const file=fs.existsSync(src)?src:tmp
 if(!fs.existsSync(file))throw Error('Use stage.py --refresh to recover the original font from the lab')
 return pathToFileURL(file).href.replaceAll("'",'%27')
}

