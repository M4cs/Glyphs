# Glyph Arcade 2

**Three games. One font.** Recursor II starts with the letter `x`. Each following letter is a move. A 1,141-character line clears a temple, wins a race, builds a town, defeats a dragon and pulls back through nested computer screens. Add `e` to start the next loop. Delete it to return.

This kit contains the compiler, Studio, the source data for the games, the static site builder, the original 3D scene generators and a frame-by-frame trailer capture tool. The included release font plays independently of these tools.

## The smallest proof

Open [the 2 KB example](examples/RecursorII-tiny.html) in desktop Chrome or Edge. Keep `RecursorII.ttf` beside it. Check **Play** and then **Letters**. View the page source. Its 2,048 bytes include the entire run and the CSS clock. The separate 58.6 MB font contains the artwork and game rules. Click the screen to edit the full line, press End and type `e`. Backspace takes you back to the nested screens.

## Five minutes to your first game

Run commands from the folder containing this README. Node 22 is recommended. The game compiler and project unpacker use only built-in Node modules.

```sh
node cli.mjs new level.glyph
node cli.mjs build level.glyph -o Level.ttf --html Play.html
```

Open `Play.html` in desktop Chrome or Edge. Click the game, press End and type `d`. Backspace undoes one move. Try the **Show editable letters** checkbox. This page has no script, remote artwork or clock.

Next, split the project to edit the game code separately from the art.

```sh
node cli.mjs split level.glyph -o level
node cli.mjs watch level -o Level.ttf --html Play.html
```

Edit `level/program.arc` and save. Reload the HTML after each successful build. Stop watching with Ctrl+C. To return a folder to Studio, use `node cli.mjs join level -o revised.glyph`.

## Build the trailer font

```sh
node examples/expand.mjs
node cli.mjs build examples/expanded/RecursorII.glyph -o RecursorII.ttf --html Play-II.html --player Replay.html --proof RecursorII-proof.zip
node cli.mjs inspect RecursorII.ttf
```

The four compact `.garc` project files share the pictures in `examples/RecursorII.ttf`. Keep these files together. The unpacker writes fully independent, portable `.glyph` files and preserves existing edits. The plain release font contains the game tables and has no embedded project. Its SHA-256 is `a8f2862c2d4e3061329bfc3ad68996483ef580bc5b34d14f568b6e04bf94a2f9`.

To carry source inside a font, use the optional project table.

```sh
node cli.mjs build level.glyph -o Editable.ttf --source
node cli.mjs extract Editable.ttf -o recovered.glyph
```

Studio also recognizes exact copies of the included modern release fonts by their file digest and opens the matching bundled project. Save an editable copy of your own games before distributing a bare font.

## Play the proof

Open `Replay.html`. Press **Play**, then **Letters**. The game is a single unchanging line. CSS moves a custom variable font axis named `PLAY`. Switch back and turn off **Scenery** while the race is running. The rivals, effects and dashboard keep moving. The file is silent and runs with JavaScript disabled. **Play by hand** releases the playhead and lets you edit the line.

In Studio, choose **Game** and check **Include the PLAY axis**, record a run and export the **One-line player**. On the CLI, use `--player Replay.html` to generate both the variable font and a matching page, or `--timeline` for just the variable font. The `--proof` option packages a minimal HTML file and the matching font in a ZIP. In Studio choose **Two-file proof** for the same package. With development dependencies installed, verify the full line at every position.

```sh
node cli.mjs test examples/expanded/RecursorII.glyph --timeline
```

For a blank starting point, open `Play-II.html`. Use `examples/RecursorII.txt` as the starting run. In the script-free page, select **Show editable letters**, replace the entire field with the line and switch back. The monitor contains your town. Add `e` for the next loop, `q` for a close-up or `a` to move the camera inward.

| Letter, counting the initial x as 1 | Change | Effect on the same remaining inputs |
|---|---|---|
| 145 | f to t | Miss a guardian. The gate stays locked. |
| 365 | f to t | Skip the first boost. At letter 668 the car is still behind its rivals. |
| 1,008 | r to t | Skip a shield. The dragon survives and the island falls. |

The **Change one letter** page plays both branches beside one another. **Inside the font** separates the pictures in the selected frame, as read from the actual typeface. **Type tester** toggles between the ordinary letters and the game.

## Build Studio and the site

```sh
npm ci
npm test
node build.mjs
```

The first build compiles all editable games. Use `node build.mjs --refresh` after changing sources. Use `--web` or `--offline` to limit the output. The web builder accepts `ARCADE_SITE` for a fresh output folder and `ARCADE_ORIGIN` for an optional absolute origin in share tags.

| Output | How to use it |
|---|---|
| `release/GlyphStudio.html` | Open locally. The complete Studio, arcade, live trailer and compressed film are inside. |
| `release/RecursorII.html` | Open locally. The smaller edition focuses on playing and inspecting the live font. |
| `release/site/` | Static release. Test over HTTP at the root of this directory. |

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory release/site
```

Open [the local arcade](http://127.0.0.1:8000/). The build and the local server do not deploy anything. Browser drafts use device-local storage. Export `.glyph` projects for backups and transfers.

## What to edit

| Project | Find it | What it demonstrates |
|---|---|---|
| First Steps | `examples/FirstSteps.glyph` | Starter, map and sprite editing |
| Bramble | `examples/Bramble.glyph` | Collection, animation, hazards and collision |
| Relay | `examples/Relay.glyph` | A multi-switch logic puzzle |
| Dungeon II | `examples/DungeonII.glyph` | Tactical dungeon, enemy pathfinding, inventory, camps and boss |
| Recursor | `examples/Recursor.glyph` | The first all-vector interactive trailer |
| Sun Vault | `examples/expanded/SunVault.glyph` | Panoramic first-person combat |
| Afterburn | `examples/expanded/Afterburn.glyph` | Rivals, wet roads, drift, collisions and nitro |
| Crownfall | `examples/expanded/Crownfall.glyph` | Construction, economy, targeting and defense |
| Recursor II | `examples/expanded/RecursorII.glyph` | All three worlds, transitions and the recursive ending |

The four original cartridges in `classic/` use the earlier engine and are playable in the library. Studio edits the nine projects above.

## Documentation

- [Engine and verification](docs/ENGINE.md) explains how ordinary font tables execute a game.
- [Language guide](docs/LANGUAGE.md) includes expressions, drawing, maps, layers and limits.
- [Rebuild the original production](docs/PRODUCTION.md) covers the game generators, optional Blender scenes, site tests and MP4 capture.
- [Credits and third-party notices](notices/credits.txt) cover the interface typefaces and shaping tools.

Built for Max Bridgland. Inspired by [Taylor’s smart fonts](https://taylor.fyi/smartfonts/).

