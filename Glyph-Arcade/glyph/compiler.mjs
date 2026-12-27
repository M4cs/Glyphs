import { Typeface } from './ttf.mjs'
import { positionTables } from './layout.mjs'
import { invariant, range } from './binary.mjs'
import { Machine } from './machine.mjs'
import { Program, clamp } from './logic.mjs'
import { Art } from './pictures.mjs'
import { partition, fits } from './decisions.mjs'
import { reject } from './parser.mjs'

class Stage {
  constructor(machine, art) {
    this.art = art
    this.vm = machine
    const { env, font, layout: l } = machine
    this.hole = font.allocate()
    this.anchors = []
    // Large one-register selectors need only log2(N) tests. Keep a prefix
    // of the selected index in a temporary glyph until the final mapping.
    // Slot zero is the original empty glyph, so unset bits take no action.
    const digits = [this.hole],
      increments = new Map()
    const indexBy = (key, sets, entry) => {
      const n = 2 ** Math.ceil(Math.log2(sets.length))
      while (digits.length < n) digits.push(font.allocate())
      const ops = []
      for (let bit = 1; bit < n; bit *= 2) {
        if (!increments.has(bit)) {
          increments.set(
            bit,
            l.single(new Map(digits.slice(0, bit).map((id, i) => [id, digits[i + bit]]))),
          )
        }
        const yes = sets.flatMap((values, i) => (i & bit ? values : []))
        const test = new Map([[key, yes]])
        ops.push(l.add(6, [entry(test, [increments.get(bit)], digits.slice(0, bit))]))
      }
      return ops
    }
    const select = (rows, entry, put) => {
      if (rows.length === 1) return [put(rows[0].value)]
      const keys = [...new Set(rows.flatMap((r) => [...r.guard.keys()]))]
      if (keys.length === 1 && rows.length >= 9) {
        const ops = indexBy(
          keys[0],
          rows.map((r) => r.guard.get(keys[0])),
          entry,
        )
        ops.push(l.single(new Map(rows.map((r, i) => [digits[i], r.value]))))
        return ops
      }
      // With two operands, gather one into a temporary index and dispatch
      // a single substitution map per value of the other. A perspective
      // lookup for 41 ranges and 7 bends takes 6 bit tests + 7 cases.
      if (keys.length === 2 && rows.length >= 24) {
        const [a, b] = keys.sort((m, n) => env.domains[n].length - env.domains[m].length)
        const X = env.domains[a],
          Y = env.domains[b]
        if (Y.length <= 64 && Y.length * 2 < rows.length && X.length <= 2048) {
          const ops = indexBy(
            a,
            X.map((v) => [v]),
            entry,
          )
          const cells = new Map(Y.map((v) => [v, new Map()]))
          const ids = new Map(X.map((v, i) => [v, digits[i]]))
          for (const row of rows)
            for (const k of row.guard.get(b) || Y) {
              const map = cells.get(k)
              for (const v of row.guard.get(a) || X) map.set(ids.get(v), row.value)
            }
          const groups = new Map()
          for (const [v, map] of cells) {
            invariant(map.size === X.length, 'Incomplete two-dimensional selector')
            const id = l.single(map)
            if (!groups.has(id)) groups.set(id, [])
            groups.get(id).push(v)
          }
          ops.push(
            l.add(
              6,
              [...groups].map(([id, values]) =>
                entry(new Map([[b, values]]), [id], digits.slice(0, X.length)),
              ),
            ),
          )
          return ops
        }
      }
      return [
        l.add(
          6,
          rows.map((r) => entry(r.guard, [put(r.value)])),
        ),
      ]
    }
    const images = (this.images = new Map())
    for (const layer of art.draw)
      for (const k of layer.keys) if (!images.has(k)) images.set(k, font.picture(art.library.get(k)))
    const xs = new Set(),
      ys = new Set()
    function coordinates(e, axis) {
      const cases = partition(env, e, e.deps, (s) => e.eval(s))
      for (const row of cases) {
        if (Math.abs(row.value) * font.scale > 32767)
          reject(e.site, 'Position is outside the signed font range')
        axis.add(row.value)
      }
      return cases
    }
    const plan = art.draw.map((layer) => ({
      x: coordinates(layer.x, xs),
      y: coordinates(layer.y, ys),
      gate: layer.gate,
      image: partition(env, layer.frame, layer.frame.deps, (state) =>
        images.get(layer.keys[clamp(layer.frame.eval(state), 0, layer.keys.length - 1)]),
      ),
    }))
    function markers(set) {
      if (set.size > 4096) reject(null, 'Too many distinct positions on one axis')
      return new Map([...set].sort((a, b) => a - b).map((i) => [i, font.allocate()]))
    }
    this.x = markers(xs)
    this.y = markers(ys)
    const all = []
    const axis = (rows, map) => ({ rows: rows.map((r) => ({ ...r, value: map.get(r.value) })) })
    for (const layer of plan)
      all.push(axis(layer.x, this.x), { rows: layer.image, gate: layer.gate }, axis(layer.y, this.y))
    // Each chunk expands directly before the intact register bank. Even a long
    // display list can be painted while each lookup only sees a short context.
    // Keep complete position / picture / position triples together for GPOS.
    // The lookahead is bounded by the last register actually read by
    // each slot. Group adjacent layers as long as every row fits.
    this.batches = []
    for (let i = 0; i < all.length;) {
      let stop = Math.min(all.length, i + 60)
      for (let j = i; j < stop; j++) {
        const slot = all[j]
        let span = 0
        for (const row of slot.rows) for (const id of row.guard.keys()) span = Math.max(span, id + 1)
        for (const row of slot.gate || []) for (const id of row.keys()) span = Math.max(span, id + 1)
        stop = Math.min(stop, j + 64 - span)
      }
      const size = 3 * Math.floor((stop - i) / 3)
      invariant(size > 0, 'Too many operands for a draw command')
      const slots = all.slice(i, i + size)
      i += size
      const fixed = slots.map((o) => o.rows.length === 1 && (!o.gate || o.gate.some((g) => !g.size)))
      const src = slots.map((o, j) => (fixed[j] ? o.rows[0].value : this.hole))
      const anchor = font.allocate()
      this.anchors.push(anchor)
      this.batches.push(slots.length)
      l.run(l.multiple(new Map([[machine.head, [anchor, ...src, machine.head]]])))
      const moves = []
      slots.forEach(({ rows, gate }, j) => {
        if (fixed[j]) return
        const at = src[j]
        const entry = (mask, cmds, active = at) => {
          const count = 1 + Math.max(-1, ...mask.keys())
          const post = src.slice(j + 1).concat(machine.head)
          for (let k = 0; k < count; k++)
            post.push(mask.has(k) ? machine.numbersToGlyphs(mask.get(k)) : machine.all)
          return l.rule(
            [active],
            cmds.map((id) => [0, id]),
            [],
            post,
          )
        }
        const put = (target) => l.single(new Map([[at, target]]))
        let ops = select(rows, entry, put)
        if (gate && !gate.some((g) => !g.size))
          ops = [
            l.add(
              6,
              gate.map((g) => entry(g, ops)),
            ),
          ]
        for (const op of ops) moves.push([j + 1, op])
      })
      if (moves.length) l.run(l.chain([anchor, ...src], moves))
    }
  }
  gpos() {
    const q = this.vm.font.scale
    const ids = [...this.images.values()]
    function invert(map, scale) {
      return new Map([...map].map(([value, g]) => [g, scale * value]))
    }
    return positionTables(ids, invert(this.x, q), invert(this.y, -q))
  }
}

