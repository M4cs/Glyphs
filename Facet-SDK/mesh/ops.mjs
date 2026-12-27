// The basic execution unit is a sequence of invisible numeric glyphs.
// One root program applies to every row in the shaped text. All lookups
// below are part of GSUB. None of this module runs in the text player.
import { Bytes, invariant, range } from '../glyph/binary.mjs'
import { Layout } from '../glyph/layout.mjs'
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const round = (n) => (n < 0 ? -Math.round(-n) : Math.round(n))
export const seq = (lo, hi) => range(hi - lo + 1, lo)

// OpenType ContextSubst format 2. Tag one number as the selector.
// Unmarked values all have class 0, so dispatch to the operation for
// that number can use an indexed lookup, even across other registers.
export function indexed(layout, first, children, distance) {
  const b = new Bytes()
  const n = children.length
  invariant(distance >= 1 && distance < 64, 'The destination must follow the selector')
  b.u16(2)
  const cov = b.ref16(),
    classes = b.ref16()
  b.u16(n + 1).u16(0)
  const refs = children.map(() => b.ref16())
  const shared = new Map()
  children.forEach((id, i) => {
    if (id == null) return
    if (!shared.has(id)) {
      shared.set(id, b.length)
      b.words([1, 4, distance + 1, 1])
        .zero(2 * distance)
        .words([distance, id])
    }
    b.set16(refs[i], shared.get(id))
  })
  b.set16(classes, b.length).words([1, first, n]).words(range(n, 1))
  b.set16(cov, b.length).words([2, 1, first, first + n - 1, 0])
  return b.finish()
}

// Collapse known padding. Retaining a single marker gives subsequent passes
// an unambiguous start of row. This uses only nonempty, legal substitutions.
export function pack(layout, key, tail, out) {
  const b = new Bytes()
  b.words([1, 0, 1, 8, 1, 4, out, 1 + tail.length, ...tail])
  b.set16(2, b.length).words([1, 1, key])
  return layout.add(4, [b.finish()])
}
export class Device {
  constructor(f, layout = new Layout(), amplitude = 512) {
    this.f = f
    this.l = layout
    this.min = -amplitude
    this.max = amplitude - 1
    this.values = range(amplitude * 2, this.min)
    this.r = this.values.map(() => f.allocate())
    this.t = this.values.map(() => f.allocate())
    this.one = (fn, lo = this.min, hi = this.max) =>
      this.l.single(new Map(seq(lo, hi).map((v) => [this.g(v), this.g(fn(v))])))
    this.tag = layout.single(new Map(this.r.map((g, i) => [g, this.t[i]])))
    this.restore = layout.single(new Map(this.t.map((g, i) => [g, this.r[i]])))
    this.toDrop = f.allocate()
    this.drop = layout.single(new Map(this.r.map((g) => [g, this.toDrop])))
    this.cache = new Map()
    this.unary = new Map()
    this.calls = new Map()
    this.add = this.arithmetic('add', this.min, this.max, (b, a) => a + b)
    this.mul = this.arithmetic('mul', -128, 128, (b, a) => round((a * b) / 128))
  }
  g(v) {
    invariant(
      Number.isInteger(v) && v >= this.min && v <= this.max,
      'Number ' + v + ' is outside shader range',
    )
    return this.r[v - this.min]
  }
  // The second operand is the destination. Build one single substitution
  // per selector. Add and copy can share the same offset maps.
  arithmetic(name, lo, hi, fn, x0 = this.min, x1 = this.max) {
    return this.operator(name, lo, hi, (b) => {
      let keys = seq(x0, x1)
      if (name === 'add') {
        // A shift over a contiguous inner range fits a format 1 subtable.
        keys = seq(Math.max(x0, this.min - b), Math.min(x1, this.max - b))
      }
      return new Map(
        keys.map((a) => {
          const k = fn(b, a)
          invariant(Number.isFinite(k), name + ' has an invalid cell')
          return [this.g(a), this.g(clamp(k, this.min, this.max))]
        }),
      )
    })
  }
  operator(name, lo, hi, make) {
    const layout = this.l
    if (this.cache.has(name)) return this.cache.get(name)
    const o = { name, lo, hi, make, children: null, memo: new Map() }
    this.cache.set(name, o)
    return o
  }
  action(o, distance) {
    if (o.memo.has(distance)) return o.memo.get(distance)
    const l = this.l
    if (!o.children) o.children = seq(o.lo, o.hi).map((v) => l.single(o.make(v)))
    const pieces = []
    const budget = Math.max(1, Math.floor(61000 / (24 + distance * 2)))
    for (let i = 0; i < o.children.length; i += budget) {
      const first = this.t[o.lo + i - this.min]
      pieces.push(indexed(l, first, o.children.slice(i, i + budget), distance))
    }
    const id = l.add(5, pieces)
    o.memo.set(distance, id)
    return id
  }
  fn(name, fn, lo = this.min, hi = this.max) {
    if (!this.unary.has(name)) this.unary.set(name, this.one(fn, lo, hi))
    return this.unary.get(name)
  }
  rows(start, n, tail = []) {
    return new Kernel(this, [start, ...Array(n).fill(this.r), ...tail])
  }
  collapse(key, n, out = key) {
    this.l.run(pack(this.l, key, Array(n).fill(this.toDrop), out))
  }
}
export class Kernel {
  constructor(d, pattern) {
    invariant(pattern.length <= 64, 'Shader row too large: ' + pattern.length)
    this.d = d
    this.l = d.l
    this.pattern = pattern
    this.ops = []
  }
  run(i, id) {
    this.ops.push([i, id])
    return this
  }
  op(o, src, dst) {
    this.run(src, this.d.tag)
    this.run(src, this.d.action(o, dst - src))
    this.run(src, this.d.restore)
    return this
  }
  group(src, items) {
    this.run(src, this.d.tag)
    for (const [o, dst] of items) this.run(src, this.d.action(o, dst - src))
    this.run(src, this.d.restore)
    return this
  }
  add(a, b) {
    return this.op(this.d.add, a, b)
  }
  mul(a, b) {
    return this.op(this.d.mul, a, b)
  }
  neg(i) {
    return this.run(
      i,
      this.d.fn('neg', (v) => (-v === -this.d.min ? this.d.max : -v)),
    )
  }
  clear(i) {
    return this.run(
      i,
      this.d.fn('zero', () => 0),
    )
  }
  drop(...indices) {
    for (const i of indices) this.run(i, this.d.drop)
    return this
  }
  finish(root = true) {
    if (!this.ops.length) return null
    const id = this.l.chain(this.pattern, this.ops)
    if (root) this.l.run(id)
    return id
  }
}

export function shorten(k, removed, newHead) {
  const old = k.pattern[0],
    d = k.d
  k.drop(...range(removed, 1))
  k.finish()
  d.collapse(old, removed, newHead)
  return newHead
}

export function condition(k, guard, ops) {
  const l = k.l
  const pattern = k.pattern.map((r, i) => (guard.has(i) ? guard.get(i) : r))
  const id = l.chain(pattern, ops)
  k.run(0, id)
}
