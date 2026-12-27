// Grammar for the game language. No JavaScript from the cartridge is evaluated.
export class Diagnostic extends Error {
  constructor(site, reason) {
    super(site?.line ? 'Line ' + site.line + ', column ' + site.col + ' — ' + reason : reason)
    this.line = site?.line
    this.col = site?.col
    this.reason = reason
  }
}
export function reject(site, message) {
  throw new Diagnostic(site, message)
}
function tokens(code) {
  const out = []
  let line = 1,
    col = 1,
    p = 0
  const re =
    /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|0x[\da-fA-F]+|\d+|[A-Za-z_]\w*|\.\.|==|!=|<=|>=|<<|>>|&&|\|\||\+=|-=|\*=|\/=|%=|\^=|&=|\|=|[{}[\]():,;+*%<>=~!^&|?\/-]/y
  while (p < code.length) {
    re.lastIndex = p
    const hit = re.exec(code)
    if (!hit) reject({ line, col }, 'Unexpected character ' + JSON.stringify(code[p]))
    const word = hit[0],
      s = { line, col }
    if (!/^\s|^\/\/|^\/\*/.test(word)) {
      if (/^["']/.test(word))
        out.push({
          ...s,
          k: 'str',
          v: word.slice(1, -1).replace(/\\(.)/g, (m, x) => (x === 'n' ? '\n' : x)),
        })
      else if (/^\d/.test(word)) {
        if (!Number.isSafeInteger(Number(word))) reject(s, 'Integer is out of range')
        out.push({ ...s, k: 'num', v: Number(word) })
      } else out.push({ ...s, k: /^\w/.test(word) ? 'id' : 'op', v: word })
    }
    const lines = word.split('\n')
    line += lines.length - 1
    col = lines.length > 1 ? 1 + lines.at(-1).length : col + word.length
    p += word.length
    if (out.length > 50000) reject(s, 'Program exceeds 50,000 tokens')
  }
  out.push({ k: 'eof', v: '<end>', line, col })
  return out
}
const priority = new Map(
  ['||', '&&', '|', '^', '&', '== !=', '< <= > >=', '<< >>', '+ -', '* / %'].flatMap((ops, i) =>
    ops.split(' ').map((s) => [s, i + 1]),
  ),
)
const assigns = ['=', '+=', '-=', '*=', '/=', '%=', '^=', '&=', '|=']
export function parse(code) {
  const src = tokens(code)
  let i = 0
  const peek = () => src[i],
    pop = () => src[i++]
  const is = (s) => peek().v === s && peek().k !== 'str'
  function accept(s) {
    if (is(s)) {
      pop()
      return true
    }
    return false
  }
  function need(s) {
    if (!accept(s)) reject(peek(), 'Expected ' + s + ' here, found ' + peek().v)
  }
  function id() {
    if (peek().k !== 'id') reject(peek(), 'Expected a name')
    return pop()
  }
  function list(end, fn) {
    const items = []
    if (!is(end))
      do {
        items.push(fn())
      } while (accept(',') && !is(end))
    need(end)
    return items
  }
  function value() {
    const t = peek()
    if (accept('(')) {
      const e = expr()
      need(')')
      return e
    }
    if (accept('[')) return { ...t, k: 'list', a: list(']', () => expr()) }
    if (t.k === 'op' && ['!', '~', '-', '+'].includes(t.v)) return { ...pop(), k: 'unary', a: [value()] }
    if (t.k === 'id') {
      pop()
      if (accept('(')) return { ...t, k: 'call', a: list(')', () => expr()) }
      if (accept('[')) {
        const e = expr()
        need(']')
        return { ...t, k: 'index', a: [e] }
      }
      return t
    }
    if (t.k === 'num' || t.k === 'str') return pop()
    reject(t, 'Expected a value here, found ' + t.v)
  }
  function expr(min = 0) {
    let e = value()
    while (peek().k === 'op' && priority.get(peek().v) > min) {
      const op = pop()
      e = { ...op, k: 'binary', a: [e, expr(priority.get(op.v))] }
    }
    if (!min && accept('?')) {
      const yes = expr()
      need(':')
      e = { ...e, k: 'ternary', a: [e, yes, expr()] }
    }
    return e
  }
  function branch() {
    const t = pop()
    let pred
    if (t.v === 'on') {
      const k = pop()
      if (k.k !== 'str') reject(k, 'Use a quoted key or list of keys after on')
      pred = { ...k, k: 'call', v: 'pressed', a: [k] }
    } else pred = expr()
    const yes = block()
    const no = accept('else') ? (is('if') ? [branch()] : block()) : []
    return { ...t, k: 'if', pred, yes, no }
  }
  function block() {
    const statements = []
    need('{')
    while (!accept('}')) {
      if (accept(';')) continue
      if (peek().k === 'eof') reject(peek(), 'Missing } at the end of the block')
      if (is('if') || is('on')) {
        statements.push(branch())
        continue
      }
      if (is('repeat')) {
        const t = pop(),
          count = expr()
        need('as')
        const name = id()
        const body = block()
        statements.push({ ...t, k: 'repeat', name: name.v, count, body })
        continue
      }
      const t = id()
      if (accept('(')) statements.push({ ...t, k: 'call', a: list(')', () => expr()) })
      else {
        const op = pop()
        if (!assigns.includes(op.v)) reject(op, 'Expected an assignment or a procedure call')
        const rhs = expr()
        statements.push({
          ...t,
          k: 'set',
          rhs: op.v === '=' ? rhs : { ...op, k: 'binary', v: op.v[0], a: [t, rhs] },
        })
      }
      accept(';')
    }
    return statements
  }
  const result = { vars: [], consts: [], procs: new Map() }
  const declared = new Set(['key', 'true', 'false'])
  while (peek().k !== 'eof') {
    if (accept(';')) continue
    const t = id()
    if (t.v === 'tick' || t.v === 'draw') {
      if (result[t.v]) reject(t, 'Duplicate ' + t.v + ' block')
      result[t.v] = block()
      continue
    }
    if (!['var', 'const', 'table', 'fn'].includes(t.v))
      reject(t, 'Expected var, const, table, fn, tick or draw')
    const n = id()
    if (declared.has(n.v)) reject(n, n.v + ' is already declared')
    declared.add(n.v)
    if (t.v === 'var') {
      need(':')
      const lo = expr()
      need('..')
      const hi = expr()
      need('=')
      result.vars.push({ ...n, lo, hi, init: expr() })
    } else if (t.v === 'fn') {
      need('(')
      const params = list(')', () => id().v)
      if (new Set(params).size !== params.length) reject(n, 'Duplicate parameter')
      result.procs.set(n.v, { ...n, params, body: block() })
    } else {
      need('=')
      result.consts.push({ ...n, k: t.v, rhs: expr() })
    }
    accept(';')
  }
  if (!result.tick || !result.draw) reject(peek(), 'A program needs tick { ... } and draw { ... }')
  return result
}

// Bounded, hygienic at the point of call. Procedures cannot recurse or touch
// the host. Parameters are value expressions or register names for an lvalue.
export function expand(program, number) {
  let used = 0
  function sub(e, env) {
    if (e.k === 'id' && env.has(e.v)) return env.get(e.v)
    if (!e.a) return e
    return { ...e, a: e.a.map((a) => sub(a, env)) }
  }
  function visit(list, env, stack) {
    const out = []
    for (const s of list) {
      if (++used > 5000 || stack.length > 24) reject(s, 'Too much macro expansion')
      if (s.k === 'set') {
        const target = env.get(s.v)
        if (target && target.k !== 'id') reject(s, 'The left side must name a variable')
        out.push({ ...s, v: target ? target.v : s.v, rhs: sub(s.rhs, env) })
      } else if (s.k === 'if') {
        out.push({
          ...s,
          pred: sub(s.pred, env),
          yes: visit(s.yes, env, stack),
          no: visit(s.no, env, stack),
        })
      } else if (s.k === 'repeat') {
        const n = number(sub(s.count, env))
        if (n < 0 || n > 128) reject(s, 'repeat expects a constant from 0 to 128')
        for (let j = 0; j < n; j++) {
          const locals = new Map(env)
          locals.set(s.name, { ...s, k: 'num', v: j })
          out.push(...visit(s.body, locals, [...stack, '*']))
        }
      } else if (program.procs.has(s.v)) {
        if (stack.includes(s.v)) reject(s, 'Procedures cannot call themselves')
        const fn = program.procs.get(s.v)
        if (fn.params.length !== s.a.length)
          reject(s, s.v + ' expects ' + fn.params.length + ' arguments')
        const locals = new Map(fn.params.map((p, i) => [p, sub(s.a[i], env)]))
        out.push(...visit(fn.body, locals, [...stack, s.v]))
      } else out.push(sub(s, env))
    }
    return out
  }
  return { tick: visit(program.tick, new Map(), []), draw: visit(program.draw, new Map(), []) }
}
