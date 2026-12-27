import { afterburn } from './drive.mjs'
import { harness } from './routes.mjs'
import { project } from './project.mjs'
import { paths } from './build.mjs'
import { bench } from '../tests/verify.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export const raceOnly =
  afterburn +
  `
tick {
   last = scene
   beat = (beat + 1) % 60
   if (last == 0) { raceStep() }
   if (last == 1 && key=='f') { startRace() beat = 0 scene = 0 }
}
draw {
   raceDraw()
   if (scene == 1) { result(behind,192,154) }
}`
export const raceKeys = {
  w: 'Accelerate',
  a: 'Left',
  s: 'Brake',
  d: 'Right',
  q: 'Drift left',
  e: 'Drift right',
  f: 'Nitro',
  r: 'Recover',
  t: 'Cruise',
}
export function lap(verbose = false) {
  const m = harness(project('Afterburn', raceOnly, '', ['drive'], false))
  const { now, send } = m
  for (let i = 0; i < 600; i++) {
    const s = now()
    if (s.scene) break
    const dest =
      i < 10
        ? 0
        : i < 38
          ? 2
          : i < 62
            ? -6
            : i < 84
              ? -4
              : i < 102
                ? 5
                : i < 125
                  ? 8
                  : i < 170
                    ? -10
                    : i < 204
                      ? 3
                      : i < 238
                        ? -5
                        : i < 286
                          ? 10
                          : 0
    let c = s.lane > dest + 1 ? 'a' : s.lane < dest - 1 ? 'd' : 't'
    if (i >= 273 && i < 284) c = 'w'
    if ([15, 131, 259].includes(i)) c = 'f'
    send(c)
    const t = now()
    if (verbose && (i % 20 === 0 || s.behind !== t.behind || s.bump < t.bump || c === 'f' || t.scene)) {
      const { miles, lane, behind, bend, redGap, blueGap, silverGap, bump } = t
      console.log(i + 1, 'at', miles, lane, bend, [redGap, blueGap, silverGap], behind, bump, c)
    }
  }
  return m
}
export function street() {
  const r = project('Afterburn', raceOnly, lap().text, ['drive'])
  r.keys = raceKeys
  r.rate = 30
  r.genre = 'Night racing'
  r.description = 'Beat three rivals to the finish. Steer with A/D. Press F for nitro and T to cruise.'
  r.tips = [
    'W accelerates and S brakes. Stay off the barriers. Q and E make sharper moves.',
    'R recentres your car and charges nitro in tight bends. F activates nitro on a full gauge.',
    'Each command advances time. F after the finish starts another race.',
  ]
  return r
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const m = lap(true)
  if (process.argv[2] === 'build') {
    assert.equal(m.now().behind, 0, 'Win the race')
    const r = bench(street(), 2, 112)
    paths(r, [
      'a'.repeat(380),
      's'.repeat(360),
      't'.repeat(490),
      'w'.repeat(128),
      'rtqeafdw'.repeat(80),
      m.text + 'f',
    ])
    fs.writeFileSync('dist/Afterburn.txt', r.project.demo)
  }
}
