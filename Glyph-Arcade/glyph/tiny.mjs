// An intentionally small example to read with View Source. The only asset
// is the TrueType file in the same directory. No embedded or remote data.
import { filename, escape } from './plain.mjs'
import { invariant } from './binary.mjs'
export function tinyHTML(p, fontName = filename(p) + '.ttf') {
  const { demo, width, height, playhead } = p
  invariant(
    Number.isInteger(width) &&
      Number.isInteger(height) &&
      width >= 32 &&
      width <= 960 &&
      height >= 32 &&
      height <= 720,
    'Use a valid screen size',
  )
  invariant(
    Number.isInteger(playhead) &&
      playhead >= demo?.length &&
      playhead <= 8192 &&
      demo.length > 1 &&
      demo[0] === p.start &&
      /^[a-z]+$/.test(demo) &&
      [...demo.slice(1)].every((k) => Object.hasOwn(p.keys, k)),
    'Record a run and build a PLAY axis before exporting a tiny page',
  )
  invariant(
    /^[a-z0-9_-][a-z0-9._ -]*\.ttf$/i.test(fontName),
    'Choose a simple .ttf filename for the tiny page',
  )
  const n = demo.length - 1,
    rate = Math.min(60, Math.max(1, Number(p.rate) || 6))
  const bitmap = p.bitmap || Object.keys(p.images || {}).length > 0
  const scale = bitmap ? 1 : Math.max(1, Math.min(Math.floor(768 / width), Math.floor(560 / height)))
  const w = width * scale,
    h = height * scale
  const room = demo.length * 12 * 23 > w * h || w < 430
  return `<!doctype html>
<meta charset="utf-8">
<title>${escape(p.title)}</title>
<style>
@font-face { font-family: Game; src: url(${encodeURIComponent(fontName)}) }
body { background:#171715; color:linen; width:${Math.max(460, w)}px; margin:60px auto; font:18px system-ui }
input { margin-left:24px; accent-color:coral }
pre {
  margin:20px 0; height:${h}px; overflow:hidden;
  font:${h}px/1 Game;
  animation: play ${+(n / rate).toFixed(6)}s steps(${n}) both paused;
}
@keyframes play {
  from { font-variation-settings:"PLAY" 0 }
  to   { font-variation-settings:"PLAY" ${n} }
}
#play:checked ~ pre { animation-play-state:running }
#raw:checked ~ pre { ${room ? 'height:auto; ' : ''}font:19px/1.2 monospace; white-space:pre-wrap; overflow-wrap:anywhere }
pre:focus { animation:none }
</style>
<b>${escape(p.title)}.ttf</b><input id="play" type="checkbox"><label for="play">Play</label>
<input id="raw" type="checkbox"><label for="raw">Letters</label>
<pre contenteditable="plaintext-only" spellcheck="false">${demo}</pre>
`
}
