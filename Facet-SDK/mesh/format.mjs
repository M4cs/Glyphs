import { invariant, Bytes, range } from '../glyph/binary.mjs'
import { Kernel } from './ops.mjs'
export { encode } from './text.mjs'
function ligatures(l, groups) {
  const ids = [...groups.keys()].sort((a, b) => a - b)
  const b = new Bytes()
  b.words([1, 0, ids.length])
  const ref = ids.map(() => b.ref16())
  for (const [i, id] of ids.entries()) {
    b.set16(ref[i], b.length)
    const p = b.length,
      rows = groups.get(id)
    b.u16(rows.length)
    const more = rows.map(() => b.ref16())
    for (const [j, [tail, out]] of rows.entries()) {
      b.set16(more[j], b.length - p)
      b.words([out, tail.length + 1, ...tail])
    }
  }
  b.set16(2, b.length).words([1, ids.length, ...ids])
  return l.add(4, [b.finish()])
}

// Geometry is a literal interchange format within the input. There is no
// mesh identifier or model index in the font.
export function sceneRows(d, vm, fields, end, after = null) {
  const { l, f } = d,
    n = fields.length
  const mark = f.allocate()
  const char = (s) => {
    const code = s.charCodeAt(0)
    if (!f.chars.has(code)) f.chars.set(code, f.allocate())
    return f.chars.get(code)
  }
  const digits = range(10).map((i) => char(String(i)))
  const words = range(256).map(() => f.allocate())
  const zs = range(256).map(() => f.allocate())
  const colors = range(256).map(() => f.allocate())
  const group = new Map(digits.slice(0, 3).map((g) => [g, []]))
  for (const i of range(256)) {
    const [a, ...tail] = String(i)
      .padStart(3, '0')
      .split('')
      .map((x) => digits[+x])
    group.get(a).push([tail, words[i]])
  }
  l.run(ligatures(l, group))
  l.run(
    ligatures(
      l,
      new Map(
        [...'XYZIJKC'].map((label) => [
          char(label),
          words.map((g, i) => [
            [g],
            label === 'C' ? colors[i] : 'ZK'.includes(label) ? zs[i] : d.g(i - 128),
          ]),
        ]),
      ),
    ),
  )
  const empty = Array(n).fill(d.g(0))
  l.run(l.multiple(new Map([[char('T'), [mark, ...empty]]])))
  const calls = []
  for (const [i, name] of fields.entries()) {
    if (!name) continue
    const pos = vm.env.ids.get(name)
    invariant(pos != null, 'Unknown uniform ' + name)
    const output = vm.n + 3 + i
    const toTag = l.single(new Map(vm.env.domains[pos].map((v) => [vm.glyph(v), d.t[v - d.min]])))
    const restore = l.single(new Map(vm.env.domains[pos].map((v) => [d.t[v - d.min], vm.glyph(v)])))
    calls.push([pos + 1, toTag], [pos + 1, d.action(d.add, output - pos - 1)], [pos + 1, restore])
  }
  l.run(l.chain([vm.head, ...Array(vm.n).fill(vm.all), f.end, mark, ...empty], calls))
  const row = [mark, ...Array(n).fill(d.r), ...Array(4).fill([d.r, d.r, zs]).flat(), colors]
  const prop = new Kernel(d, [...row, mark, ...empty])
  for (let i = 1; i <= n; i++) prop.add(i, row.length + i)
  const spread = prop.finish(false)
  l.run(l.chain([mark], [[0, spread]]))
  if (after) after({ d, vm, mark, row, empty, char, fields })
  const zeros = (m) => Array(m).fill(d.g(0))
  const data = new Map(zs.map((g, i) => [g, [d.g(i - 128), ...zeros(6)]]))
  colors.forEach((g, i) => data.set(g, [d.g(i), ...zeros(9), end]))
  l.run(l.multiple(data))
  return mark
}
