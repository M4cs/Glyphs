// A deliberately compact project for editing the map, sprites and source.
export const brook = {
  title: 'Bramble',
  width: 208,
  height: 156,
  start: 'x',
  keys: { w: 'Up', a: 'Left', s: 'Down', d: 'Right', e: 'Wait' },
  genre: 'Garden puzzle',
  demo: 'xwwwawwwwwdddsssddddsssdddwwwwwwa',
  rate: 5,
  description:
    'Pick both peaches and reach the red gate. The snail patrols the middle path. Bumping it sends you home with your fruit.',
  tips: [
    'Walk over a peach to collect it.',
    'The snail moves on every turn, including wait.',
    'Press Backspace to undo.',
  ],
  palette: {
    i: '#142533',
    k: '#0c182a',
    w: '#fff7da',
    h: '#afdad4',
    s: '#578894',
    a: '#e4f685',
    b: '#87c765',
    c: '#459562',
    d: '#186961',
    e: '#144457',
    r: '#e34d46',
    o: '#ff8b52',
    y: '#ffd36a',
    p: '#ef8aab',
    f: '#ffe3c6',
    l: '#c45665',
    g: '#a27152',
    u: '#704146',
  },
  sprites: {
    bunny: [
      '...ii....ii.....',
      '..iwwi..iwwi....',
      '..iwpi..ipwi....',
      '..iwpi..ipwi....',
      '..iwwiiiiwwi....',
      '.iwwwwwwwwwwi...',
      'iwwwwwwwwwwwwi..',
      'iwwiwwwwwiwwwi..',
      'iwwiwwwwwiwwwi..',
      'iwppwwiwwppwwi..',
      '.ihwwwwwwwwhi...',
      '..irrrrrrrriro..',
      '..ihhwwwwhhi..r.',
      '.iwhhwwwwhwwi...',
      '.iiiiiiiiiiii...',
      '................',
    ],
    peach: [
      '......e.........',
      '.....dce.eeee...',
      '.....dbcecbce...',
      '......dbebcd....',
      '....iiiiiiii....',
      '...ipffpppooi...',
      '..ipfwfppooyoi..',
      '..ipffpppooooi..',
      '..ipppppooooyi..',
      '..ippppooooori..',
      '...ipproooori...',
      '...ilrrooorr....',
      '....illrrri.....',
      '.....iiii.......',
      '................',
      '................',
    ],
    snail: [
      '................',
      '................',
      '................',
      '............i.i.',
      '....iiiii...i.i.',
      '...iyyyyoi..i.i.',
      '..iyooorooi.iii.',
      '..iyoroyroiiaaai',
      '..iyoryoroiaikai',
      '..iooroooriaaaai',
      '..iorrrrriiaaabi',
      '.iiiiiiiiaaabbi.',
      'ibbaaaaaaabbbi..',
      '.iiiiiiiiiiii...',
      '................',
      '................',
    ],
    path: [
      'cccccccccccccccc',
      'cbbabbaabbbabbbc',
      'cbbbbbbbbbbbbbac',
      'cabbbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbcbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbbbbbbbbbcbbbc',
      'cbbbbbbbbbbbbbbc',
      'cbbbbbbbbbbbbbbc',
      'ccbbccbbbcccbbcc',
      'cccccccccccccccc',
    ],
    pond: [
      'eeddeeeeeeeddeee',
      'edddddddddddddde',
      'dddddddddddddddd',
      'dddddddsssdddddd',
      'ddhsdddddddddddd',
      'dddddddddddddddd',
      'dddddddddddddddd',
      'dddddddsdddddddd',
      'dddddddddddddsdd',
      'dddddddddddddddd',
      'dddddddddddddddd',
      'ddddddddshhddddd',
      'dddddddddddddddd',
      'dsdddddddddddddd',
      'dddddddddddddddd',
      'ssssddddddsssddd',
    ],
    bush: [
      '.....eeeeee.....',
      '..eeeccbbbeee...',
      '.ecbbbabbbbacee.',
      '.ebabbbabbbbcce.',
      'ecbbaccccccbbcee',
      'ecbccdbbaabbccde',
      'eccddcbacbbbcdde',
      'ecdcbbbcffbccbde',
      'edcbabcfypfbccde',
      'edcbccbpffbccdde',
      'eddcdcccccccddde',
      '.edddddddcdddee.',
      '..eeeddddddeee..',
      '...eeeegeeeee...',
      '......egee......',
      '......eeee......',
    ],
    gate: [
      'iiiiiiiiiiiiiiii',
      'irrrrrrrrrrrrrri',
      '.iooooooooooooi.',
      '..irri....irri..',
      '.iiiiiiiiiiiiii.',
      '.iggggyyyyggggi.',
      '.iiiiiiiiiiiiii.',
      '..irri....irri..',
      '..irri....irri..',
      '..iroi....iroi..',
      '..iroi....iroi..',
      '..iroi....iroi..',
      '..irri....irri..',
      '..irri....irri..',
      '..iuui....iuui..',
      '.iiiiii..iiiiii.',
    ],
  },
  maps: {
    garden: {
      tw: 16,
      th: 16,
      solid: '#~',
      tiles: { '#': 'bush', '~': 'pond', '-': 'path', A: 'path', B: 'path', E: 'path', P: 'path' },
      rows: [
        'A----#---E-',
        '-##-~#~##--',
        '--#-~~~--#-',
        '-----------',
        '-###~~~-##-',
        '---##-#----',
        '-P----#---B',
      ],
    },
  },
  code: `// Collect two peaches. Edit the map to move A, B, P and E.
const home = find(garden, 'P')
const goal = find(garden, 'E')
var hero: 0..76 = home
var first: 0..1 = 0
var second: 0..1 = 0
var phase: 0..19 = 4
var snail: 33..43 = 37
var won: 0..1 = 0
var moves: 0..999 = 0

tick {
  if (!won) {
    hero = walk(garden, hero, key)
    moves += 1
    if (hero == snail) { hero = home }
    phase = (phase + 1) % 20
    snail = 33 + min(phase, 20 - phase)
    if (hero == snail) { hero = home }
    if (hero == find(garden, 'A')) { first = 1 }
    if (hero == find(garden, 'B')) { second = 1 }
    if (hero == goal && first && second) { won = 1 }
  }
}

fn place(pic, p) {
  sprite(pic, 16 + 16 * col(garden, p), 22 + 16 * row(garden, p))
}

draw {
  rect(0, 0, 208, 156, "#102c37")
  map(garden, 16, 22)
  place(gate, goal)
  if (!first) { place(peach, find(garden, 'A')) }
  if (!second) { place(peach, find(garden, 'B')) }
  place(snail, snail)
  place(bunny, hero)

  text("BRAMBLE", 16, 8, "#f7e8b3")
  text("FRUIT", 84, 8, "#a8dc96")
  number(first + second, 1, 120, 8, "#ffac84")
  text("/2", 126, 8, "#ffac84")
  number(moves, 3, 173, 8, "#fff1ce")

  if (won) {
    rect(35, 54, 138, 42, "#122031")
    text("GARDEN CLEAR", 69, 65, "#f7e8b3")
    text("TWO PEACHES!", 69, 79, "#ffac84")
  }
  if (first && second) {
    text("RETURN TO THE RED GATE", 39, 142, "#ffcf91")
  } else {
    text("COLLECT BOTH PEACHES", 45, 142, "#ffcf91")
  }
}`,
}
