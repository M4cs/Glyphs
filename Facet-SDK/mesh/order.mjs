import { pack, Kernel, shorten } from './ops.mjs'
import { range } from '../glyph/binary.mjs'

// Odd-even transposition sorting. A pass compares disjoint adjacent records.
// When the left face is nearer than its neighbour, its data is moved to the
// other side by expansion, register copies, then one ligature contraction.
export function painter(c, record, passes = 0) {
  const { f, d, l } = c,
    { start: A, length: n, end: E } = record
  const row = [A, ...Array(n).fill(d.r), E]
  if (passes > 0) {
    const trigger = f.allocate(),
      blank = f.allocate(),
      remove = f.allocate()
    const s = row.length
    const flag = l.chain([E], [[0, l.single(new Map([[E, trigger]]))]], [d.r.slice(1 - d.min)])
    const pair = new Kernel(d, [...row, ...row])
    // Farther first. Keep the source order at equal depth.
    pair
      .neg(n)
      .add(n, n + s)
      .neg(n)
      .run(s * 2 - 1, flag)
      .add(n, n + s)
    const left = l.rule(pair.pattern, pair.ops)
    const right = l.rule(pair.pattern, pair.ops, [[E, trigger]])
    const zeros = Array(n).fill(d.g(0))
    const grow = l.multiple(new Map([[trigger, [E, blank, ...zeros, E]]]))
    const t = new Kernel(d, [...row, ...row, blank, ...zeros, E])
    for (let i = 1; i <= n; i++) t.add(i, 2 * s + i)
    t.drop(...range(n, 1))
    t.run(0, l.single(new Map([[A, remove]]))).run(s - 1, l.single(new Map([[E, d.toDrop]])))
    t.run(2 * s, l.single(new Map([[blank, A]])))
    const shift = t.finish(false)
    const join = pack(l, remove, [...Array(s - 1).fill(d.toDrop), A], A)
    for (let i = 0; i < passes; i++) {
      l.run(l.add(6, [i % 2 ? right : left]))
      for (const id of [grow, shift, join]) {
        const op = l.items[id]
        l.run(l.add(op.type, op.parts))
      }
    }
  }
  return record
}
export function stripDepth(c, record) {
  const { d, l } = c
  const k = d.rows(record.start, record.length, [record.end])
  k.drop(record.length).finish()
  l.run(pack(l, d.toDrop, [record.end], record.end))
  return { ...record, length: record.length - 1 }
}
