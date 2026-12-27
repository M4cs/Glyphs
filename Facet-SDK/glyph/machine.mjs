import { makeClock } from './playhead.mjs'
import { partition, conditions, any, budget } from './decisions.mjs'
import { Layout } from './layout.mjs'
import { reject } from './parser.mjs'
import { range } from './binary.mjs'

// The entire register file is a fixed length, in-place sequence of invisible
// glyphs. Values are shared between registers, including numeric zero.
export class Machine {
  constructor(env, font) {
    this.env = env
    this.font = font
    this.layout = new Layout()
    this.head = font.allocate()
    this.seed = font.allocate()
    this.num = new Map()
    this.numbers = [...new Set(env.domains.flat())].sort((a, b) => a - b)
    if (this.numbers.length > 4096)
      reject(null, 'More than 4096 distinct integer values across registers')
    for (const n of this.numbers) this.num.set(n, font.allocate())
    this.all = [...this.num.values()]
    this.keys = env.keys.map((k) => this.num.get(k.charCodeAt(0)))
    font.chars.set(env.project.start.charCodeAt(0), this.seed)
    env.keys.forEach((k, i) => font.chars.set(k.charCodeAt(0), this.keys[i]))
    this.n = env.vars.length
    this.depth = 0
    this.setters = new Map()
    this.debug = []
  }
  glyph(n, site) {
    const id = this.num.get(n)
    if (id === undefined) reject(site, 'The value ' + n + ' is outside the register range')
    return id
  }
  slot(i) {
    return i === this.n ? i + 1 : i
  }
  numbersToGlyphs(values) {
    return values.map((n) => this.glyph(n))
  }
  // Code generation for an instruction group. Private lookups can start at
  // any register, so use the shortest span covering all targets and predicates.
  conditional(rows, site) {
    const l = this.layout
    const ops = rows.flatMap((a) => a.ops)
    if (!ops.length) return null
    const lo = Math.min(...ops.map((a) => a.index)),
      hi = Math.max(...ops.map((a) => a.index))
    const depth = 1 + Math.max(...ops.map((a) => a.depth))
    if (depth > 6) reject(site, 'Branches are too deep for the font. Split into phases with a flag.')
    const parts = []
    for (const row of rows) {
      if (!row.ops.length) continue
      const calls = row.ops.map((a) => [a.index - lo, a.id])
      for (const guard of row.when) {
        const tests = new Map(
          [...guard].map(([i, values]) => [this.slot(i), this.numbersToGlyphs(values)]),
        )
        const first = Math.min(lo, ...tests.keys()),
          last = Math.max(hi, ...tests.keys())
        const group = (x, y) =>
          range(y - x, x).map((slot) => tests.get(slot) ?? (slot === this.n ? this.font.end : this.all))
        parts.push(l.rule(group(lo, hi + 1), calls, group(first, lo), group(hi + 1, last + 1)))
      }
    }
    if (!parts.length) return null
    return { index: lo, id: l.add(6, parts), depth }
  }
  setConstant(v, site) {
    if (!this.setters.has(v)) {
      const out = this.glyph(v, site)
      this.setters.set(v, this.layout.single(new Map(this.all.map((g) => [g, out]))))
    }
    return this.setters.get(v)
  }
  assign(s) {
    const { id: index, expr: e } = s,
      env = this.env
    const deps = e.deps.filter((k) => k !== index)
    const target = env.domains[index],
      usesTarget = e.deps.includes(index)
    // A copy or a one-operand transform can have thousands of results.
    // Reuse the destination as a binary decision tree. Setting the first
    // output selects index 0. Setting bit b maps output i -> output i+b.
    // The predicate reads the untouched source, so all writes are safe.
    if (!usesTarget && deps.length === 1 && env.domains[deps[0]].length >= 32) {
      const dep = deps[0]
      const choices = partition(env, e, deps, (state) => e.eval(state))
      if (choices.length >= 32) {
        const ops = [{ index, depth: 1, id: this.setConstant(choices[0].value, s) }]
        for (let bit = 1; bit < choices.length; bit *= 2) {
          const m = new Map()
          for (let i = 0; i < bit && i + bit < choices.length; i++) {
            m.set(this.glyph(choices[i].value, s), this.glyph(choices[i + bit].value, s))
          }
          const yes = choices.flatMap((r, i) => (i & bit ? r.guard.get(dep) : []))
          const op = { index, depth: 1, id: this.layout.single(m) }
          ops.push(this.conditional([{ when: [new Map([[dep, yes]])], ops: [op] }], s))
        }
        return ops
      }
    }
    if (usesTarget) budget(env, e, e.deps)
    const rows = partition(env, e, deps, (state) => {
      if (!usesTarget) return this.setConstant(e.eval(state), e.site)
      const m = new Map()
      for (const v of target) {
        state[index] = v
        const next = e.eval(state)
        if (v !== next) m.set(this.glyph(v), this.glyph(next, e.site))
      }
      return m.size ? this.layout.single(m) : -1
    })
      .filter((r) => r.value >= 0)
      .map((r) => ({ when: [r.guard], ops: [{ index, id: r.value, depth: 1 }] }))
    return rows.length === 1 && !rows[0].when[0].size ? rows[0].ops[0] : this.conditional(rows, s)
  }
  statements(stmts) {
    const out = []
    for (const s of stmts) {
      const prev = this.layout.items.length
      let result
      if (s.k === 'if') {
        const ok = conditions(this.env, s.test)
        if (!ok.length || ok.some((g) => g.size === 0)) {
          out.push(...this.statements(ok.length ? s.yes : s.no))
          continue
        }
        const yes = this.statements(s.yes),
          no = this.statements(s.no)
        if (yes.length)
          result = this.conditional(
            [
              { when: ok, ops: yes },
              { when: any(), ops: no },
            ],
            s,
          )
        else if (no.length)
          result = this.conditional([{ when: conditions(this.env, s.test, false), ops: no }], s)
      } else result = this.assign(s)
      if (result) {
        this.debug.push({ line: s.line, op: s.v, lookups: this.layout.items.length - prev })
        if (Array.isArray(result)) out.push(...result)
        else out.push(result)
      }
    }
    return out
  }
  emit() {
    const l = this.layout,
      env = this.env
    const init = [this.head, ...this.numbersToGlyphs(env.initial), this.font.end]
    l.run(l.multiple(new Map([[this.seed, init]])))
    const axis = env.project.playhead
    const clock = axis ? makeClock(this.font, l, this.head, axis) : null
    const live = clock?.live || this.head
    const file = [live, ...env.vars.map(() => this.all), this.font.end, this.keys]
    const ops = this.statements(env.tick)
    this.depth = 2 + Math.max(1, ...ops.map((o) => o.depth))
    const apply = ops.map((o) => [o.index + 1, o.id])
    const consume = l.consume(this.font.end, this.keys)
    if (clock?.decrement != null) apply.push([0, clock.decrement])
    apply.push([this.n + 1, consume])
    const tick = l.chain(file, apply)
    // HarfBuzz moves back to the leading glyph when a nested lookup shortens
    // the run by one. The lookahead stops matching when no actions remain.
    l.run(l.chain([live], [[0, tick]], [], file.slice(1)))
    if (clock) {
      l.run(clock.reset())
      l.run(l.chain([this.font.end], [[0, consume]], [], [this.keys]))
    }
  }
}
