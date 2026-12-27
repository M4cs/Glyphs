import { kestrel, vixen, orrery } from './sculpt.mjs'
import { cube } from './model.mjs'
import { normal, encode, controls } from './text.mjs'
export function scenes() {
  const box = {
    name: 'Unit 01',
    description: 'Editable cube',
    view: [23, -20, 0, 223],
    mesh: encode(
      cube(56).map((t, i) => ({
        ...t,
        normal: normal(t.points),
        material: [3, 2, 6, 7, 9, 0][Math.floor(i / 2)],
      })),
    ),
    faces: 12,
  }
  return [kestrel(), vixen(), orrery(), box].map((s) => ({ ...s, pose: controls(s.view) }))
}
