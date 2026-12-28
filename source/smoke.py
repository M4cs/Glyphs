"""Read-only release checks for the public Glyph Arcade origin."""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from xml.etree.ElementTree import parse
import argparse
import gzip

SITE = Path(__file__).resolve().parents[1] / 'site'
TYPES = {
    '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.css': 'text/css',
    '.mp4': 'video/mp4', '.html': 'text/html', '.png': 'image/png',
    '.webp': 'image/webp', '.jpg': 'image/jpeg',
}


def check(origin, full):
    def get(path, status=200, headers=None):
        req = Request(origin + path, headers={
            'Accept-Encoding': 'identity', 'User-Agent': 'GlyphArcade-ReleaseCheck/1.0',
            **(headers or {}),
        })
        try:
            r = urlopen(req, timeout=120)
        except HTTPError as err:
            r = err
        with r:
            final = urlsplit(r.geturl())
            if final.netloc != urlsplit(origin).netloc:
                raise ValueError(f'{path} went to another host')
            if r.status != status:
                raise ValueError(f'{path} returned {r.status}, expected {status}')
            body = r.read()
            if r.headers.get('Content-Encoding') == 'gzip':
                body = gzip.decompress(body)
            return body, final.path, r.headers

    def match(file):
        local = file.relative_to(SITE).as_posix()
        url = '/' + local.removesuffix('index.html')
        body, final, headers = get(url)
        if final != url:
            raise ValueError(f'{url} redirected to {final}')
        if sha256(body).digest() != sha256(file.read_bytes()).digest():
            raise ValueError(f'Bytes differ for {url}')
        mime = headers.get_content_type()
        if file.suffix in TYPES and mime != TYPES[file.suffix]:
            raise ValueError(f'{url} has media type {mime}')
        if file.suffix == '.js' and mime not in ('text/javascript', 'application/javascript'):
            raise ValueError(f'{url} has media type {mime}')
        if '.ttf.gz.' in file.name:
            if headers.get('Content-Encoding'):
                raise ValueError(f'{url} has unexpected Content-Encoding')
            if mime != 'application/octet-stream':
                raise ValueError(f'{url} has media type {mime}')
        return len(body)

    manifest = parse(SITE / 'sitemap.xml')
    pages = [urlsplit(row[0].text).path for row in manifest.getroot()]
    print('Checking', len(pages), 'canonical routes on', origin, flush=True)
    for route in [p.rstrip('/') for p in pages if p.startswith('/neuron/')] + ['/studio', '/flight']:
        _, final, _ = get(route)
        if final != route + '/':
            raise ValueError(f'Relative URLs require a slash after {route}')
    for route in ('/not-a-glyph/', '/README.md', '/source/rebuild.py'):
        body, _, _ = get(route, 404)
        if body != (SITE / '404.html').read_bytes():
            raise ValueError(f'Missing custom 404 on {route}')
    for video in sorted(SITE.rglob('*.mp4')):
        route = '/' + video.relative_to(SITE).as_posix()
        chunk, _, headers = get(route, 206, {'Range': 'bytes=0-63'})
        if headers.get('Content-Range') != f'bytes 0-63/{video.stat().st_size}':
            raise ValueError(f'Bad range response on {route}')
        with video.open('rb') as stream:
            if chunk != stream.read(64):
                raise ValueError(f'Video header mismatch on {route}')
    files = {SITE / url[1:] / 'index.html' for url in pages}
    files.update(SITE.rglob('proof.html'))
    files.update(SITE.rglob('*.woff2'))
    for slug in ('harbor', 'harbor-19', 'trail'):
        files.update(p for p in (SITE / 'neuron' / slug).rglob('*') if p.is_file())
    files.update(SITE.rglob('*.ttf.gz.*'))
    files.update((SITE / 'arcade').rglob('*.js'))
    if full:
        files.update(f for f in SITE.rglob('*') if f.is_file() and f.name not in ['_headers', '404.html'])
    with ThreadPoolExecutor(max_workers=4) as pool:
        sizes = list(pool.map(match, sorted(files)))
    print(f'Verified {len(sizes)} files, {sum(sizes):,} decoded bytes, both media ranges, redirects and 404s.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin', help='The HTTPS origin serving this release')
    parser.add_argument('--full', action='store_true', help='Download and compare every public asset')
    args = parser.parse_args()
    origin = args.origin.rstrip('/')
    parsed = urlsplit(origin)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.path or parsed.query or parsed.fragment
            or parsed.username or parsed.password):
        parser.error('Expected an HTTPS origin without a path or credentials')
    check(origin, args.full)


if __name__ == '__main__':
    main()
