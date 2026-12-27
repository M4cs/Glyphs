import './words.mjs'
import fs from 'node:fs'
import { read, binary, src, glyph } from './ui.mjs'
import { brand } from './ui/brand.mjs'
import { paletteRules, motionNames, toneNames } from './word-proof.mjs'
const colors = [
  '39ddd6 7457d9 ff5a2e',
  'ffc248 f53434 8c205a',
  'f6e1bf 84aaf9 34717c',
  'fc7dcc 5559ff 89ce41',
]
const root = 'https://glyphs.maxbridgland.com/orbit/'
function page(web) {
  const identity =
    brand.replace('currentColor', '#fc512a') + '<span>Glyph Arcade</span><small>TYPE LAB</small>'
  const css = (read('base.css') + read('orbit.css') + paletteRules)
    .replace('GROTESK', web ? '../type/grotesk.woff2' : binary('ui/grotesk.woff2', 'woff2'))
    .replace('MONOFONT', web ? '../type/mono.woff2' : binary('ui/mono.woff2', 'woff2'))
  const data = {
    META: web
      ? `<link rel="canonical" href="${root}"><meta property="og:title" content="Orbit.ttf · A word in 3D"><meta property="og:description" content="Type a word. Watch the letters lift off the page and turn into a sculpture."><meta property="og:url" content="${root}"><meta property="og:image" content="${root}share.png"><meta name="twitter:card" content="summary_large_image"><link rel="preload" as="font" type="font/ttf" href="Orbit.ttf" crossorigin>`
      : '',
    FACE: web ? 'Orbit.ttf' : binary('out/Orbit.ttf', 'ttf'),
    CSS: css,
    MARK: web
      ? '<a class="brand" href="../">' + identity + '</a>'
      : '<div class="brand">' + identity + '</div>',
    CROSS: web ? '<a class="link plain" href="../facet/">3D lab</a>' : '',
    COPYNAME: web ? 'Copy link' : 'Copy word',
    PROOF: web ? 'proof.html' : 'Orbit-noJS.html',
    FORMS: motionNames
      .map(
        (s, i) =>
          `<button type="button" data-index="${i}" aria-label="${s}"><span><pre translate="no" aria-hidden="true">MAX</pre></span>${s}</button>`,
      )
      .join(''),
    TONES: toneNames
      .map(
        (s, i) =>
          `<button type="button" data-palette="${i}"><span class="chips">${colors[i]
            .split(' ')
            .map((c) => '<i style="background:#' + c + '"></i>')
            .join('')}</span>${s}</button>`,
      )
      .join(''),
    SCRIPT: src('word-proof') + '\n' + src('orbit-host'),
    NOTICES: read('ui/licenses.txt').replaceAll('-->', '—>'),
    DOWN: glyph('download'),
    COPY: glyph('copy'),
    FILE: glyph('file'),
    PLAY: glyph('play'),
    PAUSE: glyph('pause'),
    RESET: glyph('reset'),
    CODE: glyph('code'),
    FULL: glyph('full'),
    MOVE: glyph('move'),
  }
  return read('orbit.html').replace(/@@([A-Z]+)@@/g, (s, key) => {
    if (data[key] == null) throw Error(key)
    return data[key]
  })
}
fs.writeFileSync('mesh/out/Orbit.html', page(false))
fs.writeFileSync('mesh/out/orbit-web.html', page(true))
