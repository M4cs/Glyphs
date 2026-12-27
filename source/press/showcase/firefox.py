"""Check seam-free font rendering in native Firefox against the Chromium QA capture."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'qa'))
from browser import local

def capture(site, target):
    executable = os.environ.get('FIREFOX') or shutil.which('firefox')
    if not executable:
        executable = Path(os.environ.get('ProgramFiles', '')) / 'Mozilla Firefox' / 'firefox.exe'
    if not Path(executable).is_file():
        raise SystemExit('Set FIREFOX to the path of an installed desktop Firefox binary.')
    with local(site) as url, TemporaryDirectory(prefix='glyphs-firefox-') as profile:
        prefs = {
            'browser.shell.checkDefaultBrowser': False,
            'datareporting.healthreport.uploadEnabled': False,
            'toolkit.telemetry.enabled': False,
            'browser.startup.homepage_override.mstone': 'ignore',
            'browser.tabs.warnOnClose': False,
            'javascript.enabled': False,
            'network.proxy.type': 1,
            'network.proxy.http': '127.0.0.1',
            'network.proxy.http_port': 1,
            'network.proxy.ssl': '127.0.0.1',
            'network.proxy.ssl_port': 1,
            'network.proxy.no_proxies_on': '127.0.0.1,localhost',
        }
        text = '\n'.join(f'user_pref("{k}",{json.dumps(v)});' for k, v in prefs.items())
        (Path(profile) / 'user.js').write_text(text, encoding='ascii')
        opts = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}
        subprocess.run([str(executable), '-headless', '-no-remote', '-profile', profile,
                        '--window-size', '1440,960', '--screenshot', str(target), url],
                       check=True, timeout=120, **opts)


def inspect(file, columns, rows):
    with Image.open(file) as shot:
        screen = shot.convert('RGB')
    # Find the bottom of the dark command bar. Firefox and Chrome reserve
    # different widths for scrollbars even at the same 1440 × 960 viewport.
    bar = []
    for y in range(100, 250):
        xs = [x for x in range(screen.width // 3, screen.width)
              if screen.getpixel((x, y)) == (16, 23, 34)]
        if len(xs) > screen.width * .35:
            bar.append((y + 1, xs[0], xs[-1] + 1))
    if not bar:
        raise ValueError('Check the hero layout in ' + str(file))
    top, left, right = bar[-1]
    height = round((right - left) * rows / columns)
    xs = [left + int((i + .5) * (right - left) / columns) for i in range(columns)]
    ys = [top + int((j + .5) * height / rows) for j in range(rows)]
    centers = [screen.getpixel((x, y)) for y in ys for x in xs]
    if len(set(centers)) < 4:
        raise ValueError('The hero failed to render')
    flat, seams, worst = 0, 0, 0
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            color = screen.getpixel((x, y))
            for dx, dy in ((1, 0), (0, 1)):
                if i + dx >= columns or j + dy >= rows:
                    continue
                u, v = xs[i + dx], ys[j + dy]
                if screen.getpixel((u, v)) != color:
                    continue
                # A boundary between two identical pixels must also be flat.
                error = max(abs(a - b) for k in range(1, u - x + v - y)
                            for a, b in zip(color, screen.getpixel((x + k * dx, y + k * dy))))
                flat += 1
                seams += error > 3
                worst = max(error, worst)
    print(file.name, 'flat boundaries', flat, 'seams over 3 levels', seams, 'max error', worst)
    if flat < columns * rows // 3 or seams:
        raise ValueError('Check the font rasterization in ' + str(file))
    return centers


def main():
    draft = 'draft' in sys.argv
    site = HERE / ('draft' if draft else 'unpacked' if 'archive' in sys.argv else 'site')
    info = json.loads((HERE / ('draft-models.json' if draft else 'release-models.json')).read_bytes())[0]
    chrome, firefox = (HERE / 'check' / name for name in ('desktop.png', 'firefox.png'))
    if not chrome.is_file():
        raise SystemExit('Run qa.py with the same target in Chrome first.')
    capture(site, firefox)
    a, b = [inspect(f, info['width'], info['height']) for f in (chrome, firefox)]
    count = sum(x != y for x, y in zip(a, b))
    if count:
        raise ValueError(f'{count} cell centers differ. Confirm both captures use the same build.')
    print('All', len(a), 'cell centers match in Firefox and Chrome.')


if __name__ == '__main__':
    main()
