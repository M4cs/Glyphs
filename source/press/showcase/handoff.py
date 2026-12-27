"""Write screenshots and a private handoff beside the build, outside the site."""
from pathlib import Path
from paths import model_dir
from html import unescape
from xml.etree import ElementTree as ET
import re,hashlib,zipfile,json,shutil,gzip
out=Path('../../outputs').resolve()
s=Path('showcase').resolve()
models=json.loads((s/'release-models.json').read_bytes())
spec=json.loads((model_dir(models[0]['folder'])/'spec.json').read_bytes())
w,h,t=spec['w'],spec['h'],spec['steps']
lines=json.loads((s/'art/lines.json').read_bytes()) if spec.get('channels')==2 else None
wall_count=len(lines['prompts']) if lines else 0
bundle=out/'glyphs.maxbridgland.com-staged.zip'
offline=out/'Glyphs-Preview.html'
for name in ['desktop','mobile']:
    src=s/'check'/(name+'.png')
    dst=out/('Glyphs-Preview'+('-mobile' if name=='mobile' else '')+'.png')
    shutil.copyfile(src,dst)
hashes=[]
def record(label,data):
    hashes.append(f'| {label} | {len(data):,} | `{hashlib.sha256(data).hexdigest()}` |')
for file in [bundle,offline]:record(file.name,file.read_bytes())
transports=[]
with zipfile.ZipFile(bundle) as z:
    home=z.read('index.html').decode('utf-8')
    assert home.encode('utf-8')==(s/'site/index.html').read_bytes()
    rows=re.findall(r'<a class="entry [^"]+" href="([^"]+)" data-id="[^"]+">.*?<b>(.*?)</b><small>(.*?)</small>',home,re.S)
    entries=len(ET.fromstring(z.read('sitemap.xml')))
    assert entries==len(rows)+1==25+len(models)
    count=len(z.filelist)
    expanded=sum(f.file_size for f in z.filelist)
    largest=max(z.filelist,key=lambda f:f.file_size)
    for edition in models:
        path=edition['route']+edition['slug']
        title=edition['slug'].replace('-',' ')
        files=sorted([p for p in z.namelist() if p.startswith(path+'.ttf.gz')],key=lambda p:int('0' if p.endswith('.gz') else p.rsplit('.',1)[-1]))
        woff=z.read(path+'.woff2')
        raw=gzip.decompress(b''.join(z.read(p) for p in files))
        record(title+' TrueType',raw)
        record(title+' WOFF2',woff)
        transports.append(f'| {title} | {len(woff)/1e6:.1f} MB | {len(raw)/1e6:.1f} MB | {len(files)} |')
        del raw,woff
routes='\n'.join('| '+unescape(title)+' | `/'+url+'` | '+unescape(info)+' |' for url,title,info in rows)
checks='\n'.join(hashes)
packages='\n'.join(transports)
extra=''
for m in models[1:]:
    name=m['slug'].replace('-',' ')
    extra+=f"- [Try {name} at {m['width']} × {m['height']} pixels]({m['slug']}.html) or [edit its text without scripts]({m['slug']}-noJS.html).\n"
