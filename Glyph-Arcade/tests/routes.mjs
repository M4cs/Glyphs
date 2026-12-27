import { Program } from '../glyph/logic.mjs'
import { dungeon } from '../games/dungeon.mjs'
import { brook } from '../games/brook.mjs'
export function bunny(p) {
  const env = new Program(p)
  const seen = new Set(),
    Q = [['x', env.initial]]
  for (const [path, s] of Q) {
    if (s[5]) return path
    for (const k of env.keys) {
      const t = env.step(s, k)
      const key = t.slice(0, 4).join()
      if (!seen.has(key)) {
        Q.push([path + k, t])
        seen.add(key)
      }
    }
  }
  throw Error('Unreachable')
}
export function dungeonRoute(p, verbose = false) {
  const env = new Program(p)
  let seq = p.start,
    s = env.initial
  const read = (v, n) => v[env.ids.get(n)]
  const check = (n) => read(s, n)
  function doKeys(keys) {
    for (const k of keys) {
      seq += k
      s = env.step(s, k)
    }
    if (verbose)
      console.log(
        keys,
        '→',
        check('floor'),
        check('mode'),
        '@',
        check('hero'),
        'hp',
        check('hp'),
        'AU',
        check('gold'),
        'charge',
        check('charge'),
        'kills',
        check('kills'),
        'blade',
        check('blade'),
      )
    if (check('mode') === 3) throw Error('Died')
  }
  const go = (goal) => {
    const map = env.maps.get('keep' + check('floor'))
    const dist = new Map([[goal, 0]])
    for (const [i, d] of dist) for (const j of map.adj[i]) if (!dist.has(j)) dist.set(j, d + 1)
    if (!dist.has(check('hero'))) throw Error('No path')
    let beam = [['', s]]
    const val = (a, route) =>
      read(a, 'hp') * 0.65 +
      read(a, 'charge') * 0.25 +
      read(a, 'flasks') * 3.4 +
      read(a, 'kills') * 5 -
      read(a, 'lifeA') * 0.32 -
      read(a, 'lifeB') * 0.32 +
      read(a, 'looted') * 4 +
      read(a, 'seal') * 4 -
      dist.get(read(a, 'hero')) * 1.8 -
      route.length * 0.66 +
      (goal === 7 && read(a, 'mode') === 1 ? 7 : 0)
    let best = -Infinity,
      found = null
    const limit = dist.get(check('hero')) + 12
    for (let d = 0; d < limit && beam.length; d++) {
      const next = new Map()
      for (const [r, a] of beam) {
        for (const k of 'wasdrefq') {
          const b = env.step(a, k),
            route = r + k
          if (read(b, 'hp') < 1) continue
          const score = val(b, route)
          if (read(b, 'hero') === goal) {
            if (score > best) {
              found = route
              best = score
            }
            continue
          }
          if (read(b, 'mode') !== 0) continue
          const hash = [...b.slice(0, 11), b[13], b[17], b[18], b[19]].join()
          if (!next.has(hash)) next.set(hash, [route, b, score])
        }
      }
      beam = [...next.values()].sort((a, b) => b[2] - a[2]).slice(0, 55)
    }
    if (!found) throw Error('Could not reach ' + goal + ' after ' + seq)
    doKeys(found)
  }
  for (let i = 0; i < 4; i++) {
    const g = check('right'),
      k = check('left')
    go(g)
    go(k)
    if (i === 0) doKeys('ii')
    go(7)
    if (check('mode') !== 1) throw Error('No camp')
    while (check('gold') >= 2 && check('blade') < 5) doKeys('f')
    while (check('gold') && check('hp') < 10) doKeys('r')
    while (check('gold') && check('flasks') < 4) doKeys('q')
    doKeys('e')
  }
  let beam = [['', s]],
    top = -Infinity,
    path = null
  for (let i = 0; i < 25; i++) {
    const next = new Map()
    for (const [r, a] of beam)
      for (const k of 'waderfq') {
        const b = env.step(a, k),
          route = r + k
        const hp = read(b, 'hp'),
          rem = read(b, 'dragon'),
          power = read(b, 'charge')
        if (!hp) continue
        const pos = read(b, 'hero'),
          dist = Math.floor(pos / 15) + Math.abs((pos % 15) - 7)
        const value =
          hp * 0.8 +
          read(b, 'flasks') * 3 -
          rem * 2 -
          (rem ? dist * 1.1 + 0 : 0) -
          route.length * 0.78 +
          (rem ? power * 0.3 : 0)
        if (!rem) {
          if (value > top) {
            path = route
            top = value
          }
        } else next.set([hp, rem, power, pos, read(b, 'flasks')].join(), [route, b, value])
      }
    beam = [...next.values()].sort((a, b) => b[2] - a[2]).slice(0, 200)
  }
  if (path) doKeys(path)
  if (check('mode') !== 2) throw Error('No victory ' + seq)
  return seq
}
if (process.argv[1]?.endsWith('routes.mjs')) {
  console.log('Bramble', bunny(brook))
  console.log('Dungeon', dungeonRoute(dungeon, true))
}
