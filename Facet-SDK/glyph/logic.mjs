import { parse, expand, reject } from './parser.mjs'
import { range, invariant } from './binary.mjs'

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const mod = (x, n) => (n ? ((x % n) + n) % n : 0)
const ops = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => (b ? Math.trunc(a / b) : 0),
  '%': mod,
  '==': (a, b) => +(a === b),
  '!=': (a, b) => +(a !== b),
  '<': (a, b) => +(a < b),
  '<=': (a, b) => +(a <= b),
  '>': (a, b) => +(a > b),
  '>=': (a, b) => +(a >= b),
  '&&': (a, b) => +(!!a && !!b),
  '||': (a, b) => +(!!a || !!b),
  '&': (a, b) => a & b,
  '|': (a, b) => a | b,
  '^': (a, b) => a ^ b,
  '<<': (a, b) => a << b,
  '>>': (a, b) => a >> b,
  min: Math.min,
  max: Math.max,
  abs: Math.abs,
  sign: Math.sign,
  clamp,
  wrap: (v, a, b) => mod(v - a, b - a + 1) + a,
  bit: (a, i) => (a >>> i) & 1,
  near: (a, b, n) => +(Math.abs(a - b) <= n),
  approach: (a, b) => a + Math.sign(b - a),
  inside: (x, a, b) => +(x >= a && x <= b),
  rand: (v, n) => ((Math.imul(v, 1664525) + 1013904223) >>> 8) % Math.max(1, n),
  overlap: (x, y, w, h, X, Y, W, H) => +(x < X + W && x + w > X && y < Y + H && y + h > Y),
}
const arity = {
  min: 2,
  max: 2,
  abs: 1,
  sign: 1,
  clamp: 3,
  wrap: 3,
  bit: 2,
  near: 3,
  approach: 2,
  inside: 3,
  rand: 2,
  overlap: 8,
}
export function nameOf(e) {
  if (!e || !['id', 'str'].includes(e.k)) reject(e, 'Expected an asset name')
  return e.v
}
export function constant(n, site = {}) {
  return { deps: [], eval: () => n, site, op: 'value' }
}
export function calc(site, op, fn, ...parts) {
  const deps = [...new Set(parts.flatMap((p) => p.deps))].sort((a, b) => a - b)
  const evalExpr =
    parts.length === 1
      ? (s) => fn(parts[0].eval(s))
      : parts.length === 2
        ? (s) => fn(parts[0].eval(s), parts[1].eval(s))
        : (s) => fn(...parts.map((p) => p.eval(s)))
  if (!deps.length) {
    const n = evalExpr([])
    if (!Number.isSafeInteger(n)) reject(site, 'The expression is outside the integer range')
    return constant(n, site)
  }
  return { deps, eval: evalExpr, site, op, parts }
}
const vectors = [
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, 0],
]
class TileMap {
  constructor(name, data) {
    const { rows, solid = '', tiles = {}, tw, th } = data
    invariant(
      Array.isArray(rows) &&
        rows.length &&
        rows.every((r) => typeof r === 'string' && r.length === rows[0].length && r.length),
      'Map ' + name + ' needs a nonempty rectangle of text',
    )
    invariant(
      typeof solid === 'string' && Number.isInteger(tw) && tw >= 1 && Number.isInteger(th) && th >= 1,
      'Invalid tile size or wall list for ' + name,
    )
    this.w = rows[0].length
    this.h = rows.length
    this.tiles = tiles
    this.solid = solid
    this.tw = tw
    this.th = th
    this.name = name
    this.cells = rows.join('')
    invariant(this.cells.length <= 4096, 'A tile map can contain up to 4096 cells')
    this.paths = new Map()
    this.adj = range(this.cells.length).map((n) =>
      vectors.map(([dx, dy]) => {
        const x = (n % this.w) + dx,
          y = Math.floor(n / this.w) + dy,
          t = x + y * this.w
        if (x < 0 || y < 0 || x >= this.w || y >= this.h || this.solid.includes(this.cells[t])) return n
        return t
      }),
    )
  }
  next(p, k) {
    return this.adj[p]?.['wasd'.indexOf(String.fromCharCode(k))] ?? p
  }
  tile(p) {
    return this.cells.charCodeAt(p) || 0
  }
  cell(x, y) {
    return x >= 0 && x < this.w && y >= 0 && y < this.h ? x + y * this.w : -1
  }
  dist(p, q) {
    return (
      Math.abs((p % this.w) - (q % this.w)) + Math.abs(Math.floor(p / this.w) - Math.floor(q / this.w))
    )
  }
  chase(p, q) {
    if (p === q || !this.adj[q] || !this.adj[p]) return p
    if (!this.paths.has(q)) {
      const list = [q],
        dist = new Int32Array(this.cells.length).fill(-1)
      dist[q] = 0
      for (const here of list)
        for (const v of this.adj[here])
          if (dist[v] < 0) {
            dist[v] = dist[here] + 1
            list.push(v)
          }
      this.paths.set(q, dist)
    }
    const d = this.paths.get(q)
    for (const t of this.adj[p]) if (d[t] >= 0 && d[t] < d[p]) return t
    return p
  }
}
const gridFns = {
  walk: [2, (m, p, k) => m.next(p, k)],
  chase: [2, (m, p, target) => m.chase(p, target)],
  tile: [1, (m, p) => m.tile(p)],
  cell: [2, (m, x, y) => m.cell(x, y)],
  wall: [
    2,
    (m, x, y) => {
      const t = m.cell(x, y)
      return +(t < 0 || m.solid.includes(m.cells[t]))
    },
  ],
  dist: [2, (m, p, q) => m.dist(p, q)],
  col: [1, (m, p) => p % m.w],
  row: [1, (m, p) => Math.floor(p / m.w)],
  cols: [0, (m) => m.w],
  rows: [0, (m) => m.h],
  find: [1, (m, ch) => m.cells.indexOf(String.fromCharCode(ch))],
}
export class Program {
  constructor(project) {
    invariant(project && typeof project === 'object', 'Choose a .glyph project')
    const { title, width, height, keys, code, start } = project
    invariant(
      typeof title === 'string' && /^[A-Za-z][ A-Za-z0-9_-]{0,46}$/.test(title),
      'The title needs 1–47 letters, numbers, hyphens, underscores or spaces and must start with a letter',
    )
    invariant(
      Number.isInteger(width) &&
        Number.isInteger(height) &&
        width >= 32 &&
        height >= 32 &&
        width <= 960 &&
        height <= 720,
      'Use a 32–960 px wide and 32–720 px tall canvas',
    )
    invariant(
      keys &&
        typeof keys === 'object' &&
        Object.keys(keys).length > 0 &&
        Object.keys(keys).every((k) => /^[a-z]$/.test(k) && typeof keys[k] === 'string'),
      'Keys must be lowercase letters with labels',
    )
    invariant(
      typeof start === 'string' && /^[a-z]$/.test(start) && !(start in keys),
      'The start letter must be a separate lowercase letter',
    )
    invariant(typeof code === 'string' && code.length < 250000, 'The program is missing or too long')
    this.project = project
    this.keys = Object.keys(keys)
    this.maps = new Map(Object.entries(project.maps || {}).map(([k, v]) => [k, new TileMap(k, v)]))
    this.constants = new Map([
      ['true', 1],
      ['false', 0],
    ])
    this.tables = new Map()
    this.vars = []
    this.ids = new Map()
    const tree = parse(code)
    for (const d of tree.consts) {
      if (d.k === 'const') this.constants.set(d.v, this.int(d.rhs))
      else {
        if (d.rhs.k !== 'list' || !d.rhs.a.length) reject(d, 'A table needs a list of numbers')
        this.tables.set(
          d.v,
          d.rhs.a.map((n) => this.int(n)),
        )
      }
    }
    for (const d of tree.vars) {
      const lo = this.int(d.lo),
        hi = this.int(d.hi),
        v = this.int(d.init)
      if (lo > hi || hi - lo > 2047 || Math.max(Math.abs(lo), Math.abs(hi)) > 32767)
        reject(d, 'A variable needs a range of 1–2048 values within ±32767')
      if (v < lo || v > hi) reject(d, 'Initial value of ' + d.v + ' does not fit ' + lo + '..' + hi)
      if (this.vars.length >= 60) reject(d, 'The font has space for at most 60 registers')
      this.ids.set(d.v, this.vars.length)
      this.vars.push({ name: d.v, lo, hi, init: v, domain: range(hi - lo + 1, lo) })
    }
    this.initial = this.vars.map((v) => v.init)
    this.keySlot = this.vars.length
    this.domains = this.vars.map((v) => v.domain).concat([this.keys.map((k) => k.charCodeAt(0))])
    this.ids.set('key', this.keySlot)
    const blocks = expand(tree, (e) => this.int(e))
    const bind = (s) => {
      if (s.k === 'if') {
        return { ...s, test: this.expr(s.pred), yes: s.yes.map(bind), no: s.no.map(bind) }
      }
      if (s.k !== 'set') reject(s, 'Unknown procedure ' + s.v + ' in tick')
      const id = this.ids.get(s.v)
      if (id === undefined || id === this.keySlot) reject(s, 'Unknown or read-only variable ' + s.v)
      const { lo, hi } = this.vars[id]
      const e = this.expr(s.rhs)
      return { ...s, id, expr: calc(s.rhs, 'bound', (n) => clamp(n, lo, hi), e) }
    }
    this.tick = blocks.tick.map(bind)
    this.draw = blocks.draw
  }
  int(e) {
    const r = this.expr(e)
    if (r.deps.length) reject(e, 'Expected a compile-time constant')
    return r.eval([])
  }
  expr(e) {
    if (!e) reject(e, 'Missing expression')
    const { v, k, a } = e
    const read = (n) => this.expr(n)
    if (k === 'num') return constant(v, e)
    if (k === 'str') {
      if (v.length !== 1) reject(e, 'Use one character in a numeric expression')
      return constant(v.charCodeAt(0), e)
    }
    if (k === 'id') {
      if (this.constants.has(v)) return constant(this.constants.get(v), e)
      if (!this.ids.has(v)) reject(e, 'Unknown variable ' + v)
      const i = this.ids.get(v)
      return { site: e, deps: [i], op: 'reg', eval: (s) => s[i] }
    }
    if (k === 'index') {
      const t = this.tables.get(v)
      if (!t) reject(e, 'Unknown table ' + v)
      return calc(e, 'index', (i) => t[clamp(i, 0, t.length - 1)], read(a[0]))
    }
    if (k === 'binary') return calc(e, v, ops[v], ...a.map(read))
    if (k === 'unary')
      return calc(
        e,
        'unary' + v,
        { '!': (i) => +!i, '-': (i) => -i, '~': (i) => ~i, '+': (i) => i }[v],
        read(a[0]),
      )
    if (k === 'ternary') return calc(e, 'select', (t, a, b) => (t ? a : b), ...a.map(read))
    if (k !== 'call') reject(e, 'Expected an integer expression')
    function expect(n) {
      if (a.length !== n) reject(e, v + ' expects ' + n + ' arguments')
    }
    if (v === 'pressed') {
      expect(1)
      if (a[0].k !== 'str' || !a[0].v.length) reject(e, 'pressed needs a quoted string')
      for (const key of a[0].v) if (!this.keys.includes(key)) reject(e, 'Undeclared key ' + key)
      return calc(
        e,
        'pressed',
        (i) => +a[0].v.includes(String.fromCharCode(i)),
        read({ ...e, k: 'id', v: 'key' }),
      )
    }
    if (Object.hasOwn(gridFns, v)) {
      const [n, fn] = gridFns[v]
      expect(n + 1)
      const map = this.maps.get(nameOf(a[0]))
      if (!map) reject(e, 'Unknown map ' + a[0].v)
      return calc(e, v, (...z) => fn(map, ...z), ...a.slice(1).map(read))
    }
    if (!Object.hasOwn(arity, v)) reject(e, 'Unknown function ' + v)
    expect(arity[v])
    return calc(e, v, ops[v], ...a.map(read))
  }
  // This independent interpreter serves only the compiler, debugger and tests.
  step(values, letter, trace = null) {
    invariant(this.keys.includes(letter), 'Unknown command ' + letter)
    const a = [...values, letter.charCodeAt(0)]
    function run(block) {
      for (const s of block) {
        if (s.k === 'if') run(s.test.eval(a) ? s.yes : s.no)
        else {
          const before = a[s.id],
            after = s.expr.eval(a)
          a[s.id] = after
          if (trace) trace.push({ line: s.line, name: s.v, before, after })
        }
      }
    }
    run(this.tick)
    a.pop()
    return a
  }
  play(text) {
    invariant(text.startsWith(this.project.start), 'Expected ' + this.project.start + ' at start')
    let a = this.initial
    for (const k of text.slice(1)) a = this.step(a, k)
    return a
  }
}
