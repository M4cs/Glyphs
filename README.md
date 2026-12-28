# Glyphs

Interactive TrueType experiments by Max Bridgland. The gallery opens with two 192 × 128 latent diffusion fonts. [Harbor](https://glyphs.maxbridgland.com/neuron/harbor/) learned from photographs and a larger offline model. [Trail](https://glyphs.maxbridgland.com/neuron/trail/) combines characters, actions, objects and settings in pixel art. Try changing [one character of a portrait](https://glyphs.maxbridgland.com/neuron/harbor/one.html) with JavaScript off.

Both editors prepare a line of text containing a prompt and seeded noise. OpenType handles the masked sampling and color drawing. **Copy link** preserves the prompt and seed in the address fragment. **Get .ttf** downloads a ZIP containing the original TrueType font, editor, script-free player, inputs, notices and checksums. Extract it first and open `index.html` or `proof.html`. Each font has a finite vocabulary and can miss or substitute details.

The earlier XL model still runs directly on the gallery page. Start with the blue toad in **Drive**. Choose **Dream** to put that driver inside a bird’s thought bubble, then **Paint** for a bear painting a rabbit eating a carrot. **Duet**, **Chase** and **Magic** show other ways to combine subjects. Select **Replay** to watch the diffusion passes, choose a step to inspect the image, or use **Text** to reveal the prompt, seed and noise characters. Follow a picture to the editor, or open **Run without JS** to edit the string directly.

The second feature is the TrueType game engine. Play Slipstream, switch the font off to see its input, or build a game in Glyph Studio. The collection has 29 entries including the editable Slipstream film and the earlier models.

**[Open Glyphs](https://glyphs.maxbridgland.com/)** · [Railway URL](https://glyphs-production.up.railway.app) · [Manage the deployment](https://railway.com/project/46feb362-bfdb-491f-8823-efc4460cba53/service/c23ac385-0da0-426f-93ec-3eeb58dd06b7?environmentId=4e8a3476-4042-49a1-9735-7845e129b7e3)

## Run the exact site

From the root of this repo, with Python installed, run

```sh
python -m http.server 8427 --bind 127.0.0.1 --directory site
```

Open [the gallery](http://127.0.0.1:8427/) in desktop Chrome or Edge. Serve the folder over HTTP so font downloads, the compiler worker and game assets resolve correctly.

| Experiment | Local URL |
| --- | --- |
| Harbor · 192 × 128 | [Editor](http://127.0.0.1:8427/neuron/harbor/) · [One character](http://127.0.0.1:8427/neuron/harbor/one.html) · [No-script proof](http://127.0.0.1:8427/neuron/harbor/proof.html) |
| Trail · 192 × 128 | [Editor](http://127.0.0.1:8427/neuron/trail/) · [No-script proof](http://127.0.0.1:8427/neuron/trail/proof.html) |
| Neuron XL · 72 × 48 | [Editor](http://127.0.0.1:8427/neuron/) · [No-script proof](http://127.0.0.1:8427/neuron/proof.html) |
| Neuron Ultra · 96 × 64 | [Editor](http://127.0.0.1:8427/neuron/ultra/) · [No-script proof](http://127.0.0.1:8427/neuron/ultra/proof.html) |
| Neuron Max · 144 × 96 | [Editor](http://127.0.0.1:8427/neuron/max/) · [No-script proof](http://127.0.0.1:8427/neuron/max/proof.html) |
| Game engine | [Studio](http://127.0.0.1:8427/studio/) · [Dungeon II](http://127.0.0.1:8427/dungeon-ii/) · [Recursor II](http://127.0.0.1:8427/recursor-ii/) |
| 3D experiments | [Slipstream](http://127.0.0.1:8427/flight/) · [Facet](http://127.0.0.1:8427/facet/) · [Orbit](http://127.0.0.1:8427/orbit/) · [Playable cut](http://127.0.0.1:8427/film/) |

## Verify the latent models

The two self-contained editions are tracked in `site/neuron/harbor` and `site/neuron/trail`. The gallery compiler copies only files pinned by `source/press/showcase/art/latent-release.json`. Its release checks verify every file, the hashes of both original TTFs in the downloads and the noise strings in the proofs. The captures on the gallery open the real editors. No training material is needed to run or rebuild the site.

For an additional browser check, install Playwright for Python, Pillow and Chrome, then run `python source/press/qa/latent.py`. This exercises both editors, script-free rendering, text inspection, share links, the one-character intervention and both offline kits in temporary browser profiles.

## Rebuild from a clean clone

Use Python 3.11+ and Node.js 22. These commands use only standard libraries and require no credentials or network. Run them from the repository root.

```sh
python source/rebuild.py
python source/rebuild.py --to outputs/review
```

The first command builds in a temporary directory and checks every file against `site/`. The second writes a candidate to a new directory, including a full static tree, a site ZIP and the offline gallery page. Run the local server with `--directory outputs/review/site` to test that candidate. Its offline gallery links expect the original standalone apps alongside the HTML. The complete static tree works independently of those optional files.

The build recovers the earlier 161-file collection from unchanged assets in `site/` plus five superseded files and a hash manifest under `source/release/`. It reassembles all three original training checkpoints from the bundled font downloads and reads their model specifications. It then runs the gallery generator and checks the fonts, links, original games and ZIP members. The static tree serves as the release record for the trained fonts, apps and game assets, so leave it intact while editing the gallery. Review the proposed changes before replacing files in `site/`.

## Projects

- [Gallery generator](source/press/showcase/README.md) contains the layout, prompt choices, contact-sheet art and local browser checks. The landing page works with JavaScript disabled. The hero, language comparison and Slipstream demo shape actual text. The strip of twelve labeled previews uses browser captures of the actual font. Each links to its original prompt and seed. The astronaut’s dream link opens Max with a tiger riding a bicycle in a thought bubble.
- [Glyph Arcade](Glyph-Arcade/README.md) includes the game compiler, Studio, examples, release fonts, world generators, authoring documentation and tests. The compact project files use the embedded artwork of the matching Recursor II font. When rebuilding the standalone arcade without a local cover cache, follow its production guide to regenerate covers.
- [Facet SDK](Facet-SDK/README.md) contains the 3D compiler, import tools, samples, proofs and demos.
- [Earlier image experiments](source/press/diffusion/) include Dither, Vista and Atlas with model inputs and reusable trained artifacts. [Shared font code](source/press/glyph/) builds their OpenType tables.
- [Neuron.ttf](https://github.com/M4cs/Neuron.ttf/tree/c3948f38c336c981fa500f381b6320740487a3f3) is an independent private repository for the XL, Ultra and Max model compilers and training source. Check out commit `c3948f38c336c981fa500f381b6320740487a3f3` in a separate working tree for model development. The optional local `Neuron.ttf/` directory is ignored here. Railway needs no private submodule or access to that repository.

All three editions use the same prompt grammar and support the same subjects, actions and settings. Select a size under the title to keep the selected prompt and seed. The controls in the lab also carry your playback preferences. A larger model has its own noise grid and takes more time to render.

OpenType rules match known words and arrange up to four subjects, including props, in hand-designed poses. As the text is shaped, the font samples from learned probability tables over 16 denoising steps. It has a finite vocabulary of 2,062 subject labels and 144 settings. Related words can share a label, and the font can substitute or skip unfamiliar words.

The WOFF2 files retain the runtime tables. Each editor can reassemble its original TrueType file, including its separate training checkpoint, from numbered binary download parts. The numbered parts must remain byte-identical and must never be tagged as independently gzip-encoded HTTP content.

## Deployment

The dedicated Railway project is **Glyphs** in the personal workspace. Its **glyphs** Website follows `M4cs/Glyphs` on `main`. Railway builds the root `Dockerfile` and runs Caddy on `PORT` with `/` as the health check. The Docker build context includes the Caddy configuration and the checked website only. The public document root is `/srv`, populated only from `site/`. Directory redirects preserve relative font paths, and native byte ranges let players seek through the MP4s. Railway handles HTTPS. This mode uses a running container.

To update the site, verify the candidate first, then commit the reviewed `site/` changes to `main`. The nested model checkout, standalone outputs, archives, reports and transient build directories stay local. For a container-level check before pushing, run the following from this repository with Docker.

```sh
docker build -t glyphs-preview .
docker run --rm -e PORT=8080 -p 127.0.0.1:8080:8080 glyphs-preview
```

The canonical domain `glyphs.maxbridgland.com` and the Railway URL point to the same service. A deployment to `main` updates both. DNS and domain linking are managed separately.

Run the release checks after a deployment. Add `--full` to download and compare every public asset with the local tree, including both videos.

```sh
python source/smoke.py https://glyphs-production.up.railway.app
```

Third-party notices are packaged with the [website](site/licenses.txt), [arcade](Glyph-Arcade/notices/) and the individual source projects.
