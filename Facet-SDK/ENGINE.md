# Writing a program for Facet

## A line of text is the scene

The first glyph is `x`. It seeds the program register file. Lowercase letters following it are camera or game instructions. Starting at the first capital `T`, the rest of the line holds ordinary ASCII triangles. Each record has exactly 53 characters.

```text
TX183Y183Z073X183Y073Z073X073Y073Z073I128J128K038C000
```

That example is one triangle with corners (55, 55, −55), (55, −55, −55), and (−55, −55, −55). Every coordinate and normal component is an integer plus 128, written with three decimal digits. C is the material number with no offset. X points right. Y points down. Z goes away from the camera. The supplied normal has length approximately 90. Winding determines visibility. Normals determine lighting.

Use the codec in your own Node script at the SDK root.

```js
import { encode, normal, controls } from './mesh/text.mjs'
const points = [[55, 55, -55], [55, -55, -55], [-55, -55, -55]]
const mesh = encode([{points, normal: normal(points), material: 0}])
const line = controls([0, 0, 0, 240]) + mesh
console.log(line)
```

The viewer can take that line directly in **Edit text**. COORDINATES and materials must use the exact spelling in the example. Use no intervening spaces. In OBJ files supply outward-wound polygons, positive or negative indices and optional `usemtl` labels. The included importer centers the file, rescales it and converts OBJ axes once. Use convex faces or triangulate them yourself. Normals are generated per face. Textures, smoothing and external material libraries are ignored.

## Controls and playback

| Facet keys | Effect |
| --- | --- |
| `a d`, `w s`, `q e` | Yaw, pitch and roll by −8 or +8 |
| `j l`, `i k`, `u o` | The same axes in units of one |
| `r f`, `g h` | Distance by −10 or +10, and −1 or +1 |
| `b` | Yaw by +1 |
| `n m` | Pitch by −2 or +2 |
| `t` | Yaw +2, pitch +1 and roll +1 |

The camera starts at (0, 0, 0, 240). Angles wrap modulo 256. Distance saturates. The artist-facing controls simply encode a view as keys. The TTF is responsible for interpreting those keys.

Slipstream uses a different program. WASD steers and Q, E, Z, C give diagonals. B is a neutral step. Commands in the line are lowercase. One checkpoint occurs on step 23 of each group of 32. Offsets of at most one in each direction score 500. A wider octagonal zone scores 300. A miss costs a shield. The third miss ends the run. There are 384 steps at a nominal 16 steps per second. The suffix `H` terminates this game’s geometry and receives the live instrument glyphs. The width of the terminal glyph tells the player to stop. The font alone computes the outcome.

The variable axis `PLAY` selects how many commands to consume after x. Its default means consume them all. Facet accepts 0–512 plus default 513. Slipstream accepts 0–384 plus default 385. The scene suffix is present on every step. The UI also provides a faster equivalent for browsers whose font caches treat each variation as a new instance. With the axis at its default, enable `ss03` to start at zero and set the binary digits with `ss04` (1), `ss05` (2), `ss06` (4), and so on through `ss13` (512 for Facet only). Use valid step numbers. Choose one playback method per line.

Independently, `ss01` draws both endpoints of each horizontal fill. `ss02` draws the strips in a contrasting diagnostic palette. Horizontal triangle edges can disappear in the endpoint view. Keep `rlig` and `kern` enabled, single-direction Latin text, single-line layout, zero letter spacing and no text transforms.

## The compiled pipeline

1. **Read the program.** `glyph/parser.mjs` and `glyph/logic.mjs` validate finite integer registers and expressions. `glyph/machine.mjs` lowers these to contextual substitutions. One instruction is consumed for each key. `glyph/playhead.mjs` builds the counter.
2. **Read the geometry.** `mesh/format.mjs` joins three digits and their field marker. A row receives copies of the camera registers and scratch slots. The same substitutions visit every row, including triangles absent when the TTF was built.
3. **Compute.** `mesh/ops.mjs` allocates invisible glyphs representing −512 through 511 plus a tagged selector bank. An indexed contextual substitution picks the first operand’s operation, and a single substitution transforms the second operand. Selection uses numeric values, never a model identifier. Precomputed scalar operations include sums, signed fixed-point products, trigonometry and perspective division.
4. **Transform.** `mesh/project.mjs` doubles each vertex for precision, then rotates about Y, X and Z. Each sine or cosine is multiplied by 128 and rounded. Individual products are rounded to the nearest integer with ties away from zero. Perspective uses `round(focal × X / (2 × (distance + Z)))` with doubled X and undoubled Z. Y uses the same rule. Face normals rotate independently. A dot product and the material select a color ramp.
5. **Order surfaces.** `mesh/raster.mjs` sorts the vertices by height and checks the side of the long edge at the middle vertex. Back faces collapse. `mesh/order.mjs` compares adjacent visible triangles in alternating pairs. At equal mean depth the input order is retained. The flight stage also orders the ground behind moving objects.
6. **Draw.** For each of the two monotone halves the font computes the edge slopes, clips to the view height and recursively splits until each remaining row is one pixel high. It samples each edge at the center of the row and subtracts the left X from the right X. The resulting widths select horizontal outlines. `COLR` and `CPAL` supply colors. `GPOS` puts the strips at the calculated coordinates.

