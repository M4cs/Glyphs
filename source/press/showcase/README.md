# Glyph Arcade

Build the static gallery for `glyphs.maxbridgland.com` from the original arcade package and the matching Neuron labs. The static build uses Node 22 and Python 3.13 with their standard libraries. It works offline and has no deployment step.

## Live editing

Each active editor previews the final image after a short pause in typing. The preview preserves the cursor, waits for IME composition to finish and reuses the current seed. Uncheck **Live preview** to submit edits manually. Generate, Enter and Replay remain available. Classic enhances only its index and keeps the original editable line available without JavaScript. The proof pages use no scripts.

Run `python source/press/qa/live.py --zips` with Playwright, Chrome and Python to exercise typing on XL, Ultra, Max, Harbor 19 and Trail and check the two extracted downloads. The tests open one page at a time. Run `python source/press/qa/classic_live.py` to check the Classic editor and its script-free fallback.

## Harbor and Trail

The gallery ships the checked programs from `site/neuron/{harbor,harbor-19,trail}`. The file list and SHA-256 pins are in `art/latent-release.json`. Run `python source/rebuild.py` from the repository root to verify the complete public tree and the original TTFs inside all three offline kits. The standalone gallery preview links these models to the live domain. Their ZIP downloads work independently of the preview. Keep training records, model selection logs, caches and weights outside the release. Preserve the photographer credits, Commons collection attribution, metadata license, Microsoft and WordNet terms whenever replacing a model.

Harbor 85 uses 20 native captures. Match each to its full line in `inputs.txt`. The first is `preview.png` and the rest follow in input order from `sample-01.png` to `sample-19.png`. Harbor 19 has its original 19 captures. Include those stills in the respective offline kits. Never put live font spans inside the thumbnail grids.

The homepage displays six Harbor 85 inputs. The first four stage captures for each are `pass-{index}-{stage}.png` for stages 0, 4, 8 and 12. The last is the corresponding final capture above. The edit link includes the version, prompt and seed. Older share links starting with `#prompt=` still open the original 19-subject model. The first render downloads no inference fonts. XL and the language panel load on request.

Run `python source/press/qa/harbor85.py --kit` to test the six live links, gallery steps, deferred font loading, web and offline proofs, all the final frames, copied URLs and live editing. The optional `--reference` argument accepts a NumPy array of 20 × 17 RGB frames at 192 × 128 from the numerical reference. Use `python source/press/qa/latent.py` to check Harbor 19 and Trail.

## Rebuild the preview

Start in `~/glyphs/source/press` and keep the earlier gallery ZIP at `~/glyphs/outputs/glyphs.maxbridgland.com.zip`. Use a Python interpreter with assertions enabled.

```powershell
python -B showcase/stage.py --data-root ../../Neuron.ttf/diffusion --max
```

This writes the self-contained landing page to `../../outputs/Glyphs-Preview.html` and the complete static site to `../../outputs/glyphs.maxbridgland.com-staged.zip`. Neither file changes the original package. The landing page works from disk. Follow its links with the companion demos and downloads in the same folder. Add `--strict` to check all those filenames.

A private review copy of the ZIP is unpacked into `showcase/unpacked/`. Serve that directory on loopback so the experiments can fetch local fonts, media and the compiler worker.

```powershell
python -m http.server 8427 --bind 127.0.0.1 --directory showcase/unpacked
```

