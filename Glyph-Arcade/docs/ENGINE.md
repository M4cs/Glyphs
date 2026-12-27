# How a line becomes a game

A typeface can replace the two letters `fi` with a single shape. The compiler uses the same substitution system for a longer operation. The first character expands into an invisible row of numbers. Each following character tells the font which rules to apply to that row. The final numbers choose the shapes you see. A single line is enough to recreate the whole game state.

## Follow one command

Take `xd` in First Steps. The `x` creates the starting values. The `d` tells the hero to try moving right. A table checks that square, the movement code changes a number if the move is legal, and the drawing instructions place the pilot at the resulting position. Deleting `d` restores the earlier position, because the shaper now sees just `x`.

1. The browser maps Unicode characters to glyph IDs through `cmap`. It shapes the text in a single left-to-right run.
2. A multiple substitution in `GSUB` replaces the start glyph with a header, one invisible value glyph per register and an end marker.
3. A contextual lookup matches a register row followed by an input glyph. Nested lookups perform assignments and branch tests. The last operation consumes one command by ligating it with the end marker. The shorter run lets the shaper revisit the head for the next letter.
4. Once the commands are exhausted, the draw program inserts groups of position, picture and position glyphs. It uses short batches to respect context limits. An inactive slot has no picture.
5. Pair positioning in `GPOS` applies horizontal and vertical offsets. Zero-advance artwork can overlap. A single final advance defines the width of the screen.
6. The renderer paints the selected glyphs. Vector projects use layered TrueType outlines with `COLR` and `CPAL`. Bitmap projects store PNG and JPEG records in an `sbix` strike. The artwork and layout instructions travel with the font.

The whole process is deterministic. The font has no timer, mutable storage, network access or sound. A browser editor, a text field or another host supplies the input and chooses when to reshape. Backspace, paste, replay and sharing all use the same representation.

## Inside Recursor II

| Property | Release |
|---|---|
| Native screen | 768 × 432 |
| TrueType file | 58,627,232 bytes |
| All glyphs | 20,471 |
| Bitmap glyphs | 12,618 |
| Registers | 60 |
| Compiled draw slots | 385 |
| GSUB lookups | 3,717 |
| Lookup subtables | 5,058 |
| Full replay | 1,141 lowercase letters, including the initial x |

The camera positions, vehicle meshes, scenery, character poses and lighting were rendered offline. During play, the shaper evaluates rules for movement, collision, aiming, damage, rank, income, targeting, transitions and drawing. It reuses and combines art tiles. There is no live mesh rasterization in the font.

- **Sun Vault** uses 112 panoramic positions. Turning changes which part of a 3,072-pixel strip is visible. A heading has 128 steps. The two galleries let the player approach the next lock from either side.
- **Afterburn** samples 337 stations along a banked course. Steering and throttle affect the player's lane, speed and progress. The three gap values track relative rival positions.
- **Crownfall** stores twelve building choices independently. These change production, defense, attack strength and the appearance of the island. Waiting for income and then summoning the dragon is a valid strategy.
- **The ending** draws successively smaller screen layers and uses the player's plot values for the island miniatures. The image has a finite nesting depth. The transition back to the beginning can be repeated by adding `e` to the line.

The live trailer advances the PLAY axis at 30 inputs per second. The line stays fixed during all 38 seconds of gameplay. The host handles timing, sound, camera movement around the type tester, the font change and the closing typography. Its switch to a normal text face exposes the same letters. The 50-second MP4 records that presentation at 60 frames per second. The exported font can also be used one move at a time with JavaScript disabled.

## Playing a fixed line

A normal variable font can change weight as you move a slider. In Recursor II the slider sets how far through the input the game runs. For example, select `PLAY` 450 on the entire line. The type shaper evaluates exactly the first 450 actions after the initial `x`. That gives the same screen as typing the first 451 characters in the default font.

1. The compiler defines the `PLAY` axis in `fvar` and names it in `STAT`. The outlines stay fixed. The `gvar` table has no shape deltas.
2. For a position from 0 through 1,140, an OpenType `FeatureVariations` record in `GSUB` selects an alternative list of required ligature lookups. The list activates one lookup for each set bit of that position. These lookups change the header into a countdown glyph.
3. Each consumed action decrements the countdown. At zero, further actions are discarded before drawing. The game still has its full allowance of 60 ordinary registers. At the default axis value of 1,141 there is no countdown, so you can add moves beyond the recorded ending.
4. Four optional stylistic sets remove pictures after the game logic runs. Enable `ss01` to hide scenery, `ss02` to hide sprites, `ss03` to hide effects or `ss04` to hide the HUD. The world state stays intact.

