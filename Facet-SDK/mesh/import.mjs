// The host only converts files to text and presents editor controls.
// Vertex positions and face normals are model-space data throughout.
import { turn, normal, encode } from './text.mjs'
const requireValue = (ok, message) => {
  if (!ok) throw new Error(message)
}
export const materials = [
  'Porcelain',
  'Cinder',
  'Tangerine',
  'Lagoon',
  'Enamel',
  'Graphite',
  'Berry',
  'Violet',
  'Lime',
  'Brass',
  'Pearl',
  'Ice',
  'Glow',
  'Indigo',
]
export function validate(v) {
  requireValue(
    v.length === 3 && v.every((x) => Number.isInteger(x) && x >= -128 && x <= 127),
    'Use three whole numbers between −128 and 127.',
  )
  requireValue(Math.hypot(...v) <= 127, 'Keep each point within 127 units of the origin.')
}
export function face(points, material) {
  points.forEach(validate)
  return { points, normal: normal(points), material }
}
export function obj(text) {
  const pts = [],
    triangles = [],
    mats = new Map()
  let material = 0
  requireValue(text.length <= 524288, 'Use a plain OBJ under 512 KB.')
  for (let line of text.split(/\r\n?|\n/)) {
    const [type, ...items] = line.split('#')[0].trim().split(/\s+/)
    if (type === 'v') {
      const p = items.slice(0, 3).map(Number)
      requireValue(
        p.length === 3 && p.every((v) => Number.isFinite(v) && Math.abs(v) < 1e12),
        'Check vertex ' + (pts.length + 1) + '. Use finite X, Y and Z values.',
      )
      pts.push([p[0], -p[1], -p[2]])
    }
    if (type === 'usemtl') {
      const name = items.join(' ').toLowerCase()
      if (!mats.has(name)) mats.set(name, mats.size)
      const id = materials.findIndex((n) => n.toLowerCase() === name)
      material = id >= 0 ? id : [0, 2, 3, 7, 6, 4, 8, 9, 13, 10][mats.get(name) % 10]
    }
    if (type === 'f') {
      const vs = items.map((token) => {
        const i = Number(token.split('/')[0])
        requireValue(
          Number.isInteger(i) && i !== 0,
          'Check the vertex indices on face ' + (triangles.length + 1) + '.',
        )
        const v = pts[i > 0 ? i - 1 : pts.length + i]
        requireValue(v, 'A face refers to a missing vertex.')
        return v
      })
      requireValue(vs.length >= 3, 'Each face needs at least three vertices.')
      for (let i = 1; i + 1 < vs.length; i++) {
        triangles.push({ points: [vs[0], vs[i], vs[i + 1]], material })
        requireValue(triangles.length <= 96, 'Simplify this mesh to 96 triangles or fewer.')
      }
    }
  }
  requireValue(triangles.length, 'This OBJ needs vertices (v) followed by faces (f).')
  const used = [...new Set(triangles.flatMap((f) => f.points))]
  const center = [0, 1, 2].map((axis) => {
    const coords = used.map((v) => v[axis])
    return (Math.min(...coords) + Math.max(...coords)) / 2
  })
  const delta = (p) => p.map((x, i) => x - center[i])
  const radius = Math.max(...used.map((p) => Math.hypot(...delta(p))))
  requireValue(radius > 0, 'Give the mesh some volume or area.')
  const unit = 105 / radius
  const scale = (p) => delta(p).map((x) => Math.round(x * unit))
  const faces = triangles.map(({ points, material }, i) => {
    try {
      return face(points.map(scale), material)
    } catch {
      throw new Error(
        'Triangle ' +
          (i + 1) +
          ' is too small or has no area at this scale. Merge nearby vertices and retry.',
      )
    }
  })
  return {
    mesh: encode(faces),
    view: [22, 19, -3, 250],
    description: 'Imported OBJ',
    faces: faces.length,
  }
}
export function decode(input) {
  const line = input.trim()
  requireValue(line.length < 8000, 'Use up to 128 triangles and 512 controls.')
  const i = line.indexOf('T'),
    pose = line.slice(0, i),
    mesh = line.slice(i)
  requireValue(
    i > 0 && /^x[adwsqerfbnmjlikuoght]{0,512}$/.test(pose),
    'Start with x, then use only camera keys before the first T.',
  )
  requireValue(
    mesh.length >= 53 && mesh.length % 53 === 0,
    'Each triangle needs 53 characters, from T to its three material digits.',
  )
  requireValue(mesh.length <= 128 * 53, 'Use 128 triangles or fewer.')
  // Decode the prefix only to set the inspector’s controls. Rendering always
  // sends the original command string to the font, verbatim.
  const view = [0, 0, 0, 240]
  for (const c of pose.slice(1)) {
    const bindings = {
      a: [0, -8],
      d: [0, 8],
      w: [1, -8],
      s: [1, 8],
      q: [2, -8],
      e: [2, 8],
      r: [3, -10],
      f: [3, 10],
      j: [0, -1],
      l: [0, 1],
      i: [1, -1],
      k: [1, 1],
      u: [2, -1],
      o: [2, 1],
      g: [3, -1],
      h: [3, 1],
      b: [0, 1],
      n: [1, -2],
      m: [1, 2],
    }
    if (c === 't') {
      view[0] += 2
      view[1]++
      view[2]++
    } else {
      const [k, v] = bindings[c]
      view[k] += v
    }
    view[3] = Math.min(380, Math.max(180, view[3]))
  }
  for (let j = 0; j < 3; j++) view[j] = turn(view[j])
  const faces = []
  for (let j = 0; j < mesh.length; j += 53) {
    const line = mesh.slice(j, j + 53),
      prefix = 'Triangle ' + (1 + j / 53) + ' · '
    requireValue(
      /^T(?:X\d{3}Y\d{3}Z\d{3}){3}I\d{3}J\d{3}K\d{3}C\d{3}$/.test(line),
      prefix + 'use XYZ three times, then IJK and C.',
    )
    const nums = line.match(/\d{3}/g).map((x) => Number(x) - 128)
    const points = [nums.slice(0, 3), nums.slice(3, 6), nums.slice(6, 9)]
    try {
      points.forEach(validate)
    } catch (e) {
      throw new Error(prefix + e.message)
    }
    const n = nums.slice(9, 12),
      mat = nums[12] + 128
    requireValue(Math.hypot(...n) <= 94, prefix + 'use a normal of length 90 or less.')
    requireValue(mat < materials.length, prefix + 'materials go from C000 to C013.')
    faces.push({ points, normal: n, material: mat })
  }
  return { view, pose, faces, mesh }
}
export function toObj(faces) {
  const result = ['# Facet mesh · coordinates in OBJ axes']
  const ids = new Map()
  let last = -1
  for (const f of faces) {
    const seq = f.points.map(([x, y, z]) => {
      const key = [x, -y, -z].join(' ')
      if (!ids.has(key)) {
        ids.set(key, ids.size + 1)
        result.push('v ' + key)
      }
      return ids.get(key)
    })
    if (f.material !== last) {
      last = f.material
      result.push('usemtl ' + materials[last])
    }
    result.push('f ' + seq.join(' '))
  }
  return result.join('\n') + '\n'
}
