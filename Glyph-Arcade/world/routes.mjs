import { Program } from '../glyph/logic.mjs'
import { project, first } from './project.mjs'
import { grid } from './vault.mjs'
import { pathToFileURL } from 'node:url'
export function harness(p) {
  const env = new Program(p)
  let text = '',
    state = env.initial.slice()
  const trace = []
  const now = () => Object.fromEntries(env.vars.map(({ name }, i) => [name, state[i]]))
  const send = (word) => {
    for (const c of word) {
      state = env.step(state, c)
      text += c
      trace.push(now())
    }
    return now()
  }
  const log = (...v) => console.log(text.length, ...v)
  const skip = (c, n) => {
    if (n < 0) throw Error('Negative length')
    return send(c.repeat(n))
  }
  return {
    log,
    send,
    skip,
    now,
    env,
    trace,
    get text() {
      return text
    },
    get state() {
      return state
    },
  }
}
export function exploreVault(left = false, verbose = false) {
  const m = harness(project('Sun Vault', first, '', [], false))
  const { now, send, skip } = m
  const note = (s) => {
    const r = now()
    if (verbose)
      m.log(s, 'at', grid[r.node], r.yaw, 'armor', r.armor, 'locks', r.locks, 'atk', r.chargeup)
  }
  function turn(n) {
    const d = ((n - now().yaw + 192) % 128) - 64
    if (d) skip(d > 0 ? 'd' : 'a', Math.abs(d))
  }
  function sprint(steps, slow = 1) {
    for (let i = 0; i < steps; i++) {
      send('w')
      if (slow > 0 && i % slow === 0) send('t')
    }
  }
  function fire() {
    if (!now().contact) throw Error('No target at ' + m.text.length)
    for (let i = 0; i < 10; i++) {
      const { error } = now()
      if (Math.abs(error) <= 2) break
      send(error > 0 ? 'd' : 'a')
    }
    const s = now()
    send('f')
    if (now().body === s.body) throw Error('Miss at ' + m.text.length + ' ' + JSON.stringify(now()))
    note('fire')
  }
  const out = left ? 96 : 32,
    home = left ? 32 : 96
  // Push through the first lock, then take the eastern or western gallery.
  send('ttwwtwtwwtwdwt')
  fire()
  send('twtwtw')
  fire()
  send('twttt')
  fire()
  send('tttt')
  turn(0)
  sprint(16 - now().node, 2)
  note('junction')
  turn(out)
  sprint(10, 1)
  note('first turn')
  turn(0)
  sprint(10, 2)
  note('encounter II')
  // Make a point of blocking a blast, then break the second seal.
  fire()
  sprint(5, 2)
  while (now().chargeup < 33) send('t')
  send('r')
  skip('t', 10)
  fire()
  send('ttttt')
  fire()
  send('ttttt')
  turn(0)
  sprint(20 - grid[now().node][1], 2)
  note('gallery exit')
  turn(home)
  sprint(10, 1)
  turn(0)
  note('encounter III')
  sprint(6, 2)
  fire()
  send('twwtwt')
  fire()
  send('wtwtwt')
  fire()
  skip('t', 7)
  turn(0)
  sprint(36 - grid[now().node][1], 3)
  note('exit')
  if (now().scene !== 1) throw Error('Vault traversal failed ' + JSON.stringify(now()))
  return m
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const left of [false, true]) exploreVault(left, true)
}
