"""Offline art pipeline. Keep one Blender scene per process to isolate cameras."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--blender', default=os.environ.get('BLENDER', 'blender'))
parser.add_argument('--plan', action='store_true', help='Only print the build commands')
parser.add_argument('--pack-only', action='store_true', help='Reuse existing rendered stills')
options = parser.parse_args()


def run(*args):
    cmd = [str(a) for a in args]
    print(subprocess.list2cmdline(cmd), flush=True)
    if not options.plan:
        subprocess.run(cmd, cwd=root, check=True)


def scene(name, *flags):
    run(options.blender, '--background', '--factory-startup', '--python-exit-code', 1,
        '--python', 'world/' + name + '.py', '--', *flags)


if not options.plan:
    for directory in ('cars', 'cockpit', 'desk', 'drive', 'isle', 'ruin', 'type', 'wyrm'):
        (root / 'world' / 'out' / directory).mkdir(parents=True, exist_ok=True)

run(sys.executable, 'world/letters.py')
if not options.pack_only:
    scene('ruin')
    scene('actors', '--gun')
    scene('actors', '--drone')
    scene('drive')
    scene('coupe')
    scene('grove', '--base')
    scene('grove', '--town')
    scene('grove', '--floats')
    scene('wyrm')
    scene('desk')
run('node', 'world/sky.mjs')
run('node', 'world/plates.mjs', 'ruin', 112, 3072, 81)
run('node', 'world/plates.mjs', 'drive', 337, 768, 81)
run('node', 'world/assets.mjs', 'vault', 'drive', 'isle', 'ending')
print('Run the four game generators next, as described in docs/PRODUCTION.md.')

