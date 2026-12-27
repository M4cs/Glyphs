import fs from 'node:fs'
import { factory } from './pack.mjs'
import { pathToFileURL } from 'node:url'
import { gear, extras } from './vault-art.mjs'
export async function build(name) {
  const kit = factory()
  if (name === 'vault') {
    await gear(kit)
    await extras(kit)
  } else await (await import('./' + name + '-art.mjs')).build(kit)
  fs.writeFileSync(
    'world/out/' + name + '.json',
    JSON.stringify({ images: kit.images, banks: kit.banks, code: kit.code() }),
  )
  console.log(
    name,
    'done',
    Object.keys(kit.images).length,
    'images',
    Object.keys(kit.banks).length,
    'banks',
    kit.report,
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  for (const name of process.argv.slice(2)) await build(name)
