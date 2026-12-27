import { brand, wordmark, cursor } from '../studio/brand.mjs'
import { proof } from '../studio/proof.mjs'
// The web player and the offline film render the same DOM and text.
export function projection(body, path, face) {
  const doc = body.ownerDocument
  const clamp = (t) => Math.min(1, Math.max(0, t))
  function ease(t) {
    t = clamp(t)
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }
  const out = (t) => 1 - (1 - clamp(t)) ** 4
  body.innerHTML = `<div id="editor"></div>${cursor}<div id="tap"></div>
<div id="end">
 <div class="topline">${wordmark}<span>BY MAX BRIDGLAND</span></div>
 <div class="title"><span>That was</span> <em>a font.</em></div>
 <div class="endnote"><b>1,141 characters</b><span class="plus">+</span><b>1 TrueType file</b><span class="plus">=</span><b>3 playable games</b></div>
 <div class="bottomline"><span>PLAY THE TRAILER</span><div class="wave"></div><span>BUILD YOUR OWN</span></div>
</div>`
  const $ = (s) => body.querySelector(s)
  const host = $('#editor'),
    mouse = $('#mouse'),
    tap = $('#tap'),
    end = $('#end')
  const p = proof(host, {
    project: { title: 'Recursor II', width: 768, height: 432 },
    face,
    history: path,
  })
  const box = p.screen
  const options = [$('.pr-switch'), $('.pr-original'), $('.pr-mono')]
  const hint = $('.pr-hint'),
    hold = $('.pr-hold')
  const bounds = (el) => {
    const r = body.getBoundingClientRect(),
      k = r.width / 1920 || 1
    const a = el.getBoundingClientRect()
    return {
      left: (a.left - r.left) / k,
      top: (a.top - r.top) / k,
      right: (a.right - r.left) / k,
      bottom: (a.bottom - r.top) / k,
    }
  }
  const target = (el, dx = 0, dy = 0) => {
    const b = bounds(el)
    return [(b.left + b.right) * 0.5 + dx, (b.top + b.bottom) * 0.5 + dy]
  }
  // Each position is a real menu target, in a 1920 by 1080 viewport.
  p.showList(true)
  const pick = target(options[0], 102, 9),
    mono = target(options[2], 65, 2),
    font = target(options[1], 68, 3)
  p.showList(false)
  const waypoints = [
    [38.45, 1978, 1009],
    [39.53, ...pick],
    [39.82, ...pick],
    [40.32, ...mono],
    [40.56, ...mono],
    [41.2, 1454, 782],
    [41.56, 1468, 786],
    [42.7, 1391, 831],
    [43.23, ...pick],
    [43.48, ...pick],
    [43.87, ...font],
    [44.08, ...font],
    [44.75, 1910, 1160],
  ]
  function at(t) {
    for (let i = 1; i < waypoints.length; i++)
      if (t <= waypoints[i][0]) {
        const [a, x, y] = waypoints[i - 1],
          [b, j, k] = waypoints[i],
          v = ease((t - a) / (b - a))
        return [x + v * (j - x), y + v * (k - y)]
      }
    return [1930, 1170]
  }
  function frame(f) {
    const t = f / 60
    // During gameplay the line never changes. A variable-font coordinate
    // limits the number of commands the font consumes before drawing.
    const move = Math.min(path.length - 1, Math.floor(f / 2))
    box.style.fontVariationSettings = t < 38 ? '"PLAY" ' + move : 'normal'
    let h = path
    if (t >= 44.75 && t < 45.68) h += 'e'
    if (h !== box.textContent) p.setText(h)
    const raw = t >= 40.45 && t < 43.98
    const opened = (t >= 39.72 && t < 40.45) || (t >= 43.4 && t < 43.98)
    if (t < 38) {
      if (p.raw) p.setFace(false)
      p.showList(false)
    } else {
      if (p.raw !== raw) p.setFace(raw)
      p.showList(opened)
      hint.textContent = raw
        ? '1,141 letters. Three entire games.'
        : t < 44.65
          ? 'Change the font'
          : 'Type to play'
      hold.textContent =
        t < 44.65 ? 'Same text' : t < 45.68 ? '[ E ]     ENTER THE SCREEN' : '[ BACKSPACE ]     UNDO'
    }
    const amount = ease((t - 38) / 1.32)
    body.classList.toggle('pure', t < 38.001)
    host.style.transform = 'translateY(' + -21 * (1 - amount) + 'px) scale(' + (5 - amount * 2) / 3 + ')'
    const [x, y] = at(t)
    mouse.style.display = t < 38.45 || t > 44.8 ? 'none' : 'block'
    mouse.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    const hIndex = opened ? (t < 40.45 ? 2 : 1) : 0
    options.forEach((el, i) => {
      if (!hIndex || i !== hIndex) {
        el.classList.remove('pr-over')
        return
      }
      const b = bounds(el)
      el.classList.toggle(
        'pr-over',
        i === hIndex && x > b.left && x < b.right && y > b.top && y < b.bottom,
      )
    })
    let click = [39.72, 40.45, 43.4, 43.98].find((v) => t >= v && t < v + 0.28)
    tap.style.display = click ? 'block' : 'none'
    if (click) {
      const d = (t - click) / 0.28
      const [, a, b] = [0, ...at(click)]
      tap.style.transform =
        'translate(' + (a - 34) + 'px,' + (b - 34) + 'px) scale(' + (0.3 + 0.9 * out(d)) + ')'
      tap.style.opacity = 1 - d
    }
    const q = out((t - 46.03) / 0.31)
    end.style.transform = 'translateY(' + (1 - q) * 1080 + 'px)'
    for (const [i, el] of [...end.children].entries()) {
      const r = out((t - 46.1 - i * 0.105) / 0.55)
      el.style.transform = 'translateY(' + (1 - r) * 85 + 'px)'
      el.style.opacity = r
    }
    const word = $('.title em')
    word.style.opacity = out((t - 46.67) / 0.25)
    const wipe = out((t - 46.72) / 0.47)
    $('.endnote').style.clipPath = 'inset(0 ' + (1 - wipe) * 100 + '% 0 0)'
    return { t, raw, n: box.textContent.length, at: move }
  }
  frame(0)
  return {
    frame,
    proof: p,
    ready: Promise.all([
      doc.fonts.load('432px ' + face, 'x'),
      doc.fonts.load('500 32px "IBM Plex Mono"'),
      doc.fonts.load('700 52px "Space Grotesk"'),
    ])
      .then(() => doc.fonts.ready)
      .then(() => true),
  }
}
