# Facet, Slipstream and Orbit

**Glyph Arcade • Max Bridgland**

Three TrueType programs and a film edition of the game. Facet draws new 3D models. Slipstream adds a flight game with 12 gates, three shields, a perfect-run bonus and live instruments. Orbit builds a three-dimensional arrangement of points from a word. Each main image is a line of font text. There are no stored movie frames or bitmap strikes.

## Start here

Open `demo/Facet.html`, `demo/Slipstream.html` or `demo/Orbit.html` in desktop Chrome or Edge. These files are self-contained. No install or web server is needed. The browser compilers run locally in a worker.

| Try | What to do |
| --- | --- |
| Break the jet | Open the Facet proof. Check **First frame** and **Letters**. Replace the first `Y132` with `Y090`. Uncheck **Letters**. You moved just one corner of one triangle. |
| Change a solid | In the lab select **Mesh** and edit a vertex. The shared-vertex option moves all corners at the same location. Undo reverses a change. |
| Draw something new | Use **Import OBJ** with `samples/Nova.obj`. Export script-free HTML and disconnect the network. |
| Build a font | Open **Build a 3D font**. Change the projection, lighting or palette and choose **Compile & play**. The download button now gives you that new TTF. |
| Type a sculpture | Open Orbit and enter one to eight letters or digits. Try **Globe** with **Pearl**, or **Knot** with **Lagoon**. Export a page containing your exact word. |
| Fly | Open Slipstream. Start a flight or pause the demo and choose **Take over**. Aim the cyan crosshair at the gold box with WASD or arrows. Press B to coast. |
| Make a course | Open **Build a course**. Drag any of the 12 targets or shuffle the route. Compile to change the projection and collision rules in the font. The compiler verifies a 6,000-point solution. |
| Verify a result | Download the new TTF alongside the exported text or export a single script-free HTML file. A custom course needs its matching font. |

The built-in command-order demonstrations are `demo/Facet-proof/index.html` and `demo/Slipstream-proof/index.html`. Each folder contains just an HTML file and a TTF. The HTML has no script or embedded movie. Inspect the `pre` line or change its font to monospace. JavaScript can remain disabled for the entire demonstration.

## Three letters as a scene

Open `demo/Orbit-proof/index.html` beside `Orbit.ttf`. The entire string is `MAX`. Orbit reads the word, counts its letters and assigns three layers of points to each occupied cell. Two independent positioning rules add their offsets to locate each point on the screen. The four paths are predesigned. The font contains the projected motion of individual coordinate components and reusable colored circles. Your word determines which components are combined. The game and general mesh renderer use a different, numeric triangle pipeline.

## A film made of one string

Open `demo/SlipstreamCut-proof/index.html` beside `SlipstreamCut.ttf`. The entire 32-second film is one editable source line of 8,018 ASCII characters in a `pre` element. It matches `samples/Slipstream.txt` byte for byte. The browser supplies a single PLAY coordinate, from 0 to 512, in 16 discrete steps a second. The presentation is silent. Sound belongs to the separate MP4 export.

Try editing the proof in a text editor. In the line beginning `xdddb`, replace `ddd` with `aaa` and reload. The jet banks in the opposite direction. The changed text itself appears after the finish. Keep the same character count so the printed length and the scroll to the first triangle stay correct.

The first 384 steps run the full flight game. At step 396 the same font begins to typeset the original keystrokes and coordinates. No script swaps text or fonts. Use the ordinary Slipstream player for live keyboard control.

## Compile from source

From this directory with Node.js 22, run

```sh
node build.mjs
node test.mjs
node mesh/convert.mjs samples/Nova.obj mesh/out/Nova
```

The build and Node checks use only local files and built-in modules. No package install is needed. Generated files go under `mesh/out/`. The example OBJ converter writes a text line and an offline script-free player. Four optional arguments set yaw, pitch, roll in 256ths of a revolution and viewing distance from 180 to 380.

You can build the four TTFs before generating the example meshes or the flight tape.

```sh
node mesh/make.mjs
node mesh/build-flight.mjs
node mesh/film.mjs
node mesh/build-orbit.mjs
```

The first uses the camera program. The second also compiles the course rules and the vector instrument glyphs. The third adds the typed ending. The fourth builds the short-word renderer and its four built-in palettes. `mesh/catalog.mjs` and `mesh/replay.mjs` independently generate model text and the flight tape. `mesh/lab.mjs` and `mesh/player.mjs` package the browser interfaces. `mesh/author.mjs` exports a callable `buildCustom(config)` for both compilers.

## How far the renderer goes

The triangle engine transforms, projects, shades, sorts and fills the supplied triangle data every time the text is shaped. Each frame is reconstructed from the input. CSS or a host supplies time. The font cannot start a clock, read a keyboard by itself, access files or remember anything that is missing from the input.

- Native view size is 384 × 216. The output scales with font size.
- The renderer uses integer arithmetic, 256 angle slots, hard-edged triangles and a flat light per face. Fine detail can flicker at very small sizes.
- The general renderer uses 96 adjacent-swap sorting passes after back-face removal. The OBJ importer accepts up to 96 triangles. The built-in closed meshes can have more total faces because many turn away from the viewer. Very large or highly overlapping inputs can exceed a host’s shaping budget.
- There is no per-pixel depth buffer. Sorting uses mean depth. Intersecting or very long faces can overlap incorrectly. Slipstream also reserves depth layers for its road paint.
- Use the supplied HTML for reliable layout. Other programs can break a run at style boundaries or disable required shaping features. Long strings, font sanitization and color support vary among text engines.
- Source coordinates must stay inside a radius of 127. The working volume stays in front of the camera. X and Y are saturated to ±240 after perspective division. The rasterizer clips vertical spans before expansion. The containing text box clips the remaining horizontal overflow. General near-plane clipping, textures and lighting per pixel are outside this implementation.

## Verify more deeply

The Python checks are optional. They use HarfBuzz directly and never provide results to either player. After running `node build.mjs`, install the packages listed in `requirements.txt` in a Python environment of your choice and run

```sh
python mesh/check.py 128
python mesh/verify_flight.py
python mesh/bitcheck.py
python mesh/verify_cut.py
python mesh/verify_orbit.py
```

The first compares the transformed, lit and sorted output against independently evaluated geometry, including random models generated after the font build. The second checks the entire demo and alternative controls against a separate flight simulator and scanline renderer. The third compares the variation axis, feature switches and literal input prefixes glyph for glyph and position for position. The fourth checks the film against the flight reference, decodes the reveal and verifies that editing a key and a coordinate changes what gets typeset. The last shapes ordinary words in all four motion modes and compares the results with a separate geometric calculation. Use `python mesh/check.py 2` and `python mesh/bitcheck.py 32` for a shorter run.

See [the renderer guide](ENGINE.md) for the numeric representation and extension points. UI typeface notices are in [mesh/ui/licenses.txt](mesh/ui/licenses.txt). The general-purpose font writer contains an older optional bitmap backend. All four builds in this kit use outline colors exclusively. `test.mjs` checks the shipped tables.
