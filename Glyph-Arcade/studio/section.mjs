// Presentation names for ranges of image glyphs. No state, position,
// image pixels or layer selection is supplied by this index.
const names = {
  Temple: 'courtyardF',
  Guardian: 'guardian target flare',
  'Sparks & light': 'sparks shadow hitSpark',
  Rifle: 'rifle beam barrier breach incoming',
  Instruments:
    'routeMark mission scanner bearing integrity charge aiming defeat place profile pin checkpoint pace turbo crash turnCue result townStatus hearts yieldBox powBox purse houseKey towerKey startKey eclipse bar blastKey shieldKey down won',
  Circuit: 'nightwayF',
  Rivals: 'racer',
  'Your car': 'coupe slip jets',
  'Speed & light': 'streaks raceShade',
  Sky: 'heavens balloon',
  Dragon: 'dive wyrm',
  Island: 'land landFar water',
  Buildings: 'nearTile farTile selectPlot construction',
  'Battle & light': 'targetSite breath warded smoke shock nova smash dust',
  Transition: 'portal',
  Bedroom: 'withdraw',
  'First screen': 'levelOne',
  'Second screen': 'levelTwo',
  'Third screen': 'levelThree',
  'Your town': 'miniature',
}
const lookup = new Map(
  Object.entries(names).flatMap(([label, all]) => all.split(' ').map((x) => [x, label])),
)
export function sections(images) {
  const list = []
  for (const [id, path] of images) {
    const key = path.replace(/^image:z?/, '').replace(/[0-9_].*/, '')
    const group = lookup.get(key) || 'Artwork'
    const prev = list.at(-1)
    if (prev && id === prev[1] + 1 && prev[2] === group) prev[1] = id
    else list.push([id, id, group])
  }
  return list
}