switch=(' Each resolution link opens the selected prompt with its seed. Switch sizes in the editor to keep your prompt, seed and playback settings. Larger editions take more time to render.' if len(models)==3 else '')
wall_note='The twelve linked pictures are browser captures of actual shaped text. Each opens its precise prompt, seed and final step in the editor. ' if wall_count else ''
edits=f'The capture test opens all {wall_count} examples and verifies {w*h*wall_count:,} pixel centers against the live lab. ' if wall_count else ''
count_text='up to four' if models[0]['quad'] else 'up to three' if models[0]['trio'] else 'two'
association=f'Action words arrange {count_text} subjects, including props, in hand-designed poses. Some vehicles use a separate open-seat pose. ' if spec.get('channels')==2 else ''
compact=[m['slug'].replace('-',' ') for m in models if not m['identity']['includesCheckpoint']]
checkpoint=('For '+' and '.join(compact)+', the WOFF2 contains the executable model and the manifest. The original TTF also includes a separate training checkpoint. ') if compact else ''
camera=' The last two digits of the seed can change the framing. Choose **Fixed shot** to compare seeds at the same framing.' if models[0]['cameras'] else ''
languages=' In **How it works**, try the same scene in English, Spanish, French, German, Italian and Portuguese. The font reads a language tag before each non-English sample. Coverage varies by language.' if models[0]['multilingual'] else ''
text=fr"""# Glyph Arcade for glyphs.maxbridgland.com

**[Open Glyphs](https://glyphs.maxbridgland.com/)** or [visit the Railway URL](https://glyphs-production.up.railway.app/). Both serve the same project. Running this local build leaves DNS and the live service unchanged.

## Preview

- [Open the gallery](Glyphs-Preview.html) in desktop Chrome or Edge. Keep the HTML beside its companion demos and downloads. See the [desktop](Glyphs-Preview.png) and [phone](Glyphs-Preview-mobile.png) screenshots.
- [Try Neuron XL](Neuron-XL.html) or [open its script-free player](Neuron-XL-noJS.html). Select **Realtime** for automatic playback or **Stepped** for individual passes.
{extra}- [Open the game engine](GlyphStudio.html#studio), [fly Slipstream](Slipstream.html) or [watch the Slipstream film](Slipstream-Cut.html).

Pick a scene in the live viewer or cycle through the prompts with the arrows.{switch} Replay the diffusion process or select an individual step. Use **Text** to inspect the same line in a plain font. The whole gallery works with JavaScript disabled. {wall_note}The full apps manage editing, playback and exports.{languages}

Neuron XL has a fixed vocabulary. It uses {len(spec['subjects'])-1:,} subject labels and {len(spec['scenes'])-1:,} scene labels in a {w} × {h} image. Its {w*h*spec.get('channels',1):,} noise characters supply the initial states. The model samples {t} reverse steps in the font. {association}The training data uses variations of illustrated objects and procedural settings. Related words may resolve to the same subject. Unfamiliar words can be approximated or dropped.{camera}

The [complete Glyphs project](https://github.com/M4cs/Glyphs) and [Neuron source repository](https://github.com/M4cs/Neuron.ttf) are private. The [Railway service](https://railway.com/project/46feb362-bfdb-491f-8823-efc4460cba53/service/c23ac385-0da0-426f-93ec-3eeb58dd06b7?environmentId=4e8a3476-4042-49a1-9735-7845e129b7e3) follows the Glyphs main branch. Its Caddy container serves only the static site. The check script in that repository compares the preview to the tracked release.

## Review the actual static package

The [staged ZIP](glyphs.maxbridgland.com-staged.zip) contains the complete static site with no hosting credentials or build step. Extract it into a new directory. From PowerShell in this folder, with Python 3 installed, run the following.

```powershell
Expand-Archive -LiteralPath .\glyphs.maxbridgland.com-staged.zip -DestinationPath .\preview-neuron
python -m http.server 8427 --bind 127.0.0.1 --directory .\preview-neuron
```

Open [the local preview](http://127.0.0.1:8427/) and stop it with Ctrl+C. Serving the extracted directory locally lets the apps load typefaces, game data and the compiler worker.

Keep the document root and paths intact. The ZIP contains {count} files and expands to {expanded/1e6:.1f} MB. Its largest file, `{largest.filename}`, is {largest.file_size/1e6:.1f} MB. On the hosted build, the gallery loads only the XL diffusion model. {checkpoint}The editor joins and decompresses each original TTF on demand.

| Edition | Web font | Original TTF | Gzip pieces |
| --- | ---: | ---: | ---: |
{packages}

## Destinations

The site has {entries} canonical entries including the gallery. The first Neuron model remains at `/neuron/classic/`. The XL editor uses `/neuron/`. Each editor has a script-free companion at `proof.html` in its directory. The game engine is also featured on the landing page.

| Experiment | Address | Action |
| --- | --- | --- |
{routes}

## Local checks

The gallery test compares six prompt outputs and all {t+1} playback settings to the original TrueType font. It checks {w*h*(6+t):,} pixel centers, filters, prompt navigation, text inspection, flight playback and widths from 320 to 1920 pixels. {edits}The route test exercises all {len(rows)} experiments, the Studio build and {8+len(models)} proof pages. The build compares the compiled web font tables to the original TTF and verifies the hashes for the sampler and checkpoint. The archive test checks file contents after ZIP extraction and reassembles each TrueType download. Desktop viewports simulate phones. These automated checks cover desktop Chrome and Edge. Physical phones and Safari remain unverified.

| Item | Bytes | SHA-256 |
| --- | ---: | --- |
{checks}
"""
(out/'Glyphs-Staging.md').write_text(text,encoding='utf-8')
print('Generated Glyphs-Staging.md and both screenshots.')

