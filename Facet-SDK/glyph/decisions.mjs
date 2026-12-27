// Partial evaluation. Only enumerate the operands used in a particular
// expression, never the Cartesian product of a game's registers.
import { reject } from './parser.mjs'
export function budget(env, expr, deps) {
  const size = deps.reduce((n, d) => n * env.domains[d].length, 1)
  if (size > 300000)
    reject(
      expr.site,
      'This expression needs ' +
        size.toLocaleString('en-US') +
        ' local cases. Factor it into smaller assignments or narrower ranges.',
    )
  env.work = (env.work || 0) + size
  if (env.work > 8000000)
    reject(expr.site, 'This project needs too many local cases. Split the largest expressions.')
  return size
}
// Identical result subtrees are interned. For example, a collision check that
// depends on two coordinates becomes rows of coordinate ranges.
export function partition(env, expr, keys, leaf) {
  budget(env, expr, keys)
  const scratch = env.initial.slice(),
    intern = new Map()
  let count = 0
  function tree(i) {
    if (i === keys.length) {
      const value = leaf(scratch)
      if (!Number.isSafeInteger(value)) reject(expr.site, 'Expected an integer result, found ' + value)
      if (!intern.has(value)) intern.set(value, { id: count++, value })
      return intern.get(value)
    }
    const k = keys[i],
      groups = new Map()
    for (const v of env.domains[k]) {
      scratch[k] = v
      const t = tree(i + 1)
      if (!groups.has(t)) groups.set(t, [])
      groups.get(t).push(v)
    }
    if (groups.size === 1) return groups.keys().next().value
    const id = k + '|' + Array.from(groups, ([t, values]) => t.id + ':' + values.join(',')).join('|')
    if (!intern.has(id)) intern.set(id, { id: count++, k, groups })
    return intern.get(id)
  }
  const rows = []
  function walk(node, guard) {
    if (!node.groups) {
      if (rows.length > 7000) reject(expr.site, 'Too many branches. Split this expression.')
      rows.push({ guard, value: node.value })
      return
    }
    for (const [next, values] of node.groups) walk(next, new Map(guard).set(node.k, values))
  }
  walk(tree(0), new Map())
  return rows
}
export const any = () => [new Map()]
export function intersect(a, b, site) {
  if (a.length * b.length > 12000) reject(site, 'Too many overlapping conditions. Use a temporary flag.')
  const out = []
  for (const g of a)
    for (const h of b) {
      const m = new Map(g)
      let ok = true
      for (const [k, v] of h) {
        if (m.has(k)) {
          const has = new Set(v),
            part = m.get(k).filter((n) => has.has(n))
          if (!part.length) {
            ok = false
            break
          }
          m.set(k, part)
        } else m.set(k, v)
      }
      if (ok) out.push(m)
    }
  return out
}
export function conditions(env, expr, truth = true) {
  if (expr.op === 'unary!') return conditions(env, expr.parts[0], !truth)
  if (expr.op === '&&' || expr.op === '||') {
    const a = conditions(env, expr.parts[0], truth),
      b = conditions(env, expr.parts[1], truth)
    if ((expr.op === '&&') === truth) return intersect(a, b, expr.site)
    if (a.some((g) => !g.size) || b.some((g) => !g.size)) return any()
    return a.concat(b)
  }
  return partition(env, expr, expr.deps, (s) => +(!!expr.eval(s) === truth))
    .filter((r) => r.value)
    .map((r) => r.guard)
}
export function fits(guard, state) {
  for (const [slot, items] of guard) if (!items.includes(state[slot])) return false
  return true
}
