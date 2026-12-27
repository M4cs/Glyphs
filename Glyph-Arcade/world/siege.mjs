import { crown } from './isle.mjs'
import { project } from './project.mjs'
import { harness } from './routes.mjs'
import { paths } from './build.mjs'
import { bench } from '../tests/verify.mjs'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
export const cityOnly =
  crown +
  `
tick{
   beat = (beat+1)%60
   if (mode >= 4 && key == 'f') { startCity()  timer = 0  beat = 0 }
   else { cityStep() }
}
draw{
   cityDraw()
   if(mode == 4) { rebuild(198,156) }
}`
export const cityKeys = {
  w: 'Up',
  a: 'Left',
  s: 'Down',
  d: 'Right',
  q: 'Salvage',
  e: 'House / mill',
  f: 'Tower / fire',
  r: 'Summon / shield',
  t: 'Wait',
}
export function city() {
  const p = project('Crownfall', cityOnly, '', ['isle'])
  p.demo = 'x' + siege().text
  p.tips = [
    'Move with WASD. E builds a house and E again adds a mill. Each increases your income. F builds a tower and F again upgrades it to triple strength. Q salvages a plot.',
    'Every ten actions earn gold. T advances one step. Aim for at least 7 attack before pressing R to summon the dragon.',
    'During the siege, F fires a volley. It takes twenty steps to recharge. R spends three gold to shield the marked building for fourteen steps. Lose all towers or hearts and the island falls.',
  ]
  p.keys = cityKeys
  p.rate = 30
  p.genre = 'City defense'
  p.description = 'Build a floating town. Raise a dragon with R, then defend your island with F and R.'
  return p
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const p = city()
  const b = bench(p, 2, 160)
  const raid = settlement().text + 'r' + 't'.repeat(20)
  paths(b, [
    raid + 't'.repeat(35),
    raid + 't'.repeat(28) + 'r' + 't'.repeat(6),
    raid + 't'.repeat(241),
    raid + 't'.repeat(241) + 'f',
    'efqswe'.repeat(84),
  ])
  fs.writeFileSync('dist/Crownfall.txt', p.demo)
}

export function settlement(verbose = false) {
  const m = harness(project('Crownfall', cityOnly, '', ['isle'], false))
  const build = (word) => {
    let k = 0
    for (const c of word) {
      if (c === '-') {
        m.skip('t', 5)
        continue
      }
      const s = m.now()
      if ('fe'.includes(c)) {
        const kind = s['plot' + s.tile]
        while (m.now().coins < (c === 'e' ? (kind ? 5 : 3) : kind ? 8 : 6)) m.send('t')
        m.send(c)
        k++
        if (verbose) m.log('raised', s.tile, m.now().power, m.now().yieldK, m.now().coins)
        m.skip('t', k % 4 === 1 ? 8 : 5)
      } else m.send(c)
    }
  }
  build('eededffdeesffaeaea-fsedfdedee')
  if (verbose) m.log('town', m.now())
  return m
}
export function siege(verbose = false, defend = true) {
  const m = settlement(verbose)
  const { send, skip, now } = m
  const phase = m.text.length
  skip('t', 6)
  send('r')
  skip('t', 20)
  if (verbose) m.log('raid', now().power)
  for (let j = 1; j <= 300; j++) {
    const s = now()
    if (s.mode !== 2) break
    let c = 't'
    if (s.beat === 27 && defend && j > 50) c = 'r'
    else if (j >= 10 && !s.shot) c = 'f'
    send(c)
    const b = now()
    if (verbose && (c !== 't' || s.heart !== b.heart))
      m.log(c, b.wyrmHP, 'life', b.heart, 'mark', b.mark, 'ward', b.ward)
  }
  skip('t', 24)
  if (verbose) m.log('exit', now().mode)
  return m
}
