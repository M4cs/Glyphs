// Static social cover, set with the same TrueType game and the three
// exact prefixes of the replay used by the public player.
import { wordmark } from './brand.mjs'
import fs from 'node:fs'
const p = JSON.parse(fs.readFileSync('cache/catalog.json'))[0]
const h = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Recursor II · Share card</title><style>
@font-face{font-family:S;src:url(../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2);font-weight:300 700}
@font-face{font-family:M;src:url(../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2);font-weight:500}
@font-face{font-family:Recursor;src:url(../RecursorII.ttf)}
*{box-sizing:border-box}
body{width:1200px;height:630px;background:#f8f6ef;color:#191916;margin:0;padding:35px 48px 0;overflow:hidden;font:700 34px/1.15 S}
nav,.wordmark,footer{display:flex;align-items:center}
.symbol{width:44px;height:44px;color:#ff5628}
.wordmark{letter-spacing:-.067em;gap:10px}
small,footer{font:500 19px/1 M;letter-spacing:.045em}
small{margin-left:auto}
h1{font-size:113px;letter-spacing:-.077em;margin:27px 0 29px -4px;line-height:1.05}
b{color:#ff5628}
main{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
figure{margin:0;height:270px;overflow:hidden;border:3px solid #191916;border-radius:14px;position:relative;background:#191916;box-shadow:0 4px 0 #191916}
figcaption{position:absolute;bottom:0;height:57px;display:flex;align-items:center;gap:12px;color:white;letter-spacing:-.04em;font:700 24px/1 S;padding:0 16px}
figcaption span{font:500 18px/1 M;color:#ff815b}
figure div{position:absolute;top:101px;left:50%;height:432px;width:768px;white-space:pre;font:normal 432px/1 Recursor;overflow:hidden;transform:translate(-50%,-50%) scale(.46875);font-kerning:normal;letter-spacing:0;font-feature-settings:"rlig" 1,"kern" 1}
footer{margin:35px 0 0;gap:16px;letter-spacing:0;line-height:25px}
footer div{flex:1;white-space:nowrap;overflow:hidden;color:#626057;mask-image:linear-gradient(to right,black 0%,black 91%,transparent 100%)}
footer b{line-height:25px;border-right:3px solid #ff5628;height:25px}
footer span{text-transform:uppercase;font-size:18px;letter-spacing:.03em}
</style></head>
<body><nav>${wordmark}<small>BY MAX BRIDGLAND</small></nav>
<h1>Three games. <b>One font.</b></h1>
<main>${[17, 451, 963].map((n, i) => '<figure><div>' + p.demo.slice(0, n) + '</div><figcaption><span>0' + (i + 1) + '</span>' + p.chapters[i * 2].name + '</figcaption></figure>').join('')}</main>
<footer><span>Recursor II.ttf</span><b></b><div>${p.demo.slice(0, 123)}</div></footer>
</body></html>`
fs.writeFileSync('cache/covers/social.html', h)
