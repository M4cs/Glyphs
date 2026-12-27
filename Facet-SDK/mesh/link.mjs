// This SDK only uses named relative imports. Package that narrow subset as
// lexically isolated modules so the offline pages can boot an ordinary worker
// without a bundler, eval(), network requests or a file server.
import path from 'node:path'
import fs from 'node:fs'
export function compilerSource() {
  const units = new Map(),
    parts = ["'use strict'"]
  function load(p) {
    const id = path.posix.normalize(p)
    if (!/^(mesh|glyph)\/[a-z-]+\.mjs$/.test(id)) throw Error('Unknown compiler dependency ' + id)
    if (units.has(id)) return units.get(id)
    const tag = 'part' + units.size
    units.set(id, tag)
    const names = []
    const source = fs
      .readFileSync(id, 'utf8')
      .replace(/^\uFEFF/, '')
      .replace(/^import\s+\{([^}]+)\}\s+from\s*['"]([^'"]+)['"];?\s*$/gm, (_, keys, name) => {
        const target = load(path.posix.join(path.posix.dirname(id), name))
        return 'const {' + keys + '} = ' + target + ';\n'
      })
      .replace(/^export\s+\{[^}]+\}\s+from\s*['"][^'"]+['"];?\s*$/gm, '')
      .replace(/^export (class|function|const) (\w+)/gm, (_, type, name) => {
        names.push(name)
        return type + ' ' + name
      })
    if (/^(import|export) /m.test(source)) throw Error('Unsupported import or export in ' + id)
    parts.push(`// ${id}\nconst ${tag}=(()=>{\n${source}\nreturn {${names.join(',')}}\n})();`)
    return tag
  }
  const entry = load('mesh/author.mjs')
  parts.push(`self.onmessage=({data})=>{
   try{
      const {stats,bytes,solution}=${entry}.buildCustom(data)
      self.postMessage({stats,bytes,solution},[bytes.buffer])
   }catch(e){self.postMessage({error:e.message})}
 }`)
  return parts.join('\n').replace(/<\/script/gi, '<\\/script')
}
