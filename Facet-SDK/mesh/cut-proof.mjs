import fs from 'node:fs'
const line = fs.readFileSync('mesh/out/Slipstream.txt', 'utf8')
// Minimal experiment for skeptics. Only a single run, PLAY and the TTF.
// The default instance runs all commands and leaves the result visible.
const proof = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'self' file:">
<title>Slipstream • One line</title>
<style>
@font-face{font-family:Cut;src:url(SlipstreamCut.ttf)}
*{margin:0}
body{background:#101329;color:#fff2cf}
pre{white-space:pre;overflow:hidden;font:56.25vw/1 Cut;font-kerning:normal;animation:film 32s steps(512,end) .5s infinite both}
@keyframes film{from{font-variation-settings:"PLAY" 0}to{font-variation-settings:"PLAY" 512}}
</style>
<pre translate="no">${line}</pre>
</html>`
fs.writeFileSync('mesh/out/cut-proof.html', proof)
