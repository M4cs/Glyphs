// Convert a Wavefront file to game-font text and a portable CSS proof.
// Run from the SDK root after node build.mjs.
import fs from 'node:fs'
import path from 'node:path'
import { obj } from './import.mjs'
import { controls } from './text.mjs'
import { proof, line } from './proof.mjs'

const [input, prefix, ...camera] = process.argv.slice(2)
if (!input || !prefix) {
  console.error('Usage: node mesh/convert.mjs model.obj out/name [yaw pitch roll distance]')
  process.exitCode = 1
} else {
  const view = camera.length ? camera.map(Number) : [28, 17, 0, 245]
  if (view.length !== 4 || view.some((n) => !Number.isInteger(n)) || view[3] < 180 || view[3] > 380)
    throw Error('Use three integer angles and a distance from 180 to 380.')
  const data = fs.readFileSync(input, 'utf8')
  const scene = obj(data)
  const name =
    path
      .basename(prefix)
      .replace(/[^A-Za-z0-9_ -]/g, '')
      .trim()
      .slice(0, 60) || 'Model'
  const shot = { ...scene, name, view, pose: controls(view) }
  const font = 'data:font/ttf;base64,' + fs.readFileSync('mesh/out/Facet.ttf').toString('base64')
  const text = line(shot)
  const html = proof([shot], font).replace(
    /<p>Turn on .*?<\/p>/,
    '<p>Switch to Letters to edit the geometry. Reload to restore the original model.</p>',
  )
  fs.mkdirSync(path.dirname(prefix), { recursive: true })
  for (const [ext, payload] of [
    ['.txt', text],
    ['.html', html],
  ]) {
    fs.writeFileSync(prefix + ext, payload)
    console.log('Wrote ' + prefix + ext)
  }
  console.log(scene.faces + ' triangles in ' + text.length + ' characters')
}