export function compile(project) {
  const env = new Program(project)
  const art = new Art(env)
  const f = new Typeface(
    project.title,
    project.width,
    project.height,
    !!Object.keys(project.images || {}).length,
  )
  const vm = new Machine(env, f)
  vm.emit()
  const stage = new Stage(vm, art)
  // Optional OpenType stylistic sets remove selected picture glyphs at
  // the end of the normal drawing pass. Invisible numbers stay untouched.
  const styles = project.switches || []
  invariant(Array.isArray(styles) && styles.length <= 20, 'Use up to twenty stylistic sets')
  for (const [i, s] of styles.entries()) {
    invariant(
      typeof s?.label === 'string' &&
        s.label.length <= 64 &&
        Array.isArray(s.prefixes) &&
        s.prefixes.length > 0 &&
        s.prefixes.length <= 256 &&
        s.prefixes.every((n) => typeof n === 'string' && n.length <= 128),
      'A style needs a label and image prefixes',
    )
    const ids = [...stage.images]
      .filter(([name]) => s.prefixes.some((a) => name.startsWith(a)))
      .map(([, g]) => g)
    if (!ids.length) continue
    const lookups = []
    for (let k = 0; k < ids.length; k += 12000)
      lookups.push(vm.layout.single(new Map(ids.slice(k, k + 12000).map((g) => [g, stage.hole]))))
    vm.layout.styles.push(['ss' + String(i + 1).padStart(2, '0'), lookups])
  }
  const gsub = vm.layout.build()
  const bytes = f.write(gsub, stage.gpos())
  const stateSpace = env.vars.reduce((acc, r) => acc * BigInt(r.domain.length), 1n)
  const stats = {
    name: project.title,
    bytes: bytes.length,
    glyphs: f.glyphs.length,
    variables: env.vars.length,
    values: vm.num.size,
    sprites: stage.images.size,
    layers: art.draw.length,
    bitmap: !!f.strike,
    palette: f.palette.size - 1,
    lookups: vm.layout.items.length,
    parts: vm.layout.items.reduce((a, t) => a + t.parts.length, 0),
    depth: vm.depth,
    combinations: String(stateSpace),
    work: env.work || 0,
    tables: f.sizes,
  }
  const maps = {
    head: vm.head,
    end: f.end,
    integer: [...vm.num].map(([n, g]) => [g, n]),
    anchors: stage.anchors,
    images: [...stage.images].map(([name, g]) => [g, name]),
    xs: [...stage.x].map(([x, g]) => [g, x]),
    ys: [...stage.y].map(([y, g]) => [g, y]),
    screen: f.advance,
    scale: f.scale,
    hole: stage.hole,
    variables: env.vars.map(({ name, lo, hi, init }) => ({ name, lo, hi, init })),
  }
  return { project, env, art, bytes, stats, maps, profile: vm.debug }
}

