import { random } from './artkit.mjs'
const W = 15,
  H = 7
function connected(board) {
  const found = new Set([97])
  for (const p of found)
    for (const n of [p + 1, p - 1, p + W, p - W]) {
      if (n >= 0 && n < W * H && board[n] !== '#' && Math.abs((n % W) - (p % W)) <= 1) found.add(n)
    }
  return found.size === board.filter((c) => c !== '#').length
}
export function generateRuins(seed, floor) {
  const pick = random((seed + 13) * 797 + floor * 673)
  const list = Array(W * H).fill('-')
  const side = floor % 2 === 0 ? 1 : 13,
    other = 14 - side
  const item = side + W * pick(1, 2),
    gold = other + W * pick(1, 3)
  const camp = 11 + W * 4,
    shade = 4 + W * 2
  const positions = { 7: 'E', 97: 'P', [item]: 'K', [gold]: 'C', [camp]: 'M', [shade]: 'G' }
  const safe = new Set([...Object.keys(positions).map(Number), 22, 82, 96, 98, 6, 8, 0, 14])
  for (let tries = 0, n = 0; tries < 200 && n < 20 + floor * 2; tries++) {
    const p = pick(1, 103)
    if (list[p] !== '-' || safe.has(p)) continue
    list[p] = '#'
    if (connected(list)) n++
    else list[p] = '-'
  }
  for (let n = 0; n < 4 + floor; n++) {
    const cells = list.map((v, p) => (v === '-' && !safe.has(p) ? p : -1)).filter((p) => p >= 0)
    if (cells.length) list[cells[pick(0, cells.length - 1)]] = '^'
  }
  list.forEach((c, p) => {
    if (c === '-' && pick(0, 5) === 0) list[p] = '+'
  })
  for (const [k, v] of Object.entries(positions)) list[+k] = v
  return Array.from({ length: H }, (_, i) => list.slice(i * W, i * W + W).join(''))
}
export function remix(project, seed) {
  const copy = structuredClone(project)
  for (let i = 0; i < 4; i++) copy.maps['keep' + i].rows = generateRuins(seed, i)
  copy.demo = copy.start
  copy.seed = seed
  return copy
}
