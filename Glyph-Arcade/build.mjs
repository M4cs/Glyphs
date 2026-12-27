import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import sharp from 'sharp'
import { brand } from './studio/brand.mjs'
import { prepare } from './studio/prepare.mjs'
const args = new Set(process.argv.slice(2))
const web = !args.has('--offline')
const standalone = !args.has('--web')
const src = (f) => fs.readFileSync(f, 'utf8').replace(/^\ufeff/, '')
const raw = (f) => fs.readFileSync(f)
const hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12)
function save(f, data) {
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f, data)
}
let catalog
if (!fs.existsSync('cache/catalog.json') || args.has('--refresh') || args.has('--local-art'))
  catalog = await prepare()
else catalog = JSON.parse(src('cache/catalog.json'))
const legal = [
  'GLYPH ARCADE    /    Max Bridgland\n\nOriginal games, procedural scenes, compiler and player built for Glyph Arcade. Inspired by Taylor’s smart font demonstrations at https://taylor.fyi/smartfonts/. The optional debugger uses HarfBuzz and harfbuzzjs. Game artwork and the interface include lettering from Space Grotesk and IBM Plex Mono. Their licenses follow.',
  ...[
    'notices/HarfBuzz.txt',
    'node_modules/harfbuzzjs/LICENSE',
    'node_modules/@fontsource-variable/space-grotesk/LICENSE',
    'node_modules/@fontsource/ibm-plex-mono/LICENSE',
  ].map((s) => s.split('/').slice(-2, -1)[0] + '\n\n' + src(s)),
].join('\n\n' + '—'.repeat(45) + '\n\n')
const bundle = async (entry, options = {}) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: 'iife',
      target: 'es2022',
      minify: true,
      loader: { '.css': 'text' },
      ...options,
    })
  ).outputFiles[0].text
const workerSource = await bundle('studio/worker.mjs', {
  format: 'esm',
  external: ['module', 'node:module'],
  define: { 'import.meta.url': 'self.location.href', process: 'undefined' },
  plugins: [
    {
      name: 'in-memory-harfbuzz',
      setup(b) {
        b.onLoad({ filter: /harfbuzzjs[\\/]dist[\\/]index\.mjs$/ }, ({ path: p }) => {
          const js = src(p),
            wasm = raw(path.join(path.dirname(p), 'harfbuzz.wasm')).toString('base64')
          const needle = 'init(await createHarfBuzz());'
          if (!js.includes(needle)) throw Error('Update the harfbuzzjs inliner')
          return {
            contents: js.replace(
              needle,
              'init(await createHarfBuzz({locateFile:x=>x,wasmBinary:Uint8Array.from(atob("' +
                wasm +
                '"),c=>c.charCodeAt(0))}));',
            ),
            loader: 'js',
            resolveDir: path.dirname(p),
          }
        })
      },
    },
  ],
})
// A classic, self-contained worker also runs from file: when browsers
// disallow module imports from opaque origins. Queue the first message
// until WebAssembly initialization has finished.
const worker =
  'const task=(async()=>{' +
  workerSource +
  '\nreturn self.onmessage})();self.onmessage=async e=>{try{const handle=await task;await handle(e)}catch(err){self.postMessage({ticket:e.data.ticket,error:err.message})}};'
const app = await bundle('studio/main.mjs')
const css =
  src('studio/proof.css') +
  '\n' +
  src('studio/site.css') +
  '\n' +
  src('studio/editor.css') +
  '\n' +
  src('studio/inside.css')