export function inspect(maps, infos, positions) {
  const ids = infos.map((i) => i.codepoint)
  const { head, end, anchors } = maps,
    h = ids.indexOf(head)
  const value = new Map(maps.integer),
    images = new Map(maps.images)
  const coords = [new Map(maps.xs), new Map(maps.ys)]
  const state = ids.slice(h + 1, h + 1 + maps.variables.length).map((g) => value.get(g))
  const layers = []
  if (
    h < 0 ||
    ids.at(-1) !== end ||
    ids.length !== h + maps.variables.length + 2 ||
    state.some((v, i) => v === undefined || v < maps.variables[i].lo || v > maps.variables[i].hi)
  )
    throw new Error('This text did not finish shaping. Try a shorter history or simplify tick.')
  const idx = range(h).filter((i) => !anchors.includes(ids[i]))
  invariant(idx.length % 3 === 0, 'Unexpected render sequence')
  for (let i = 0; i < idx.length; i += 3) {
    const m = idx[i + 1],
      id = ids[m],
      name = images.get(id)
    if (id === maps.hole) continue
    invariant(name !== undefined, 'Invalid image token at ' + m)
    const x = coords[0].get(ids[idx[i]]),
      y = coords[1].get(ids[idx[i + 2]])
    if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Error('Missing position token')
    if (positions) {
      const p = positions[m]
      invariant(
        p.xOffset === x * maps.scale && p.yOffset === -y * maps.scale,
        'GPOS placement disagrees with the font markers on ' + name,
      )
    }
    layers.push({ name, x, y, id })
  }
  if (positions)
    invariant(positions.reduce((a, p) => a + p.xAdvance, 0) === maps.screen, 'Screen advance mismatch')
  return { state, layers, ids }
}
export function predict(result, s) {
  return result.art.draw
    .filter((r) => r.gate.some((g) => fits(g, s)))
    .map((r) => ({
      name: r.keys[clamp(r.frame.eval(s), 0, r.keys.length - 1)],
      x: r.x.eval(s),
      y: r.y.eval(s),
    }))
}
export function verify(result, actual, expected) {
  const bad = actual.state.findIndex((v, i) => v !== expected[i])
  if (bad >= 0)
    throw new Error(
      'Font and simulator disagree for ' +
        result.env.vars[bad].name +
        ' — ' +
        actual.state[bad] +
        ' vs ' +
        expected[bad],
    )
  const art = predict(result, expected)
  if (art.length !== actual.layers.length)
    throw new Error('Expected ' + art.length + ' visible layers, found ' + actual.layers.length)
  for (let i = 0; i < art.length; i++) {
    const { name, x, y } = actual.layers[i]
    if (art[i].name !== name || art[i].x !== x || art[i].y !== y)
      throw new Error(
        'Layer ' +
          i +
          ' expected ' +
          JSON.stringify(art[i]) +
          ', got ' +
          JSON.stringify(actual.layers[i]),
      )
  }
  return true
}
