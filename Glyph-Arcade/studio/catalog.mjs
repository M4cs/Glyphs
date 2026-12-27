// Templates and legacy cartridges for the release builder.
import fs from 'node:fs'
import { recursor } from '../games/recursor.mjs'
import { dungeon } from '../games/dungeon.mjs'
import { brook } from '../games/brook.mjs'
import { relay } from '../games/relay.mjs'
import { starter } from '../games/starter.mjs'
export const games = [recursor, dungeon, brook, relay]
export const templates = [...games, starter]
const frames = {
  'Recursor II': 16,
  'Sun Vault': 16,
  Afterburn: 33,
  Crownfall: 175,
  Recursor: 53,
  'Dungeon II': 177,
  Bramble: 6,
  Relay: 2,
}
export function summary(project) {
  const {
    title,
    start,
    genre,
    description,
    tips,
    keys,
    rate = 5,
    clock,
    width,
    height,
    demo = start,
    kind,
    seed,
    chapters,
    playhead,
    switches,
  } = project
  const cover = demo.slice(0, (frames[title] ?? 0) + 1)
  return {
    id: title.replaceAll(' ', '').toLowerCase(),
    title,
    start,
    genre,
    description,
    tips,
    keys,
    rate,
    clock,
    width,
    height,
    demo,
    cover,
    kind,
    seed,
    chapters,
    playhead,
    switches,
    bitmap: !!Object.keys(project.images || {}).length,
  }
}
const originals = [
  [
    'Dungeon',
    'Dungeon crawler',
    8,
    'Up,Left,Down,Right,Strike,Use,Flask',
    3,
    'Find three keys, cross the strongholds and face the Hollow King.',
    [
      'Open chests for treasure. Collect the key and head north through the gate.',
      'F beside a guard strikes it. Q drinks a flask. At a market use F to heal, Q to stock up, D to upgrade or E to enter the boss fight.',
    ],
  ],
  [
    'Pip',
    'Virtual pet',
    2,
    'Feed,Play,Nap,Hug',
    4,
    'Raise a pocket-sized spirit. Balance hunger, rest and play to discover all four forms.',
    [
      'Feed with F. P plays, N naps and H hugs.',
      'Napping changes the sky. Each three points of love trigger a transformation.',
    ],
  ],
  [
    'Echo',
    'First-person maze',
    3,
    'Forward,Turn left,Back,Turn right,Echo',
    2,
    'Solve a looping temple by leaving earlier versions of yourself on two switches.',
    [
      'Use W and S to walk, A and D to turn.',
      'Stand on the amber plate and type E to leave a copy and rewind. Repeat on the mint plate, then find the white portal. The map always faces north.',
    ],
  ],
  [
    'Clash',
    'Two-player duel',
    2,
    'Jab,Shield,Pierce,Nova',
    3,
    'Two mechs share one keyboard. Take turns or send the command string to a friend.',
    [
      'J jabs and gains one energy. K blocks and gains two. L pierces for one energy. F spends three on a nova.',
      'The gold bars show your energy. An unaffordable move leaves the turn unchanged. Both players can edit the history.',
    ],
  ],
]
export const classics = originals.map(([title, genre, rate, labels, preview, description, tips]) => {
  const data = JSON.parse(fs.readFileSync('classic/' + title + '.json'))
  const keys = Object.fromEntries([...data.keys].map((k, i) => [k, labels.split(',')[i]]))
  const [width, height] = data.size
  return {
    id: title.toLowerCase(),
    title,
    genre,
    rate,
    description,
    tips,
    keys,
    width,
    height,
    start: data.starts,
    demo: data.routes.at(-1),
    cover: data.routes[preview],
    classic: true,
  }
})
