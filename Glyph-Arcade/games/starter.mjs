export const starter = {
  title: 'First Steps',
  width: 128,
  height: 80,
  start: 'x',
  genre: 'Starter',
  description: 'Guide the pilot to the star. Each move is a single letter.',
  keys: { w: 'Up', a: 'Left', s: 'Down', d: 'Right' },
  rate: 5,
  demo: 'xdddwwwwwwddddddd',
  palette: { b: '#3e3967', y: '#ffb454', h: '#fffbe0', t: '#67ffe0', d: '#112234', v: '#957af3' },
  sprites: {
    pilot: [
      '..hhhh..',
      '.hhhhhh.',
      'hhdddddh',
      'hhdtddth',
      '.hdddddh',
      '.yyyyyy.',
      '.hhttth.',
      '.hh..hh.',
    ],
    star: [
      '...y....',
      '...yy...',
      'y.yhhy.y',
      'yyhhhyyy',
      '.yhhhyy.',
      '..yyhy..',
      '.yy..yy.',
      '.y....y.',
    ],
    brick: [
      'vvvvvvvv',
      'bbbbbb.b',
      'bbbbbb.b',
      'bbbbbb.b',
      '........',
      'bbb.bbbb',
      'bbb.bbbb',
      '........',
    ],
    tile: [
      '........',
      '........',
      '........',
      '...b....',
      '........',
      '........',
      '........',
      '........',
    ],
  },
  maps: {
    sky: {
      tw: 8,
      th: 8,
      solid: '#',
      tiles: { '-': 'tile', '#': 'brick', P: 'tile', E: 'tile' },
      rows: [
        '-----------E--',
        '--##--###-----',
        '---#------##--',
        '---#---#------',
        '-------#------',
        '-###----------',
        '-P--------##--',
      ],
    },
  },
  code: `// A complete tiny game. Try moving E in the map.
const goal = find(sky, 'E')
var hero: 0..97 = find(sky, 'P')
var moves: 0..99 = 0

tick {
  if (hero != goal) {
    hero = walk(sky, hero, key)
    moves += 1
  }
}

fn at(pic, pos) {
  sprite(pic, 8 + col(sky,pos)*8, 18 + row(sky,pos)*8)
}

draw {
  rect(0,0,128,80,"#121328")
  map(sky,8,18)
  at(star,goal)
  at(pilot,hero)
  number(moves,2,108,6,"#ffb454")
  if (hero == goal) {
    text("YOU WIN!",8,6,"#67ffe0")
  } else {
    text("REACH THE STAR",8,6,"#fffbe0")
  }
}`,
}
