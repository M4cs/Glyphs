import { $, $$, escape, copy, icon } from './ui.mjs'
export const example = `var sun: 0..7 = 1
var hero: 0..11 = 1

tick {
  on 'a' { hero -= 1 }
  on 'd' { hero += 1 }
  sun = (sun + 1) % 8
}

draw {
  rect(0,0,128,80,"#121328")
  rect(104,8 + sun,9,9,"#ffae47")
  rect(8,57,112,4,"#43c0ac")
  rect(8 + hero * 9,48,8,9,"#fffbe0")
  if (hero == 11) {
    text("YOU WIN!",12,13,"#ffdf84")
  }
}`
export const sections = [
  [
    'First build',
    `Open First Steps and press D to walk. In Map, choose the E tile and paint the star somewhere else. Cover its old location with the dash tile. Choose Build or press Ctrl + Enter, then play your new layout.
Switch to Sprites to change the pilot. Use Game to record your own route. Export a .ttf to share the result or a .glyph to keep editing.
For a tiny example, replace the program of First Steps with this code. Move to the right edge with D.`,
    example,
  ],
  [
    'How a font plays',
    `Every turn is one lowercase letter. The first letter creates a group of invisible glyphs to hold the starting numbers. A substitution reads the next letter, changes those numbers and consumes the letter. It repeats until the line ends.
The draw block replaces placeholders with visible glyphs. Positioning rules put them on the screen. The browser shapes the whole line. Pause and use Inspect to see which glyphs it produced.
Backspace removes a move from the line. A different next letter creates a new branch. No save service is involved.`,
  ],
  [
    'Variables and tables',
    `A program needs one tick block and one draw block. Constants and tables are evaluated at compile time. A variable holds an integer. Assignments clamp to the declared range. A table index outside its range selects the nearest endpoint.
Statements run in order. There is no implicit frame update. The key value is the character code of the current input, available only during tick. Compare it with a quoted letter or use on.`,
    `const limit = 3
table height = [14, 10, 8, 10]
var frame: 0..limit = 0
var life: 0..5 = 5
tick {
  frame = (frame + 1) % 4
  on 'ad' { life -= 1 }
  if (key == 'w') { life = 5 }
}
draw {
  rect(10,height[frame],8,8,"#fd5628")
  number(life,1,12,40,"#292349")
}`,
  ],
  [
    'Rules and expressions',
    `Use integers, negative values, hex literals, parentheses and the usual arithmetic, comparison, logical and bitwise operators. Division truncates toward zero. Division and modulo by zero return 0. A positive modulus wraps negative inputs. Comparisons produce 0 or 1.
The conditional expression chooses one of two values. Use short assignments to keep each decision local. For example, calculate distance before the collision test.`,
    `if (pressed("wasd")) { moves += 1 }
x = wrap(x + speed, 0, 99)
y = approach(y, target)
lit = energy > 0 ? 1 : 0

min(a,b)  max(a,b)  abs(n)  sign(n)
clamp(n,lo,hi)  wrap(n,lo,hi)
near(a,b,radius)  inside(x,lo,hi)
approach(value,target)  bit(value,index)
overlap(x,y,w,h,x2,y2,w2,h2)
rand(seed,limit)`,
  ],
  [
    'Procedures and repetition',
    `The compiler inlines procedures where you call them. Pass a register by name to update it. A procedure cannot call itself. Repeat unrolls a constant number of copies at compile time. Commands in draw cannot change game state.`,
    `fn slide(x) {
  on 'a' { x -= 1 }
  on 'd' { x += 1 }
}

fn rowOfLights() {
  repeat 6 as i {
    rect(8+i*12,4,6,4,"#ff5628")
  }
}`,
  ],
  [
    'Pictures, HUD and mirrors',
    `The top left of the screen is (0,0). Positive Y moves down. Later calls draw over earlier ones. Coordinates can be expressions. Rectangle size, text, digit count and colour are compile-time constants. Colours use #RRGGBB or #RRGGBBAA. Pixel text uses the built-in uppercase alphabet.
A sprite is a grid of palette keys. A dot is transparent. The frame selects an asset from a list or a bank. Frame indices begin at zero. Number displays zero-padded digits. The meter clamps its value.
Mirror repeats the preceding layers in the same block at smaller sizes. Each level shares your state and costs another set of drawing slots. Use pre-sized images for photographic layers.`,
    `sprite(pilot, x, y)
anim([walkA,walkB], frame, x, y)
anim(poses, frame, x, y)
rect(x,y,16,8,"#ff5628")
text("LEVEL",4,2,"#ffffff",2)
number(score,3,112,2,"#ffff75",1)
messages(["PLAY","WIN"],win,x,y,"#fffade")
meter(hp,8,6,16,56,4,"#fd5727","#321933")
mirror(70,16,3,2)`,
  ],
  [
    'Maps and pathfinding',
    `A map is a rectangle of text. Cell 0 is at the upper left. Cells are numbered left to right, then top to bottom. Each character can carry an image, be a wall or serve as a named location. Tile dimensions must match the source sprite.
Walk follows W, A, S or D, respecting walls and boundaries. Chase uses a precomputed shortest path. Dist is Manhattan distance. Find returns the first matching cell or −1. Tile returns the character code. Wall returns 1 outside the map.`,
    `const spawn = find(sky,'P')
var pos: 0..cols(sky)*rows(sky)-1 = spawn

tick {
  pos = walk(sky,pos,key)
}
draw {
  map(sky,0,0)
  sprite(pilot,col(sky,pos)*8,row(sky,pos)*8)
}

// More map functions
// maps([day,night],time,x,y)
// cell(sky,x,y)   tile(sky,pos)
// wall(sky,x,y)   dist(sky,pos,target)
// chase(sky,pos,target)`,
  ],
  [
    'Image sequences',
    `Images accepts PNG and JPEG files. An import with multiple files becomes a sequence, sorted by filename. Number frames consecutively. All frames need the same dimensions.
The importer writes a new procedure and splits the artwork into tiles. Each tile becomes an image glyph. For an animation, replace the first 0 in the new draw call with a frame register. A project with imported artwork uses the bitmap strike. Keep the original font size inside a scaled container for best results in Chrome.`,
    `var pose: 0..11 = 0
// Inside tick
pose = (pose + 1) % 12
// Inside draw, for a layer named wings
wings(pose,0,0)`,
  ],
  [
    'Variable font playback',
    `Choose Game and check Include the PLAY axis. Play a few moves, record a run and build the project. Export the One-line player for a self-contained page with CSS controls and no scripts.
The PLAY coordinate is the number of commands to read after the first letter. If the run is xddd, PLAY 2 draws the state reached by xdd. The highest coordinate releases the limit so a player can keep typing. Changing the letters changes the game at that point.
In Recursor II you can hide scenery, sprites, effects and the HUD separately. The four checkboxes use the font’s ss01 through ss04 stylistic sets. A hidden rival can still win the race.`,
  ],
  [
    'Limits and diagnostics',
    `Use a screen from 32 × 32 to 960 × 720, up to 60 independent variables, 2,048 values per variable and 512 drawing slots after expansion. Position values and glyph counts also have OpenType limits. A repeat can make 128 copies. A bank can have 4,096 frames.
Local expressions are limited to 300,000 operand combinations. Use small temporary variables and split a wide condition into narrower checks. Screens with many layers leave less room for animation banks.
The player accepts up to 8,192 letters. A text shaper may stop sooner on a complex font. Inspect compares the actual offsets and register values against an independent interpreter. Verify run checks every prefix.
Save draft writes to this browser on this device. A plain font carries the compiled game. Enable Include source to reopen the .ttf in Studio. A .glyph is the portable source project.`,
  ],
]
export function reference(host) {
  host.innerHTML = `<div class="reference">
    <h3>Language guide</h3>
    <p class="fine">Examples use the First Steps assets unless they introduce their own layer names.</p>
    ${sections
      .map(
        ([title, body, code], i) => `<details ${i === 0 ? 'open' : ''}>
       <summary>${escape(title)} ${icon('chev', 16)}</summary>
       ${body
         .split('\n')
         .map((s) => '<p>' + escape(s) + '</p>')
         .join('')}
       ${code ? `<div class="sample"><button class="link" data-index="${i}">${icon('copy', 15)} Copy</button><pre>${escape(code)}</pre></div>` : ''}
    </details>`,
      )
      .join('')}
 </div>`
  for (const btn of $$('[data-index]', host))
    btn.onclick = () => copy(sections[+btn.dataset.index][2], 'Sample copied')
}
