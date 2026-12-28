"""Check local links, assets and model transport. Write only the exact staged allowlist."""
from pathlib import Path
from collections import Counter
from paths import model_dir
from html.parser import HTMLParser
from urllib.parse import urlparse,urljoin,unquote,parse_qs
from html import escape,unescape
from xml.etree import ElementTree as ET
import hashlib,sys,os,json,re,gzip,zipfile,shutil
root=Path('showcase').resolve()
site=root/'site'
out=Path('../../outputs').resolve()
models=json.loads((root/'release-models.json').read_bytes())
model=model_dir(models[0]['folder'])
examples=json.loads((root/'prompts.json').read_bytes())
meta=json.loads((model/'spec.json').read_bytes())
sheet=json.loads((root/'art/lines.json').read_bytes()) if meta.get('channels')==2 else None
source='https://glyphs.maxbridgland.com/'
neuron_repo='https://github.com/M4cs/Neuron.ttf'
glyphs_repo='https://github.com/M4cs/Glyphs'
harbor_code=neuron_repo+'/tree/research/latent/diffusion/varphoto'
trail_proof=neuron_repo+'/tree/research/latent/diffusion/varplain'
public_sources={neuron_repo,glyphs_repo,harbor_code,trail_proof,glyphs_repo+'/tree/main/Glyph-Arcade'}
target=out/'glyphs.maxbridgland.com-staged.zip'
paths=json.loads((root/'release-paths.json').read_text())
baseline=json.loads((root/'baseline.json').read_text())
def sha(blob):return hashlib.sha256(blob).hexdigest()
def checked(name):
    p=site/name
    if not p.resolve().is_relative_to(site) or not p.is_file() or name.startswith('/') or '\\' in name or '..' in name:raise ValueError(name)
    return p
