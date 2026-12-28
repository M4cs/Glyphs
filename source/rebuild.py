"""Recreate the static release in a scratch tree from a clean checkout.

The only project inputs are the release files, the gallery compiler, and five
superseded baseline files. The separate Neuron training checkout is optional.
"""
from __future__ import annotations
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
SOURCE = ROOT / 'source'
SNAPSHOT = SOURCE / 'release'
BASELINE = 'glyphs.maxbridgland.com.zip'
PACKAGE = 'glyphs.maxbridgland.com-staged.zip'


def digest(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def baseline(showcase, output):
    """Recover the 161-file game collection without another copy of the games."""
    spec = json.loads((SNAPSHOT / 'baseline.json').read_bytes())
    scratch = showcase / 'seed'
    names = []
    with zipfile.ZipFile(output / BASELINE, 'w') as archive:
        for key, checksum, stamp in spec['files']:
            if not re.fullmatch(r'[A-Za-z0-9_.\-/]+', key) or '..' in key or key.startswith('/'):
                raise ValueError('Unsafe archive name')
            original = SNAPSHOT / 'original' / key
            if not original.is_file():
                original = SITE / key.replace('neuron/', 'neuron/classic/')
            data = original.read_bytes()
            if hashlib.sha256(data).hexdigest() != checksum:
                raise ValueError(f'The original game file changed: {key}')
            entry = zipfile.ZipInfo(key, date_time=tuple(stamp))
            entry.create_system, entry.external_attr = 0, 2176188416
            archive.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=7)
            target = scratch / key
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            names.append(key)
    if len(set(names)) != len(names):
        raise ValueError('Duplicate baseline files')
    (showcase / 'baseline.json').write_text(json.dumps(sorted(names)), encoding='utf-8')
    if digest(output / BASELINE) == spec['sha256']:
        print(f'Original arcade ZIP verified with {len(names)} files.')
    else:
        # Different zlib releases can encode the same members differently.
        print('Compression differs. Every individual game file passed its SHA-256 check.')


def laboratory(root, key, lab, route, slug, suffix=''):
    """Use the exact trained checkpoint packaged with this release, offline."""
    source = SITE / route
    target = root / 'lab' / lab / 'site' / suffix
    target.mkdir(parents=True)
    # Preserve mixed newlines from the editor's embedded CSS and JavaScript.
    # Universal newline conversion would change the editor hashes on rebuild.
    text = (source / 'index.html').read_bytes().decode('utf8')
    cfg = json.loads(re.search(r'\bconst cfg=(\{[^\n]+\})', text)[1])
    if cfg['slug'] != slug or not cfg['compressed']:
        raise ValueError('Mismatched lab configuration')
    # Discard metadata injected by build.mjs. The next build restores it.
    text, changed = re.subn(
        r'<link rel="canonical"[^\n]+\n(?:<meta (?:property="og:|name="twitter:card")[^\n]+\n){6}(?=<title>)',
        '', text, count=1)
    if changed != 1:
        raise ValueError('Review the gallery metadata before rebuilding')
    (target / 'index.html').write_bytes(text.encode('utf8'))
    pieces = [slug + '.ttf.gz' + ('.' + str(i+1) if cfg['shards'] > 1 else '')
              for i in range(cfg['shards'])]
    for name in ('proof.html', slug + '.woff2', *pieces):
        shutil.copyfile(source / name, target / name)
    ttf = gzip.decompress(b''.join((source / p).read_bytes() for p in pieces))
    if len(ttf) != cfg['bytes']:
        raise ValueError(f'Damaged TrueType transport for {slug}')
    count = struct.unpack_from('>H', ttf, 4)[0]
    directory = (struct.unpack_from('>4sIII', ttf, 12+16*i) for i in range(count))
    _, _, start, length = next(t for t in directory if t[0] == b'DIFS')
    spec = json.loads(ttf[start:start+length])['spec']
    model = root / key / 'out'
    model.mkdir(parents=True)
    (model / 'spec.json').write_text(json.dumps(spec), encoding='utf8')
    (model / 'noise.txt').write_text(cfg['noise'], encoding='ascii')
    print(slug, 'recovered from', len(pieces), 'parts, SHA-256', hashlib.sha256(ttf).hexdigest())


def rebuild(folder, destination):
    output = folder / 'outputs'
    output.mkdir()
    press = folder / 'source' / 'press'
    gallery = press / 'showcase'
    gallery.mkdir(parents=True)
    sources = SOURCE / 'press' / 'showcase'
    for pattern in ('*.mjs', '*.py', 'prompts.json', 'home.css', 'home.html'):
        for file in sources.glob(pattern):
            shutil.copyfile(file, gallery / file.name)
    shutil.copytree(sources / 'art', gallery / 'art')
    baseline(gallery, output)
    data = folder / 'models'
    unified = (SITE / 'neuron/max/index.html').is_file()
    if unified:
        laboratory(data, 'xl', 'editions', 'neuron', 'Neuron-XL')
        laboratory(data, 'hd', 'editions', 'neuron/ultra', 'Neuron-Ultra', 'ultra')
        laboratory(data, 'max', 'editions', 'neuron/max', 'Neuron-Max', 'max')
    else:
        laboratory(data, 'xl', 'out', 'neuron', 'Neuron-XL')
        laboratory(data, 'hd', 'ultra', 'neuron/ultra', 'Neuron-Ultra')
    # Each member passed the baseline hash check, even if zlib differs.
    env = {**os.environ, 'GLYPHS_RELEASE_SITE': str(SITE), 'GLYPHS_DATA': str(data), 'GLYPHS_LAB': str(data / 'lab'), 'MAX_MODEL': ''}
    options = ['--model=xl', '--ultra=hd']
    if unified:
        options.append('--max=max')
    for command in (['node', 'showcase/build.mjs', *options],
                    [sys.executable, '-B', 'showcase/archive.py', 'pack']):
        subprocess.run(command, cwd=press, check=True, env=env)
    built = gallery / 'unpacked'
    def index(path):
        return {str(p.relative_to(path)): digest(p) for p in path.rglob('*') if p.is_file()}
    live, fresh = index(SITE), index(built)
    delta = sorted(k for k in set(live) | set(fresh) if live.get(k) != fresh.get(k))
    if destination:
        destination.mkdir(parents=True)
        shutil.copytree(built, destination / 'site')
        for name in (PACKAGE, 'Glyphs-Preview.html'):
            shutil.copyfile(output / name, destination / name)
        print('Wrote the candidate to', destination)
    if delta:
        print('Changes against the tracked release:', ', '.join(delta))
        if not destination:
            raise SystemExit(1)
    else:
        print(f'Reproduced {len(live)} release files byte for byte.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--to', type=Path, help='Write a candidate to a new directory outside site/')
    args = parser.parse_args()
    if not __debug__:
        parser.error('Keep assertions enabled')
    if not shutil.which('node'):
        parser.error('Install Node.js 22 or newer')
    if args.to:
        dest = args.to.expanduser().resolve()
        if dest.exists() or dest.is_relative_to(SITE.resolve()):
            parser.error('Choose a new directory outside site/')
    else:
        dest = None
    with tempfile.TemporaryDirectory(prefix='glyphs-build-') as tmp:
        rebuild(Path(tmp), dest)


if __name__ == '__main__':
    main()