Open [the local gallery](http://127.0.0.1:8427/) in desktop Chrome or Edge. Stop the server with Ctrl+C.

## Inputs

- `../../outputs/glyphs.maxbridgland.com.zip` contains the previous games, compiler, media, UI fonts, libraries and licenses. `seed.py` checks the archive’s SHA-256 against its recorded value before importing anything.
- `--data-root` or `GLYPHS_DATA` selects the folder that contains `xl/out/`, `hd/out/` and `max/out/`. The default is `diffusion/` beside `showcase/`. Use `--model NAME --ultra NAME --max NAME` when those model folders have different names. Each needs `spec.json` and the matching `noise.txt`. They can also be directly inside the model folder. An uncompressed `Neuron.ttf` in the same location enables an additional identity check.
- `--lab-root` or `GLYPHS_LAB` selects the laboratory build directory. The default is `lab/` under the data root. The XL build lives directly in `editions/site/`, with Ultra and Max under `editions/site/ultra/` and `editions/site/max/`. Each needs `index.html`, `proof.html`, its `.woff2` font and the matching `.ttf.gz` download or numbered parts starting at `.ttf.gz.1`. For offline distribution, put the six standalone HTML files in `../../outputs/` beside the gallery. To replay a historical release with separate `out/site/` and `ultra/site/` inputs, omit `--max`.
- The gallery source consists of `*.mjs`, `prompts.json`, `home.html`, `home.css`, `art/` and the Python scripts described here. Keep `paths.py` and `paths.mjs` beside the build scripts. The generated folders `seed/`, `site/`, `draft/`, `check/` and `unpacked/` can be recreated.
- `prompts.json` holds the six live examples and the twelve prompt and seed pairs for the linked contact sheet. The language and framing examples appear with compatible lab builds. The gallery plays Neuron XL and Slipstream as live text. The six scene names switch between the first model’s prompts using native radio buttons. The arrows and keyboard control the same group. Each size link keeps the selected prompt and seed. The labeled captures in the contact sheet, gallery thumbnails and social previews are separate browser screenshots. The link on each contact image opens that exact prompt, seed and step in the editor.

## Validation

`build.mjs` runs `verify-fonts.mjs` to decompress the web fonts and compare their executable tables with the TrueType downloads. The web build may omit the separate training checkpoint in `DIFW`. Its manifest in `DIFS` must still match the original, including hashes for the model checkpoint and substitution table. Caddy serves each WOFF2 as a single file. The archive checks that WOFF2 files stay below 100 MiB and the three offline kits stay below 32 MiB. Other assets, including individual TTF download parts, stay below 25 MiB.

`archive.py` checks internal links, fragments, model settings, social cards, canonical addresses, unchanged game files, the script-free pages and every TTF download. It writes the release allowlist into the ZIP and reads the entire archive back. Review the ZIP for distribution. Working folders can retain extra files from earlier builds.

## Refresh the examples or run browser checks

These optional steps use the adjacent `qa/browser.py` helper, Python Playwright and Pillow, and installed desktop Chrome or Edge. The browser only needs local file and loopback access. The scripts use the matching raw TTF if present, otherwise they reassemble it in `showcase/check/original/` from the lab’s download.

```powershell
python -B showcase/stage.py --data-root ../../Neuron.ttf/diffusion --max --refresh --qa --edge --strict
```

- `--refresh` runs `share.mjs`, `contact.py` and `capture.py` to replace the recorded captures and hashes. Run this after changing the lab, model or prompt list. Inspect the new contact sheet before sharing.
- `--qa` runs `qa.py`, `interaction.py`, `wall.py` and `routes.py` in Chrome. They compare rendered pixel centers with the original TTF across all six examples and every PLAY position, exercise both players with scripts disabled, review responsive widths, check localized prompts and framing when available, compare the captured examples with the live editor, and open all experiments and proofs. They also wait for a successful Studio build, compare downloaded font bytes and verify that editing three letters changes the bank of the ship in the Slipstream film. `handoff.py` writes screenshots and `Glyphs-Staging.md` beside the preview, outside the ZIP.
- After Chrome finishes, run `python -B showcase/firefox.py archive` to compare native Firefox rendering. It checks the color at each cell center and looks for seams across boundaries between identical cells. Set `FIREFOX` to the full binary path if it is outside the standard installation directory.
- `--edge` repeats the main browser and destination tests in Edge. `--strict` also checks local companion links and tests offline examples during browser QA.
- `--draft` accepts uncompressed test labs, writes a working copy under `showcase/draft/` and leaves the release ZIP and offline preview untouched. Omit `--strict` in this mode. Combining `--draft` with `--refresh` still updates the recorded art.
