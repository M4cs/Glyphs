"""Build the local gallery and its static ZIP. No deploy or remote operations."""
from pathlib import Path
import argparse, os, re, shutil, subprocess, sys

HERE=Path(__file__).resolve().parent
PRESS=HERE.parent
def folder(s):
    if not re.fullmatch('[a-zA-Z0-9_-]+',s):raise argparse.ArgumentTypeError('Choose a model folder name')
    return s

def run():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data-root',type=Path,help='Model parent directory. Defaults to GLYPHS_DATA or showcase/../diffusion')
    parser.add_argument('--lab-root',type=Path,help='Lab containing editions/site or the historical out/site and ultra/site. Defaults to GLYPHS_LAB or <data-root>/lab')
    parser.add_argument('--model',type=folder,default='xl',help='Primary model folder')
    parser.add_argument('--ultra',type=folder,default='hd',help='Ultra model folder')
    parser.add_argument('--max',type=folder,default='',nargs='?',const='max',help='Include Max from the unified labs, optionally using a custom model folder')
    parser.add_argument('--refresh',action='store_true',help='Recapture the wall, previews and social images with local Chrome')
    parser.add_argument('--qa',action='store_true',help='Test the extracted archive in local Chrome and prepare screenshots')
    parser.add_argument('--edge',action='store_true',help='Repeat the main browser checks in Edge after Chrome')
    parser.add_argument('--strict',action='store_true',help='Require every offline companion beside the preview')
    parser.add_argument('--draft',action='store_true',help='Allow local raw labs. Write a draft only, leaving release outputs untouched')
    a=parser.parse_args()
    if a.draft and a.strict:parser.error('Use --strict on the full package')
    if not __debug__:parser.error('Enable Python assertions for byte and link verification')
    if a.data_root:os.environ['GLYPHS_DATA']=str(a.data_root.expanduser().resolve())
    elif 'GLYPHS_DATA' in os.environ:os.environ['GLYPHS_DATA']=str(Path(os.environ['GLYPHS_DATA']).expanduser().resolve())
    if a.lab_root:os.environ['GLYPHS_LAB']=str(a.lab_root.expanduser().resolve())
    elif 'GLYPHS_LAB' in os.environ:os.environ['GLYPHS_LAB']=str(Path(os.environ['GLYPHS_LAB']).expanduser().resolve())
    os.environ.update(MODEL=a.model,ULTRA=a.ultra,MAX_MODEL=a.max,QA_BROWSER='chrome')
    from paths import DATA,LAB,OUTPUTS,model_dir,raw_font,lab_dir
    editions=[(a.model,'Neuron-XL'),(a.ultra,'Neuron-Ultra')]
    if a.max:editions.append((a.max,'Neuron-Max'))
    elif (lab_dir('Neuron-XL')/'max/index.html').is_file():
        parser.error('Use --max with the unified three-model lab')
    node=shutil.which('node')
    if not node:parser.error('Node is required')
    for key,edition in editions:
        source=lab_dir(edition)
        for file in [model_dir(key)/'spec.json',model_dir(key)/'noise.txt',source/'index.html',source/'proof.html']:
            if not file.is_file():parser.error('Missing input '+str(file))
    def cmd(*args):
        print('Running',args[1],*args[2:],flush=True)
        subprocess.run(args,cwd=PRESS,check=True)
    def py(script,*args):cmd(sys.executable,'showcase/'+script+'.py',*args)
    print('Models',DATA,'\nLabs',LAB,flush=True)
    py('seed')
    if a.refresh:
        for name,edition in editions:
            font=raw_font(name,edition)
            if font!=model_dir(name)/'Neuron.ttf':
                target=HERE/'check'/'original'/name/'Neuron.ttf'
                target.parent.mkdir(exist_ok=True,parents=True)
                if font!=target:shutil.copyfile(font,target)
        cmd(node,'showcase/share.mjs',*(e[0] for e in editions))
        py('contact','--record')
        py('capture','share')
    cmd(node,'showcase/build.mjs','--model='+a.model,'--ultra='+a.ultra,*(['--max='+a.max] if a.max else []),*(['--draft'] if a.draft else []))
    if not a.draft:py('archive','pack',*(['strict'] if a.strict else []))
    if a.qa or a.edge:
        mode='draft' if a.draft else 'archive'
        py('qa',mode,*(['offline'] if a.strict else []))
        py('interaction',mode)
        py('wall',mode)
        if a.strict:py('wall','offline','small')
        py('routes',mode)
        if a.edge:
            os.environ['QA_BROWSER']='msedge'
            py('qa',mode)
            py('routes',mode)
        if not a.draft:py('handoff')
    print('Prepared local files in',HERE/'draft' if a.draft else OUTPUTS,flush=True)

if __name__=='__main__':
    try:run()
    except subprocess.CalledProcessError as exc:raise SystemExit(exc.returncode)

