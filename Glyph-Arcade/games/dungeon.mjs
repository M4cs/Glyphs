import { generateRuins } from './ruins.mjs'
import { dungeonArt } from './vaultart.mjs'

export function dungeonProject(seed = 741) {
  const p = {
    title: 'Dungeon II',
    width: 360,
    height: 240,
    start: 'x',
    seed,
    kind: 'ruins',
    genre: 'Tactical RPG',
    accent: '#ffbc70',
    keys: {
      w: 'Up',
      a: 'Left',
      s: 'Down',
      d: 'Right',
      f: 'Slash',
      r: 'Nova',
      q: 'Heal',
      e: 'Guard',
      i: 'Pack',
    },
    description:
      'Recover four sun seals and silence the wyrm above the Black Spire. Slay the hunter or outrun it. Spend the gold you find along the way.',
    tips: [
      'Pick up the shining seal and reach the north arch. A gold chest is worth two coins. Defeating an enemy earns one.',
      'Walk into an enemy or press F beside it to slash. The hunter advances on alternate turns. A red crosshair warns of an incoming shot from the mage. Step away or guard with E.',
      'Guard also restores one charge. R spends three to hit every enemy within three tiles. Q drinks a flask for six health. Press I to examine your pack. The world pauses while it is open.',
      'Use the camp after each arch to heal, stock up or improve your blade. E leaves camp. Equipment and remaining health carry forward.',
      'At the Spire, strike the wyrm from the top three central tiles or use Nova within three steps of the gate. Leave the red area before the flames land or guard to block them.',
    ],
    palette: {},
    sprites: {},
    maps: {},
  }
  dungeonArt(p)
  for (let i = 0; i < 5; i++) {
    const base = 'floor' + i
    p.maps['keep' + i] = {
      tw: 22,
      th: 18,
      solid: '#',
      rows:
        i < 4
          ? generateRuins(seed, i)
          : [
              '---+---E---+---',
              '-##----+----##-',
              '--+--+---+--+--',
              '--#---+-----#--',
              '-+---+---+---+-',
              '-##----+----##-',
              '--+----P----+--',
            ],
      tiles: {
        '#': 'wall' + i,
        '-': base,
        '+': 'tile' + i,
        '^': 'trap' + i,
        E: base,
        C: base,
        G: base,
        M: base,
        P: base,
        K: base,
      },
    }
  }
  p.rate = 6
  if (seed === 741)
    p.demo =
      'xwewrwddddssdwdasaaaaasaawawaaawiisssddddddwwwwffewwdraaaaawaaawwdddddsdddddddwsaaaaawwafqqewddwddarwddddaaawaaawaaasaaadddwddwdewaaaawwwawasddsdddwddrwdddsddwwssaawawwwaaaeeawwewwreeerer'
  p.code = dungeonCode
  return p
}
const dungeonCode = `// DUNGEON II    |    The Black Spire
// The map editor sets solid walls, traps and starting positions.
// E exit, P player, G hunter, M mage, C chest, K sun seal.
const LAST = 4
const gate = 7
var floor: 0..4 = 0
var mode: 0..3 = 0    // field, camp, victory, defeat
var pack: 0..1 = 0
var hero: 0..104 = find(keep0, 'P')
var hp: 0..12 = 12
var blade: 2..5 = 2
var charge: 0..5 = 3
var flasks: 0..4 = 2
var gold: 0..30 = 0
var seal: 0..1 = 0
var looted: 0..1 = 0
var kills: 0..8 = 0
var turns: 0..999 = 0

// Two enemy controllers, an independently targeted projectile and a boss.
var hunter: 0..104 = find(keep0, 'G')
var mage: 0..104 = find(keep0, 'M')
var left: 0..104 = find(keep0, 'K')
var right: 0..104 = find(keep0, 'C')
var lifeA: 0..8 = 3
var lifeB: 0..8 = 3
var bolt: 0..104 = 0
var beat: 0..5 = 0
var dragon: 0..18 = 18
var turn: 0..3 = 0
var danger: 0..1 = 0

// Scratch space. Damage resolves only once per turn.
var aim: 0..104 = 0
var strike: 0..2 = 0
var shield: 0..1 = 0
var damage: 0..10 = 0
var was: 0..3 = 0
var rangeA: 0..104 = 0
var rangeB: 0..104 = 0
var note: 0..16 = 0
var face: 0..1 = 1
var hit: 0..1 = 0
var pulse: 0..1 = 0

fn load(area) {
   hero = find(area, 'P')
   hunter = find(area, 'G')
   mage = find(area, 'M')
   left = find(area, 'K')
   right = find(area, 'C')
}
fn nextFloor(){
   floor += 1
   if (floor == 1) { load(keep1) }
   if (floor == 2) { load(keep2) }
   if (floor == 3) { load(keep3) }
   if (floor == 4) { hero = find(keep4, 'P') }
   lifeA = 3 + floor
   lifeB = 3 + floor
   if (floor == LAST) { lifeA = 0 lifeB = 0 }
   looted = 0 seal = 0 mode = 0 note = 0
   beat = 0 turn = 0 damage = 0 shield = 0
   hit = 0 strike = 0 pulse = 0 charge += 2 hp += 2
}
fn shop(){
   on 'f' { if (gold >= 2 && blade < 5) { gold -= 2 blade += 1 } }
   on 'q' { if (gold >= 1 && flasks < 4) { gold -= 1 flasks += 1 } }
   on 'r' { if (gold >= 1 && hp < 12) { gold -= 1 hp += 6 } }
   on 'e' { nextFloor() }
}
fn attempt(area){
   aim = walk(area, hero, key)
}
fn slash(distance, health){
   if (health > 0){
     if (strike == 1 && distance <= 1) { health -= blade hit = 1 }
     if (strike == 2 && distance <= 3) { health -= blade health -= 1 hit = 1 }
     if (!health) { kills += 1 gold += 1 note = 4 }
   }
}
fn pursuit(area){
   if (tile(area, hero) == '^' && pressed("wasd")) { damage += 1 note = 5 }
   if (lifeA && beat % 2 == 1 && rangeA > 1) {
       hunter = chase(area, hunter, hero)
   }
}
fn room(){
   if (!seal && hero == left) { seal = 1 note = 1 }
   if (!looted && hero == right) { looted = 1 gold += 2 note = 2 }
   rangeA = hero
   rangeA = dist(keep0, rangeA, hunter)
   rangeB = hero
   rangeB = dist(keep0, rangeB, mage)
   slash(rangeA, lifeA)
   slash(rangeB, lifeB)
   if (lifeB) {
       if (beat == 2) { bolt = hero note = 6 }
       if (beat == 4 && bolt == hero) { damage += 3 }
   }
   if (lifeA && beat % 2 == 1 && rangeA <= 1) { damage += 2 }
   aim = hunter
   if (floor == 0) { pursuit(keep0) }
   if (floor == 1) { pursuit(keep1) }
   if (floor == 2) { pursuit(keep2) }
   if (floor == 3) { pursuit(keep3) }
   if (hunter == mage && lifeB) { hunter = aim }
}
// The wyrm cycles through four breath patterns. A cross is the final one.
fn wyrm(){
   rangeA = dist(keep4, hero, gate)
   if (strike == 1 && hero >= 6 && hero <= 8) { dragon -= blade hit = 1 }
   if (strike == 2 && rangeA <= 3) { dragon -= blade dragon -= 1 hit = 1 }
   danger = 0
   if (turn == 0 && col(keep4,hero) >= 5 && col(keep4,hero) <= 9) { danger = 1 }
   if (turn == 1 && row(keep4,hero) <= 2) { danger = 1 }
   if (turn == 2 && col(keep4,hero) % 2 == 1) { danger = 1 }
   if (turn == 3 && (col(keep4,hero) == 7 || row(keep4,hero) == 3)) { danger = 1 }
   if (danger) { damage += 3 }
   turn = (turn+1)%4
   if (!dragon) { mode = 2 damage = 0 }
}
fn play(){
   turns += 1
   beat = (beat+1)%6
   pulse = 1-pulse
   strike = 0 shield = 0 hit = 0 damage = 0 note = 0
   on 'a' { face = 0 }
   on 'd' { face = 1 }
   on 'f' { strike = 1 }
   on 'e' { shield = 1 charge += 1 note = 7 }
   on 'q' {
       if (flasks && hp < 12) { flasks -= 1 hp += 6 note = 8 }
       else { note = 9 }
   }
   on 'r' {
       if (charge >= 3) { charge -= 3 strike = 2 }
       else { note = 10 }
   }
   if (floor == 0) { attempt(keep0) }
   if (floor == 1) { attempt(keep1) }
   if (floor == 2) { attempt(keep2) }
   if (floor == 3) { attempt(keep3) }
   if (floor == 4) { attempt(keep4) }
   if ((lifeA && aim == hunter) || (lifeB && aim == mage)) {
      strike = 1
   } else {
      hero = aim
   }
   if (floor == LAST) { wyrm() }
   else { room() }
   if (hit && strike == 1) { charge += 1 }
   if (hit && note == 0) { note = 3 }
   if (strike && !hit && !note) { note = 11 }
   if (shield) { damage = 0 }
   if (damage) { hp -= damage note = 12 }
   if (floor < LAST && seal && hero == gate) { mode = 1 }
   if (!hp) { mode = 3 }
}
tick {
  was = mode
  if (was == 1) { shop() }
  if (was == 0 && key == 'i') { pack = 1-pack }
  if (was == 0 && key != 'i' && !pack) { play() }
}

fn at(pic, p) {
  sprite(pic, 15+col(keep0,p)*22, 76+row(keep0,p)*18)
}
fn hpbar(n, p){
  meter(n, 6, 19+col(keep0,p)*22, 93+row(keep0,p)*18, 14, 2, "#ff5555", "#401728")
}
fn hud(){
  sprite(hudArt,0,0)
  meter(hp,12,23,9,56,5,"#ff5476","#54263f")
  number(hp,2,84,8,"#fff1da")
  meter(charge,5,114,9,29,5,"#56eafa","#173b55")
  number(flasks,1,164,8,"#f1efff")
  number(gold,2,191,8,"#ffe479")
  number(blade,1,226,8,"#ffffff")
  number(turns,3,333,8,"#f8e7da")
  messages(["01 DUSK","02 MOSS","03 FROST","04 ASH","05 SPIRE"],floor,254,8,"#ffe49f")
}
draw {
  anim([sunset,forest,ice,embers,spire],floor,0,0)
  anim([birds0,birds1,birds2],beat/2,44+beat*3,30)
  maps([keep0,keep1,keep2,keep3,keep4],floor,15,78)
  if (floor < LAST) {
      anim([shut,open],seal,163,51)
      if (!seal) { at(sunSeal,left) }
      if (!looted) { at(treasure,right) }
      if (lifeB) {
         at(wizard,mage)
         hpbar(lifeB,mage)
         if (beat == 2 || beat == 3) { at(ring,bolt) }
         if (beat == 4) { at(blast,bolt) }
      }
      if (lifeA) {
         at(wolf,hunter)
         hpbar(lifeA,hunter)
         if (beat%2 == 0) { at(alert,hunter) }
      }
  } else {
      anim([dragon0,dragon1],pulse,110,22)
      meter(dragon,18,128,72,104,4,"#ff3864","#441529")
      anim([breath0,breath1,breath2,breath3],turn,15,78)
  }
  anim([heroL,heroR],face,15+col(keep0,hero)*22,76+row(keep0,hero)*18)
  if (shield) { at(guard,hero) }
  if (strike == 1) { at(slashFx,hero) }
  if (strike == 2) { sprite(novaFx, 15+col(keep0,hero)*22-24, 76+row(keep0,hero)*18-22) }
  if (damage) { at(hurt,hero) }
  hud()
  rect(0,209,360,31,"#0f1022")
  if (floor == LAST) {
     text("THE BLACK SPIRE    /    STRIKE AT THE NORTH ARCH", 15,215,"#ffd481")
  } else {
     messages(["FIND THE SUN SEAL","GATE OPEN  /  HEAD NORTH"], seal,15,215,"#ffd481")
     messages(["CHEST  2 GOLD","CHEST LOOTED"],looted,267,215,"#8fdad4")
  }
  messages(["WASD MOVE   F SLASH   R NOVA   E GUARD   I PACK","SEAL CLAIMED. THE NORTH ARCH IS OPEN.","TREASURE FOUND. +2 GOLD","CLEAN HIT!","ENEMY SLAIN. +1 GOLD","WATCH THE THORNS!","MAGE IS AIMING. MOVE OFF THE TARGET!","GUARD UP. +1 CHARGE","FLASK USED. +6 HEALTH","NO HEAL AVAILABLE","NOVA NEEDS 3 CHARGE. GUARD WITH E.","OUT OF REACH","HIT! GUARD WITH E OR DRINK WITH Q."],note,15,228,"#fff1de")
  if (floor == LAST && !note) {
     rect(6,225,348,13,"#0f1022")
     text("RED TILES BURN NEXT TURN. MOVE OR GUARD WITH E.",15,228,"#ffc4b4")
  }
  if (mode == 1) { sprite(camp,0,22) }
  if (pack) {
     sprite(kit,0,22)
     number(kills,1,199,131,"#fff1de")
     number(floor,1,199,148,"#fff1de")
  }
  if (mode == 3) { sprite(death,0,22) }
  if (mode == 2) { sprite(won,0,22) }
}
`
export const dungeon = dungeonProject()
