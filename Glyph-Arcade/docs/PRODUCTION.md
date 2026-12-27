# Rebuilding the production

All commands run from the SDK root. Start with Node 22 and `npm ci`. The development dependencies are locked. The ordinary command-line compiler does not need them.

## Two ways to edit Recursor II

**Edit the game directly.** Run `node examples/expand.mjs`. Open an expanded `.glyph` in Studio, or split it with the CLI. The editable program is in `program.arc`, and the images and banks are part of the project. For a first mod, change the starting value in `var coins: 0..99 = 22`. Recompile and enter Crownfall. The text input is still a valid save, although the same letters may now have different consequences.

**Edit the generators.** Run these commands to reconstruct the production art directories and regenerate the four projects from JavaScript.

```sh
node examples/relink.mjs
node world/build.mjs vault
node world/rally.mjs build
node world/siege.mjs
node world/recursor.mjs full
node build.mjs --local-art
```

The relinker extracts four independent art libraries from the bundled project and the PNG and JPEG records inside the release typeface. It verifies each library and leaves existing files in place. The four subsequent commands write projects, replays, script-free pages and compiled fonts under `dist/`. The final command builds the web and offline editions from this directory. Running `node build.mjs --refresh` uses the packaged sidecars by default. Use a fresh SDK copy to compare with the untouched release.

| Change | Relevant files |
|---|---|
| Temple navigation and combat | `world/vault.mjs` and `world/routes.mjs` |
| Track physics, opponents and racing line | `world/drive.mjs` and `world/rally.mjs` |
| Building prices, combat, dragon and example city | `world/isle.mjs` and `world/siege.mjs` |
| Shared input alphabet, scene switching, ending and demo length | `world/project.mjs` and `world/recursor.mjs` |
| Scene artwork | `world/*-art.mjs` and the Blender scene scripts |
| Pacing and title cards | `studio/projection.mjs`, `studio/tape.mjs`, `movie2/movie.css` |
| Control hints, chapter tabs, comparison examples | `studio/player.mjs`, `studio/arcade.mjs` and `studio/manual.mjs` |

The release's recorded route and tests expect specific game states and input lengths. After major changes, update the route and check its outcomes before recording. For ordinary new games use Studio or the CLI directly. A production with different chapters also needs new help text and timing cues.

## Optional 3D renders

The exact original artwork is already packed into the examples. To change the geometry, lighting or camera, the kit also includes procedural Blender scenes. The original production used Blender 5.3.1, Cycles and an NVIDIA GPU. The renderer tries OptiX first and has a CPU path. An independent render can vary with Blender version, hardware and denoising.

Use a separate working copy to regenerate art. This is a substantial render job and writes new photographs, art libraries and cached tiles in `world/out/`. Run the plan first to see the commands.

```sh
python -m pip install -r qa/requirements.txt
python world/render_all.py --plan
python world/render_all.py --blender blender
```

Supply a full executable path after `--blender` if needed. The wrapper starts a fresh background process for each camera or asset set. It renders the temple, rifle, guardian, racetrack, cars, floating island, buildings, airship, dragon and desk. It then generates the planetary sky, converts the panoramas and track stations into tiles, and packs the scene libraries. `--pack-only` starts at that last stage when the rendered stills already exist. To use new art, run the four game generators and `node build.mjs --local-art`.

## Movie and poster assets

The site already includes the complete compressed film and its synchronized audio track for live playback. Recapturing the film is optional. For these steps install desktop Chrome, Python with `qa/requirements.txt`, and FFmpeg with H.264 and AAC support. Run the site build first.

```sh
python studio/covers.py
python studio/card.py
node movie2/build.mjs
python movie2/capture.py proof
```

The proof writes 29 sample PNGs at 1920 × 1080. Inspect the shooter, car, siege, recursion and picker reveal. Run a new site build if you changed the cover pictures. For a full movie, allow several GB of disk space and run the following.

```sh
python movie2/capture.py all
python movie2/encode.py
python movie2/review.py
```

The encoder writes `movie2/RecursorII.mp4`. It uses the included final playback mix by default. Pass a synchronized local audio file as the first argument to use your own audio. The SDK contains the finished web mix. Re-encoding with it can differ from the full-resolution distribution master.

The first 38 seconds display one text element containing the entire run. The recorder sets the PLAY axis as it advances, leaving the text untouched. At 38 seconds the camera pulls back. The picker exposes the plain letters and then restores Recursor II. The extra `e` and its deletion demonstrate the restart. A host-rendered end card closes the film. The capture script stores an index for duplicate frames, and the review script checks every decoded frame against a reduced reference. Anti-aliasing and codec versions can introduce small pixel differences.

## Browser checks

The SDK includes its local test harness. The Python tests start an ephemeral loopback server and a temporary browser profile. A request to an external host fails the browser test. Run them after `node build.mjs`.

```sh
node examples/expand.mjs
node cli.mjs build examples/expanded/RecursorII.glyph -o Proof.ttf --player Replay.html
python qa/independent.py
python qa/tiny.py examples/RecursorII-tiny.html
python qa/axis.py Replay.html
python qa/one.py web Replay.html
python qa/check.py web
python qa/gallery.py web
python qa/forks.py web
python qa/inside.py web
python qa/live.py web
python qa/studio.py web
python qa/authoring.py web
python qa/authoring.py release/GlyphStudio.html flagship
```

The independent check reads the font tables with fontTools and compares all 1,141 positions plus 120 alternate inputs with Python HarfBuzz. The axis test plays the standalone page with scripts disabled. The one-file test exercises the sandboxed player and compares its download to the CLI output. The rest use Playwright and a local Chrome installation. Set `QA_BROWSER` to `msedge` for Edge, or `QA_SITE` to the absolute directory of a different web build. Screenshots, downloads and test outputs stay under `qa/`. The full replay and in-browser prefix checks may take a minute or more.

## Preparing a release

Use an empty destination for each static build to keep old hashed assets out. `ARCADE_SITE` controls the output directory. Once a hostname is selected, set `ARCADE_ORIGIN` to its HTTPS origin before building. This adds an absolute social image, canonical URL and Open Graph URL. Until then the page uses a relative share image and does not assume a domain.

Host the contents of `release/site/` with `index.html` at the root. Routes use URL fragments. Keep the filenames, directories and binary files intact. The optional `_headers` gives short caching to the entry point and long caching to fingerprinted assets. The large font is downloaded in 8 MiB chunks on demand and checked against its digest where Web Crypto is available. Studio uses a worker and WebAssembly for verification. The site needs no database, account, server-side game logic or third-party network requests.

