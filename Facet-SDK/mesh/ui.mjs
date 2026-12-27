import fs from 'node:fs'
import { workshop, compileHost, workerTag } from './builder.mjs'
import { turnCSS } from './clock.mjs'
import { brand } from './ui/brand.mjs'
export const read = (file) => fs.readFileSync('mesh/' + file, 'utf8').replace(/^\uFEFF/, '')
export const src = (file) =>
  read(file + '.mjs')
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '')
    .trim()
export const binary = (file, type) =>
  'data:font/' + type + ';base64,' + fs.readFileSync('mesh/' + file).toString('base64')
const icons = {
  up: 'M6 18 18 6M7 6h11v11',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  file: 'M14 2H5v20h14V7l-5-5Z M14 2v6h5 M9 12h6m-6 4h4',
  pause: 'M8 5v14m8-14v14',
  play: 'M6 4v16l14-8Z',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  copy: 'M8 8h12v13H8ZM4 16V3h12',
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
  tri: 'm12 2 10 17H2ZM12 2l2 12 8 5m-20 0 12-5',
  reset: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  orbit:
    'M21 12a9 9 0 1 1-9-9m9 9c0 5-18 5-18 0m9-9c-5 0-5 18 0 18s5-18 0-18M22 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  again: 'M20 7v6h-6M4 17v-6h6M4 11a8 8 0 0 1 15-3l1 5M4 11v3a8 8 0 0 0 14 3',
  plane: 'M12 2 9 11l-7 4v2l8-2v4l-2 2h8l-2-2v-4l8 2v-2l-7-4Z',
}
export const glyph = (id) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${id === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${id === 'pause' ? 4 : 1.9}" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id]}"/></svg>`
export function page(template, face, js, web = false) {
  const lab = face === 'Facet'
  const label = lab ? '3D LAB' : 'FLIGHT SCHOOL'
  const logo =
    brand.replace('currentColor', '#fc512a') + '<span>Glyph Arcade</span><small>' + label + '</small>'
  const link = lab ? '../flight/' : '../facet/'
  const other = lab ? 'Fly' : '3D lab'
  const header = web
    ? '<a class="brand" href="../" aria-label="Glyph Arcade home">' + logo + '</a>'
    : '<div class="brand">' + logo + '</div>'
  const url = web ? face + '.ttf' : binary('out/' + face + '.ttf', 'ttf')
  const styles = (
    read('base.css') +
    '\n' +
    read(template + '.css') +
    '\n' +
    read('builder.css') +
    (lab ? '\n' + turnCSS() : '')
  )
    .replace('GROTESK', binary('ui/grotesk.woff2', 'woff2'))
    .replace('MONOFONT', binary('ui/mono.woff2', 'woff2'))
  const title = lab ? 'Facet.ttf · 3D type lab' : 'Slipstream.ttf · Flight test'
  const route = lab ? 'facet' : 'flight'
  const description = lab
    ? 'Rotate and edit real 3D geometry in a TrueType font. Export the live text and try it with JavaScript off.'
    : 'A 3D gate racer that runs as text. Steer through the course, save your flight and replay it in a font.'
  const meta = `<meta name="description" content="${description}">
<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(brand.replace('currentColor', '#fc512a').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')).toString('base64')}">`
  const webmeta = `<link rel="canonical" href="https://glyphs.maxbridgland.com/${route}/">
<meta property="og:title" content="${title}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://glyphs.maxbridgland.com/${route}/">
<meta property="og:description" content="${description}">
<meta property="og:image" content="https://glyphs.maxbridgland.com/${route}/share.png">
<meta name="twitter:card" content="summary_large_image">`
  return read(template + '.html')
    .replace('<title>', meta + '\n' + (web ? webmeta : '') + '\n<title>')
    .replace('BRANDMARK', () => header)
    .replace('<details id="raw">', () => workshop(template) + '\n<details id="raw">')
    .replace('[download] ' + face + '.ttf', '[download] <span class="file-label">' + face + '.ttf</span>')
    .replace('<script type="module">', () => workerTag() + '\n<script type="module">')
    .replace('ARCADELINK', web ? ' <a class="plain link" href="' + link + '">' + other + '</a>' : '')
    .replace(/\[([a-z]+)\]/g, (s, id) => (Object.hasOwn(icons, id) ? glyph(id) : s))
    .replace("default-src 'none';", "default-src 'none'; img-src data:; worker-src blob:;")
    .replace('FONTFILE', url)
    .replace('BASESTYLE', () => styles)
    .replace("base-uri 'none';", web ? "connect-src 'self'; base-uri 'none';" : "base-uri 'none';")
    .replace('SOURCECODE', () => js + '\n' + compileHost(template, src('editor')))
    .replace('NOTICES', () => read('ui/licenses.txt').replaceAll('-->', '—>'))
}
