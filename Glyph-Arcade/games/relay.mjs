import { artKit } from './artkit.mjs'
const alphabet = 'abcdefghijklmnopqrstuvwy'
const keys = [...alphabet]
const cells = (i) => [i, ...(i % 6 === 5 ? [] : [i + 1]), ...(i >= 18 ? [] : [i + 6])]
const parity = Array(24).fill(0)
const solution = 'bdafgknqruly'
for (const key of solution) for (const i of cells(alphabet.indexOf(key))) parity[i] ^= 1
export function board() {
  const p = {
    title: 'Relay',
    width: 304,
    height: 212,
    start: 'x',
    genre: 'Logic puzzle',
    keys: Object.fromEntries(keys.map((k) => [k, 'Flip ' + k.toUpperCase()])),
    description:
      'Switch off every lamp. Each letter flips its own lamp and the ones immediately to its right and below.',
    tips: [
      'Read from left to right, starting at the top. Flip each glowing switch as you reach it.',
      'Pressing the same letter twice cancels the change. Once all lamps go dark the puzzle is solved.',
      'The font has 24 independent switches. Every one of the 16,777,216 patterns is reachable.',
    ],
    accent: '#58ffcc',
    rate: 3,
    demo: 'x' + solution,
    palette: {},
    sprites: {},
    maps: {},
  }
  const make = artKit(p)
  const black = '#0c1620',
    blue = '#233548',
    teal = '#345369',
    smoke = '#7896a5',
    pale = '#e7eedb',
    gold = '#ffbc42',
    lime = '#aafa70'
  make('board', 304, 212, (c) => {
    const { box, badge, pixel, ellipse, line, text } = c
    box(0, 0, 304, 212, black)
    badge(5, 4, 294, 204, '#b5ccbe', '#446274')
    badge(6, 5, 292, 201, pale, blue)
    for (let [x, y] of [
      [14, 14],
      [289, 14],
      [14, 197],
      [289, 197],
    ]) {
      ellipse(x, y, 4, 4, black)
      ellipse(x, y, 3, 3, smoke)
      line(x - 2, y + 1, x + 1, y - 2, blue)
    }
    text(29, 15, 'RELAY', gold, 2)
    for (let x = 100; x < 144; x += 5) line(x, 26, x + 6, 15, smoke)
    text(168, 17, 'LIT', pale)
    text(223, 17, 'MOVES', pale)
    badge(19, 36, 266, 143, teal, black)
    box(69, 187, 165, 1, smoke)
    text(93, 193, 'SWITCH OFF ALL LAMPS', pale)
    for (let i = 0; i < 24; i++) {
      const x = 24 + (i % 6) * 43,
        y = 40 + Math.floor(i / 6) * 34
      if (i % 6 !== 5) {
        box(x + 33, y + 14, 18, 3, teal)
        line(x + 40, y + 13, x + 42, y + 15, gold)
        line(x + 42, y + 15, x + 40, y + 17, gold)
      }
      if (i < 18) {
        box(x + 16, y + 28, 3, 7, teal)
        line(x + 15, y + 31, x + 17, y + 33, gold)
        line(x + 17, y + 33, x + 19, y + 31, gold)
      }
    }
  })
  for (let n = 0; n < 2; n++)
    make(n ? 'lit' : 'dark', 39, 31, (c) => {
      c.badge(0, 0, 39, 31, n ? '#167963' : teal, blue)
      c.badge(2, 1, 35, 27, n ? '#60ed9f' : smoke, n ? '#22b983' : '#203449')
      c.badge(4, 3, 31, 22, n ? '#c8ff92' : '#44657a', n ? '#6bf8ab' : '#355269')
      c.box(8, 4, 22, 1, n ? pale : smoke)
      c.box(9, 25, 21, 1, n ? '#189078' : '#243446')
      c.box(27, 8, 5, 5, n ? '#118768' : blue)
      c.box(28, 9, 3, 3, n ? pale : smoke)
    })
  make('frame', 42, 32, (c) => {
    for (let x of [0, 41])
      for (let y of [0, 31]) {
        c.line(x, y, x + (x ? -7 : 7), y, gold)
        c.line(x, y, x, y + (y ? -6 : 6), gold)
      }
  })
  make('clear', 212, 64, (c) => {
    c.badge(0, 0, 212, 64, lime, black)
    c.text(106, 12, 'POWER DOWN', lime, 2, 'center')
    c.text(106, 39, 'ALL 24 LAMPS OFF', pale, 1, 'center')
  })
  const v = (n) => 'lamp' + n
  p.code = `// Each control has a separate one-bit register.
// Change the starting puzzle by changing the initial values below.
${keys.map((k, i) => 'var ' + v(i) + ': 0..1 = ' + parity[i]).join('\n')}
var last: 0..24 = 24
var moves: 0..999 = 0
var litCount: 0..24 = ${parity.reduce((a, b) => a + b, 0)}

tick {
  if (litCount) {
     moves += 1
${keys
  .map(
    (k, i) =>
      "     on '" +
      k +
      "' { " +
      cells(i)
        .map((t) => v(t) + ' ^= 1')
        .join('  ') +
      '  last = ' +
      i +
      ' }',
  )
  .join('\n')}
     litCount = 0
${keys.map((k, i) => '     litCount += ' + v(i)).join('\n')}
  }
}

fn switchAt(p, state, letter){
  anim([dark,lit],state,24+p%6*43,40+p/6*34)
  text(letter,37+p%6*43,48+p/6*34,"#071c2b",2)
}
draw {
  sprite(board,0,0)
${keys.map((k, i) => '  switchAt(' + i + ', ' + v(i) + ', "' + k.toUpperCase() + '")').join('\n')}
  if (last < 24) { sprite(frame,22+last%6*43,39+last/6*34) }
  number(litCount,2,193,17,"#aaff8f")
  number(moves,3,260,17,"#ffbc42")
  if (!litCount) { sprite(clear,46,73) }
}`
  return p
}
export const relay = board()