def verify():
    assert paths==sorted(set(paths))
    for name in paths:
        p=checked(name)
        # Browser fonts are one file. The Caddy origin accepts them up to GitHub's file limit.
        cap=100 if name.endswith('.woff2') else 25
        if name in ('neuron/harbor/Neuron-Harbor.zip','neuron/harbor-19/Neuron-Harbor.zip','neuron/trail/Neuron-Trail.zip'):cap=32
        assert p.stat().st_size<cap*1024*1024,name
        assert not re.search(r'(^\.|/\.)',name),name
    for old in baseline:
        if old in {'index.html','share.png','sitemap.xml','404.html','neuron/index.html'}:continue
        new=old.replace('neuron/','neuron/classic/')
        assert new in paths and checked(new).read_bytes()==(root/'seed'/old).read_bytes(),old
    external=set();links=[];missing=[];frags=[];ids={};styles=[];canon={}
    def check(page,ref):
        if not ref or ref.startswith(('data:','blob:','javascript:','mailto:')):return
        surl=urlparse(urljoin(source+page,ref))
        if surl.netloc!='glyphs.maxbridgland.com':
            external.add(surl.netloc)
            assert surl.netloc not in {'file:','127.0.0.1','localhost'},surl
            if surl.hostname=='github.com':assert surl.geturl() in public_sources,surl
            return
        dst=unquote(surl.path[1:])
        if dst.endswith('/') or not dst:dst+='index.html'
        if dst not in paths:missing.append((page,dst[:90]))
        links.append((page,dst))
        if surl.fragment:frags.append((page,dst,surl.fragment))
    class Links(HTMLParser):
        in_css=False
        def handle_starttag(self,tag,attrs):
            d=dict(attrs)
            if 'id' in d:ids.setdefault(p,set()).add(d['id'])
            if tag in ['a','link','img','script','source','video','object','iframe']:
                check(p,d.get('href') or d.get('src') or d.get('data'))
                check(p,d.get('poster'))
            if tag=='link' and d.get('rel')=='canonical':canon.setdefault(p,[]).append(d['href'])
            if tag=='meta' and d.get('property') in ['og:image','og:url']:check(p,d.get('content'))
            if tag=='style':self.in_css=True
            if 'style' in d:styles.append((p,d['style']))
        def handle_endtag(self,tag):
            if tag=='style':self.in_css=False
        def handle_data(self,s):
            if self.in_css:styles.append((p,s))
    for p in paths:
        file=checked(p)
        if p.endswith('.html'):
            s=file.read_text(encoding='utf-8')
            assert 'file:///' not in s and '<title>' in s,p
            parser=Links();parser.feed(s);parser.close()
            if p.endswith('/proof.html') or p in ['index.html','film/index.html','neuron/harbor/one.html','neuron/harbor-19/one.html']:
                assert not re.search(r'<(?:canvas|iframe|video|script)[\s>]',s,re.I),p
        if p.endswith('.css'):styles.append((p,file.read_text(encoding='utf-8')))
        if p.endswith('.zip'):
            with zipfile.ZipFile(file) as z:assert z.testzip() is None,p
    for p,css in styles:
        for ref in re.findall(r'url\(\s*["\x27]?([^"\x27)]+)',css):
            if not ref.startswith('$'):check(p,ref)
    editions={m['route']+'index.html':m for m in models}
    first=models[0]['route']+'index.html'
    heroes=examples['prism' if models[0]['folder'] in ('prism','ultra') else 'xl']
    expected_lines=Counter((first,p,'5218','en') for p in heroes)
    if len(models)==3:
        expected_lines.update((url,p,'5218','en') for url in editions for p in heroes)
    if len(models)==3 and models[0]['quad']:
        example=heroes[examples['cues'].index('Duet')]
        expected_lines[first,example,'5218','en']+=1
        if sheet:expected_lines[models[-1]['route']+'index.html',examples['max'],'5218','en']+=1
    if sheet:expected_lines.update((first,p,key,'en') for p,key in examples['wall'])
    if models[0]['cameras']:expected_lines.update((first,p,'5218','en') for _,p in examples['camera'])
    if models[0]['multilingual']:expected_lines.update((first,p,'5218',lang) for lang,_,p in examples['languages'])
    latent=json.loads((root/'art/latent-release.json').read_bytes())
    # The stage and the action button open the identical prompt and seed.
    picks=latent['harbor']['picks']
    expected_harbor=Counter({(r['prompt'],str(r['seed'])):2 for r in picks[:6]})
    harbor=Counter()
    reviewed=Counter()
    for page,dst,fragment in frags:
        if fragment=='main' and 'app' in ids.get(dst,set()):continue
        if fragment.startswith('input=') and dst in editions:
            q=parse_qs(fragment,strict_parsing=True)
            assert q['step']==[str(editions[dst]['steps'])] and q['mode']==['stepped']
            assert len(q['seed'])==1 and re.fullmatch('[0-9]{4}',q['seed'][0])
            line=(dst,q['input'][0],q['seed'][0],q.get('lang',['en'])[0])
            assert page=='index.html' and reviewed[line]<expected_lines[line],line
            assert set(q)=={'input','seed','mode','step'}|({'lang'} if line[3]!='en' else set())
            assert all(len(v)==1 for v in q.values())
            reviewed[line]+=1
            continue
        if dst=='neuron/harbor/index.html' and fragment.startswith('v=85&'):
            q=parse_qs(fragment,strict_parsing=True)
            assert page=='index.html' and q['v']==['85'] and set(q)=={'v','prompt','seed'}
            assert all(len(v)==1 for v in q.values())
            harbor[q['prompt'][0],q['seed'][0]]+=1
            continue
        if fragment not in ids.get(dst,set()):missing.append((page,dst+'#'+fragment[:100]))
    assert harbor==expected_harbor,expected_harbor-harbor
    assert reviewed==expected_lines,expected_lines-reviewed
    entries=[]
    for tag in ET.parse(site/'sitemap.xml').getroot():
        link=tag[0].text
        assert link.startswith(source)
        check('',link)
        entries.append(link)
        htmlfile=link[len(source):]+'index.html'
        assert canon.get(htmlfile)==[link],(htmlfile,str(canon.get(htmlfile))[:130])
    assert len(entries)==len(set(entries))==28+len(models)
    assert set(latent)=={'harbor','trail','harbor-19'}
    for key,v in latent.items():
        brand='Harbor' if key.startswith('harbor') else 'Trail'
        prefix='neuron/'+key+'/'
        assert source+prefix in entries
        assert {p[len(prefix):] for p in paths if p.startswith(prefix)}==set(v['files'])
        for name,h in v['files'].items():assert sha(checked(prefix+name).read_bytes())==h
        with zipfile.ZipFile(checked(prefix+'Neuron-'+brand+'.zip')) as z:
            assert sha(z.read('Neuron-'+brand+'.ttf'))==v['ttf']
            thumbs=({'preview.png'}|{f'sample-{i:02d}.png' for i in range(1,v['lines'])}) if key.startswith('harbor') else set()
            assert set(z.namelist())==thumbs|{n for n in v['files'] if n.endswith(('.txt','.html'))}|{'README.txt','SHA256SUMS.txt','Neuron-'+brand+'.ttf'}
            for name in v['files']:
                if name in thumbs or name.endswith('.txt'):assert z.read(name)==checked(prefix+name).read_bytes()
        lines=checked(prefix+'inputs.txt').read_text(encoding='ascii').splitlines()
        assert len(lines)==v['lines']
        sample=checked(prefix+'proof.html').read_text(encoding='utf8')
        page=checked(prefix+'index.html').read_text(encoding='utf8')
        if key=='harbor':
            assert len(picks)==len(lines) and len({r['pixels'] for r in picks})==len(lines)
            for i,(pick,line) in enumerate(zip(picks,lines)):
                assert sha(line.encode('ascii'))==pick['line'] and line.startswith(pick['prompt']+'|')
                assert checked(prefix+f'inputs/p{i}.txt').read_text(encoding='ascii').strip()==line
                if i<6:
                    assert line in checked('index.html').read_text(encoding='utf8')
                    assert all(prefix+f'pass-{i}-{n}.png' in paths for n in (0,4,8,12))
        if key.startswith('harbor'):
            # Only the live editor and the mutually exclusive proof articles need noise tapes.
            assert sum(page.count(s) for s in lines)==1 and all(sample.count(s)==1 for s in lines)
            for view in (page,sample):
                assert sorted(re.findall(r'<img class="capture" src="([^"]+)"[^>]* loading="lazy"',view))==sorted(thumbs)
        assert 'Copy link' in page and lines[0] in page
        assert all(s in sample and re.fullmatch(r'[a-z ]+\|[A-Z2-7]{'+str(v['noise'])+r'}\.',s) for s in lines)
        assert all(brand+'.woff2' in s for s in (page,sample))
    assert not missing,missing
    panel=checked('index.html').read_text(encoding='utf-8')
    assert checked('flight/Slipstream.txt').read_text() in panel
    tape=escape((model/'noise.txt').read_text().strip())
    langs=examples['languages'] if models[0]['multilingual'] else []
    assert panel.count(tape)==6+len(langs)
    for lang,_,text in langs:
        tag='' if lang=='en' else 'lang'+lang+' '
        # A translated phrase may also be the suffix of a longer nested prompt.
        assert panel.count('>'+escape(tag+text+' 5218|')+tape+'</pre>')==1
    assert panel.count('class="line"')==(len(sheet['shots']) if sheet else 0)
    assert panel.count('#input=')==sum(expected_lines.values())
    for url in public_sources:
        assert f'href="{url}"' in panel,url
    for route,url in [('harbor',harbor_code),('harbor-19',harbor_code),('trail',trail_proof)]:
        assert f'href="{url}"' in checked(f'neuron/{route}/index.html').read_text(encoding='utf8'),route
    assert '<script' not in panel and '<iframe' not in panel and '<canvas' not in panel
    for edition in models:
        slug,path=edition['slug'],edition['route']
        info=model_dir(edition['folder'])
        spec=json.loads((info/'spec.json').read_bytes())
        noise=(info/'noise.txt').read_text().strip()
        assert len(noise)==spec['w']*spec['h']*spec.get('channels',1)
        assert (path+slug+'.ttf') not in paths
        woff=checked(path+slug+'.woff2').read_bytes()
        assert woff.startswith(b'wOF2') and sha(woff)==edition['identity']['web']
        for page in ('proof.html','index.html'):
            body=checked(path+page).read_text(encoding='utf8')
            assert slug+'.woff2' in body and escape(noise) in body,(slug,page)
        cfg=json.loads(re.search(r'\bconst cfg=(\{[^\n]+\})',body)[1])
        assert cfg['compressed'] and not cfg['local'] and cfg['slug']==slug and cfg['noise']==noise
        pieces=sorted([p for p in paths if p.startswith(path+slug+'.ttf.gz')],key=lambda x:int(x.rsplit('.',1)[1]) if not x.endswith('.gz') else 0)
        assert len(pieces)==cfg['shards']>0
        if len(pieces)>1:assert all(name.endswith('.'+str(i+1)) for i,name in enumerate(pieces))
        gzip_blob=b''.join(checked(p).read_bytes() for p in pieces)
        true_type=gzip.decompress(gzip_blob)
        assert len(true_type)==cfg['bytes'] and sha(true_type)==edition['identity']['ttf']
        assert cfg['steps']==edition['steps']==spec['steps']
        assert (edition['width'],edition['height'])==(spec['w'],spec['h'])
        for flag in ('trio','quad','cameras','multilingual'):assert bool(cfg.get(flag))==edition[flag]
        assert bool(cfg.get('groupGuide'))==edition['groups']
        assert true_type[:4]==bytes([0,1,0,0])
        if (info/'Neuron.ttf').exists():assert sha(true_type)==sha((info/'Neuron.ttf').read_bytes())
        if sheet and slug=='Neuron-XL':assert sha(true_type)==sheet['ttf']
        print(slug,'assembled from',len(pieces),'gzip segments, SHA-256',sha(true_type))
        del true_type,gzip_blob
    print('Verified',len(paths),'files,',len(links),'local references,',len(entries),'canonical entries. External links',sorted(external))
    offline=(out/'Glyphs-Preview.html').read_text(encoding='utf-8')
    assert '<script' not in offline
    fragments=lambda page:[unescape(q) for q in re.findall(r'href="[^"#]+#(input=[^"]+)"',page)]
    assert fragments(offline)==fragments(panel)
    offlinks={uri.split('#')[0] for uri in re.findall(r'<a\b[^>]*\bhref="([^"]+)"',offline) if not uri.startswith(('#','https://'))}
    missing_files=[key for key in offlinks if not (out/key).is_file()]
    print('Validated',sum(expected_lines.values()),'prompt links in both versions. Missing offline companions',missing_files)
    if 'strict' in sys.argv:assert not missing_files,missing_files
def build():
    packed=root/'candidate.zip'
    with zipfile.ZipFile(packed,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for name in paths:
            method=zipfile.ZIP_STORED if (name.endswith(('.woff2','.png','.jpg','.mp4','.webp','.zip')) or '.gz' in name) else zipfile.ZIP_DEFLATED
            info=zipfile.ZipInfo(name,date_time=(2026,12,27,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
            z.writestr(info,checked(name).read_bytes(),compress_type=method,compresslevel=9 if method==zipfile.ZIP_DEFLATED else None)
    dest=root/'unpacked'
    with zipfile.ZipFile(packed) as z:
        assert z.namelist()==paths
        for name in paths:
            b=z.read(name)
            assert b==checked(name).read_bytes(),name
            q=dest/name
            assert q.resolve().is_relative_to(dest.resolve())
            q.parent.mkdir(parents=True,exist_ok=True)
            q.write_bytes(b)
    shutil.copyfile(packed,target)
    print(target.name,target.stat().st_size,sha(target.read_bytes()))
if __name__=='__main__':
    verify()
    if 'pack' in sys.argv:build()

