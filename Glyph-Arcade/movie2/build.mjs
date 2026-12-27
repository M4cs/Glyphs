import { build } from 'esbuild'
import fs from 'node:fs'
const film = (
  await build({ entryPoints: ['movie2/movie.mjs'], write: false, bundle: true, format: 'iife' })
).outputFiles[0].text
const folder = fs.existsSync('dist/RecursorII.ttf') ? 'dist' : 'cache'
const demo =
  folder === 'dist'
    ? JSON.parse(fs.readFileSync('dist/RecursorII.glyph', 'utf8')).demo
    : JSON.parse(fs.readFileSync('cache/catalog.json', 'utf8'))[0].demo
if (demo.length !== 1141) throw Error('Check the film timing against this new route')
fs.writeFileSync(
  'movie2/stage.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><title>Recursor II production</title><link rel="stylesheet" href="../studio/proof.css"><link rel="stylesheet" href="movie.css"><style>@font-face{font-family:RecursorII;src:url(../' +
    folder +
    '/RecursorII.ttf)}</style><body><script>window.REPLAY=' +
    JSON.stringify(demo) +
    ';' +
    film +
    '</script>',
)