To inspect the cars at move 450 without the road, apply these properties to the text field in the generated player.

```css
#game {
  font-variation-settings: "PLAY" 450;
  font-feature-settings: "rlig" 1, "kern" 1, "ss01" 1;
}
```

The script-free player uses CSS to animate an integer custom property and passes that value to the axis. The font does the calculation each time the browser reshapes the text. Pausing holds a number. Replacing the line changes the result. The script-free player has no film, audio or separate image assets.

The OpenType specifications for [variation axes](https://learn.microsoft.com/en-us/typography/opentype/spec/fvar) and [feature variations](https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2) describe the underlying tables.

## The program model

A `.glyph` file is JSON. Its `code` field holds a small integer language with a `tick` block and a `draw` block. Declared variables persist as invisible glyphs. Statements run in order. A drawing operation can depend on a subset of variables. Tables, constants, macros and bounded repetition are expanded at build time.

The compiler analyzes each expression's local dependencies. Changing a small life counter can be compiled without enumerating every value of every other variable. A giant expression combining many wide counters can still exceed a local budget. Break a decision into steps, using narrow intermediate flags.

- Keep each register to at most 2,048 consecutive values within ±32,767. There are 4,096 distinct integer glyphs available across the whole game.
- Allow up to 60 registers, 512 expanded draw slots, 128 copies per repeat and 4,096 frames per animation bank. Those are upper bounds. Individual font-table sizes, lookup depth and the overall glyph limit still apply.
- The editor limits a run to 8,192 letters. Reshaping a long line takes longer. The exact operating limit depends on the game's complexity and the text engine.
- Work at the native font size for bitmap projects and scale an outer container. Use ordinary letter spacing, left-to-right direction, a single line and both `rlig` and `kern`. Disable spelling markup and automatic text transformations. See `glyph/plain.mjs` for a complete script-free field.

Desktop Chrome and Edge are the tested targets. Other applications may segment the text, disable positioning or omit colour strikes. A text editor that cannot handle these features may show an empty or partial picture. Start with the exported HTML to avoid changing operating-system font settings.

## Verification

```sh
node cli.mjs stats examples/FirstSteps.glyph --json
node cli.mjs trace examples/FirstSteps.glyph xddd
node cli.mjs test examples/FirstSteps.glyph xddd
node cli.mjs test examples/expanded/RecursorII.glyph "@examples/RecursorII.txt" --timeline
```

The trace command runs the language interpreter and records each write with its source line. The test command compiles a new font, asks HarfBuzz to shape every prefix and compares its registers, image choices, draw order and exact offsets with the expected result. With `--timeline` it repeats the proof using the fixed full line and every position of the PLAY axis. The debugger uses the prefix comparison. The live player displays normal browser text. Its optional readback supplies control labels. The separate **Inside the font** viewer reads the actual glyph IDs and positions, then shows their bitmap records in groups for inspection.

## Code map

| Module | Role |
|---|---|
| `glyph/parser.mjs`, `logic.mjs` | Parse, expand and interpret the source |
| `glyph/decisions.mjs`, `machine.mjs` | Compile predicates and assignments |
| `glyph/compiler.mjs`, `pictures.mjs` | Lower drawing commands, build the display list and check shaped output |
| `glyph/layout.mjs`, `ttf.mjs`, `bitmap.mjs`, `binary.mjs` | Write layout, colour and TrueType tables |
| `glyph/playhead.mjs`, `replay.mjs` | Compile the PLAY axis and generate the single-line CSS player |
| `glyph/source.mjs`, `plain.mjs` | Pack editable projects and generate script-free pages |
| `glyph/reader.mjs` | Read back glyphs through the optional HarfBuzz binding |
| `studio/worker.mjs` | Browser compilation, proof and readback off the main thread |
| `studio/tape.mjs`, `player.mjs` | Edit and play the command string |
| `studio/theater.mjs`, `projection.mjs` | Live presentation and transfer from film to play |
| `world/`, `games/` | Generate game source and artwork |