## Building a new game

Start with `mesh/course.mjs` for bounded variables and tick logic. `mesh/flight.mjs` maps game registers to per-object transforms. `mesh/course-model.mjs` creates the independent text geometry. The material code is 14 times the coordinate-system index plus the palette slot. Aircraft, gates, pillars, ground and lane markings use different transforms. The moving aircraft gets pitch and bank, flames change with phase, and the gate centers in the renderer come from the same authored course as the collision program.

`mesh/sky.mjs` creates reusable static sky outlines, a HUD and data-driven instrument layers. The status glyph is last and has an extra advance of 0, 6 or 12 design pixels for running, finished or crashed. The visible score and final message are drawn inside the TTF. `mesh/route.mjs` authors the demo input once. The page only needs the resulting text.

`mesh/author.mjs` supports both compilation modes from JavaScript.

```js
import fs from 'node:fs'
import {buildCustom} from './mesh/author.mjs'
const a = buildCustom({mode:'lab', name:'Ice Lens', focal:168, light:1, theme:3})
fs.writeFileSync('IceLens.ttf', a.bytes)

const route = Array.from({length:12},(_,i)=>[i%2 ? -13 : 13,(i%3-1)*6])
const b = buildCustom({mode:'fly', name:'Switchback', route})
const text = fs.readFileSync('mesh/out/Slipstream.txt','utf8')
fs.writeFileSync('Switchback.ttf', b.bytes)
fs.writeFileSync('Switchback.txt', b.solution + text.slice(text.indexOf('T')))
```

Use `light` and `theme` in 0–3. Focal length goes from 134 to 254. A course contains twelve [X,Y] pairs with X in −17…17 and Y in −8…8. Recompile after changing game rules, the shader or the route. Ordinary geometry edits require only another text line.

## A second use of the input

`mesh/film.mjs` runs the regular Slipstream game through step 395 and adds a second execution path before the tick loop. From step 396, GSUB tags the raw characters before the machine consumes them. A numeric index propagates along the tokens, incrementing once per character. Visible indices choose one of 53 horizontal anchors and nine baseline rows. GPOS places each letter with the same X-position grammar as a filled triangle strip.

Moving the initial index from zero to −385 scrolls past the start character and 384 steering commands. The 53-character rows now line up with the triangles. The title and credit glyphs are composed after that display. They are drawn by this same TrueType font. Screen furniture, letters and the ending have authored outlines. There is no movie or 3D frame atlas in the TTF.

The two-file proof varies the PLAY axis directly. The richer live player selects the equivalent binary counter with stylistic sets. These are alternate ways of addressing the same program. The default axis value 513 processes the full input and displays the game result, so the unanimated typeface is still playable.

## Orbit and short input

`Orbit.ttf` uses the same TrueType writer, substitutions and PLAY counter. It uses an orthographic particle renderer designed to keep shaping work small for a three-character string. Type one to eight ASCII letters, digits or any of `. ! ? + - #`. Uppercase and lowercase share the same forms. Use a single unbroken run. Whitespace can split it. A longer word may produce multiple groups of eight.

The font determines the width of the word then assigns each letter a horizontal slot. Each lit cell in its 5 × 7 grid generates a front, middle and back point. Every point becomes a three-glyph sequence. The center draws a colored circle at one of 16 radii. The other two encode a sheared column and a compensating row and layer. Two PairPos rules add the vector offsets of these two components. The bend is a function of the first component. The second carries the orthographic projection of the residue. The resulting coordinate is specific to the word, time and motion. Precomputed component tables let hundreds of dots fit into the shaping budget for a few source characters.

The font has no perspective divide or depth sorter in this mode. Points are drawn in source order. The color and radius are stylized. Use Facet when the source is an arbitrary 3D mesh.

The animation sweeps PLAY from 0 to 256, with 256 returning to pose zero. It also accepts the binary clock. Use default features for Knot, `ss01` for Turntable, `ss02` for Globe or `ss12` for Helix. Choose only one motion at a time. CPAL palettes 0 through 3 are Lagoon, Ember, Pearl and Orchid. The word proof includes all the CSS.

## Further reading

The smart-font demonstrations at [Taylor’s site](https://taylor.fyi/smartfonts/) inspired this project. The relevant OpenType specifications cover [layout](https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2), [glyph substitution](https://learn.microsoft.com/en-us/typography/opentype/spec/gsub), [positioning](https://learn.microsoft.com/en-us/typography/opentype/spec/gpos) and [color layers](https://learn.microsoft.com/en-us/typography/opentype/spec/colr). The implementation is specialized for HarfBuzz-style shaping. Its practical limits are best measured by running the included tests on the target engine.