const fonts = [
  [
    'Space Grotesk',
    'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2',
    '300 700',
  ],
  [
    'IBM Plex Mono',
    'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
    '500',
  ],
]
const mime = (t, bytes) => 'data:' + t + ';base64,' + Buffer.from(bytes).toString('base64')
const favicon = mime(
  'image/svg+xml',
  brand.replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg" color="#fc512a"'),
)
const webRoot = (process.env.ARCADE_SITE || 'release/site') + '/'
function asset(name, data) {
  save(webRoot + name, data)
  return name
}
function hashed(name, data, ext) {
  return asset('assets/' + name + '-' + hash(data) + '.' + ext, data)
}
let social = ''
if (web) {
  const base = process.env.ARCADE_ORIGIN ? new URL(process.env.ARCADE_ORIGIN).origin : ''
  if (base && !/^https?:\/\//.test(base)) throw Error('Use an HTTP or HTTPS origin')
  const card = asset('share.jpg', raw('cache/covers/share.jpg'))
  const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 60 60"><rect width="60" height="60" fill="#191916"/><g transform="translate(10,10)" color="#ff5628">' +
    brand.slice(brand.indexOf('<path'), -6) +
    '</g></svg>'
  asset('icon.png', await sharp(Buffer.from(icon)).png().toBuffer())
  const imageURL = base ? base + '/' + card : card
  social = [
    '<meta property="og:image" content="' + imageURL + '">',
    '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="Three games. One font. Sun Vault, Afterburn and Crownfall running in Recursor II.">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="apple-touch-icon" href="icon.png">',
    base
      ? '<link rel="canonical" href="' + base + '/"><meta property="og:url" content="' + base + '/">'
      : '',
  ].join('\n')
  asset(
    '_headers',
    [
      '/',
      '  Cache-Control: no-cache',
      '/index.html',
      '  Cache-Control: no-cache',
      '/assets/*',
      '  Cache-Control: public, max-age=31536000, immutable',
      '/games/*',
      '  Cache-Control: public, max-age=31536000, immutable',
      '/media/*',
      '  Cache-Control: public, max-age=3600, must-revalidate',
      '',
    ].join('\n'),
  )
}
const paths = {}
for (const id of [...catalog.map((p) => p.id), 'recurse', 'gate', 'build', 'attack']) {
  const file = 'cache/covers/' + id + '.png'
  if (!fs.existsSync(file))
    throw Error('Missing cover for ' + id + '. Copy packaged covers or run python studio/covers.py')
  const w = id === 'recursorii' ? 768 : catalog.find((q) => q.id === id)?.solo ? 240 : 590
  paths[id] = await sharp(file)
    .resize({ width: w, withoutEnlargement: true })
    .webp({ quality: id === 'recursorii' ? 92 : 84 })
    .toBuffer()
}
const hasFilm = fs.existsSync('movie2/film.mp4')
const hasAudio = fs.existsSync('movie2/replay.m4a')
const escapeScript = (text) => text.replace(/<\/script/gi, '<\\/script')
function ship(offline, minimal) {
  const games = structuredClone(minimal ? catalog.filter((p) => p.bitmap) : catalog)
  const embedded = []
  function bin(name, bytes) {
    embedded.push(
      '<script type="application/octet-stream" id="bin-' +
        name +
        '">' +
        Buffer.from(bytes).toString('base64') +
        '</script>',
    )
  }
  for (const item of games) {
    for (const key of ['font', 'source']) {
      const meta = item[key]
      if (!meta) continue
      const bytes = raw('cache/' + meta.file)
      if (offline) bin(meta.file, bytes)
      else {
        meta.urls = []
        const max = 8 * 1024 * 1024
        for (let n = 0; n < bytes.length; n += max) {
          meta.urls.push(
            asset(
              'games/' + meta.file + '-' + meta.hash.slice(0, 12) + '-' + n / max + '.bin',
              bytes.subarray(n, n + max),
            ),
          )
        }
      }
    }
  }
  const covers = {}
  for (const [id, bytes] of Object.entries(paths)) {
    if (!games.some((q) => q.id === id) && id !== 'recurse' && id !== 'build') continue
    covers[id] = offline ? mime('image/webp', bytes) : hashed(id, bytes, 'webp')
  }
  const styles =
    fonts
      .map(([name, p, weight]) => {
        const b = raw(p),
          file = offline
            ? mime('font/woff2', b)
            : './' + path.basename(hashed(name.replaceAll(' ', '').toLowerCase(), b, 'woff2'))
        return (
          '@font-face{font-family:"' +
          name +
          '";font-style:normal;font-weight:' +
          weight +
          ';font-display:swap;src:url(' +
          file +
          ') format("woff2")}'
        )
      })
      .join('\n') +
    '\n' +
    css
  const cfg = { catalog: games, covers, offline, minimal, studio: !minimal, film: false, sound: false }
  if (offline) {
    bin('worker', worker)
    bin('licenses', legal)
    if (hasAudio) {
      bin('sound', raw('movie2/replay.m4a'))
      cfg.sound = true
    }
    if (hasFilm && !minimal) {
      bin('film', raw('movie2/film.mp4'))
      cfg.film = true
    }
  } else {
    cfg.worker = hashed('compiler', worker, 'js')
    asset('licenses.txt', legal)
    if (hasFilm) cfg.film = asset('media/RecursorII.mp4', raw('movie2/film.mp4'))
    if (hasAudio) cfg.sound = asset('media/replay.m4a', raw('movie2/replay.m4a'))
  }
  const js = 'window.GLYPH=' + JSON.stringify(cfg) + ';\n' + app
  const markup = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light"><meta name="theme-color" content="#f8f6ef">
<title>Recursor II · Glyph Arcade</title>
<meta name="description" content="A first-person shooter, a midnight race and a dragon siege inside one TrueType font. Play the trailer, then compile a game of your own.">
<meta property="og:title" content="Glyph Arcade — Recursor II"><meta property="og:description" content="One font. Three games. Type to take over the trailer."><meta property="og:type" content="website">
${social}
<link rel="icon" href="${favicon}">
${offline ? '<style>' + styles + '</style>' : '<link rel="stylesheet" href="' + hashed('arcade', styles, 'css') + '">'}
</head>
<body>
<a href="#main" class="skip">Skip to content</a>
<div id="app"></div><div id="toast" role="status" hidden></div>
<noscript>Use the script-free game page to play by typing. The studio and timed player need JavaScript.</noscript>
${embedded.join('\n')}
${offline ? '<script>' + escapeScript(js) + '</script>' : '<script src="' + hashed('arcade', js, 'js') + '"></script>'}
</body></html>`
  const target = offline
    ? 'release/' + (minimal ? 'RecursorII' : 'GlyphStudio') + '.html'
    : webRoot + 'index.html'
  save(target, markup)
  console.log('Built', target, Buffer.byteLength(markup), 'bytes')
}
if (web) ship(false, false)
if (standalone) {
  ship(true, true)
  ship(true, false)
}
