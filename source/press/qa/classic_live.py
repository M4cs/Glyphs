"""Isolated Classic preview regression. No HTTP server, web access or writes to the site."""
from pathlib import Path
import argparse,base64,hashlib,io,json,os,re,tempfile,time
from PIL import Image
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse

HERE=Path(__file__).resolve().parent
def over(b):return hashlib.sha256(b).hexdigest()
def check(ok,msg):
    if not ok:raise AssertionError(msg)
def test(repo):
    folder=repo/'site/neuron/classic'
    src=(folder/'index.html').read_bytes()
    old=(repo/'source/release/original/neuron/index.html').read_bytes()
    pins={k:h for k,h,_ in json.loads((repo/'source/release/baseline.json').read_bytes())['files']}
    proof=(folder/'proof.html').read_bytes()
    ttf=(folder/'Neuron.ttf').read_bytes()
    check(b'id="classicComposer"' in src,'Missing live editor')
    original=old.replace(b'href="../#collection"',b'href="../../#collection"')
    enhanced=src
    check(b'<script' not in proof and b"script-src 'none'" in proof,'Expected untouched scriptless proof')
    for key,data in [('proof.html',proof),('Neuron.ttf',ttf)]:
        check(pins['neuron/'+key]==over(data),key+' drift')
    runs=[re.search(br'<pre\b.*?</pre>',s,re.S).group() for s in (original,enhanced,proof)]
    check(len(set(runs))==1,'Preformatted tape changed')
    raw=re.search(br'id="noise"[^>]*>([~+#*]{768})</span>',runs[0]).group(1).decode()
    inline=re.findall(br'<script>(.*?)</script>',enhanced,re.S)
    check(len(inline)==1,'One pinned enhancement expected')
    tag=base64.b64encode(hashlib.sha256(inline[0].replace(b'\r\n',b'\n')).digest())
    check(b"script-src 'sha256-"+tag+b"'\"" in enhanced,'Unexpected inline script policy')
    check(b"script-src 'unsafe-inline'" not in enhanced,'Unpinned script')
    root=HERE/'screens'/('classic-test-'+str(time.time_ns()))
    root.mkdir(parents=True)
    (root/'index.html').write_bytes(enhanced)
    tmp=root/'tmp';tmp.mkdir()
    for k in ('TMP','TEMP','TMPDIR'):os.environ[k]=str(tmp)
    tempfile.tempdir=str(tmp)
    cases=['a robot 5218','a pink robot 0042','a blue whale','sunset over the mountains']
    responses={'index.html':enhanced,'base.html':original,'proof.html':proof,'Neuron.ttf':ttf}
    errors=[];checks=[];shots={}
    def snap(locator):return Image.open(io.BytesIO(locator.screenshot())).convert('RGB')
    def match(a,b,label,whole=False):
        # The proof has no page header. Compare every 32×24 cell without
        # treating the browser's fractional clip at a page edge as font ink.
        def grid(img):
            return [img.getpixel((int(img.width*(x+.5)/32),int(img.height*(y+.5)/24)))
                    for x in range(32) for y in range(24)]
        equal=a.size==b.size and a.tobytes()==b.tobytes() if whole else grid(a)==grid(b)
        if not equal:
            a.save(root/'expected.png');b.save(root/'actual.png')
            raise AssertionError(('Pixel mismatch',label,a.size,b.size))
        checks.append(label)
    def serve(route):
        url=urlparse(route.request.url)
        key=url.path.rsplit('/',1)[-1]
        if url.netloc!='classic.invalid' or key not in responses:
            if key!='favicon.ico':errors.append(route.request.url[:120])
            route.abort()
            return
        route.fulfill(body=responses[key],content_type='font/ttf' if key.endswith('.ttf') else 'text/html; charset=utf-8')
    def visit(scripts,key):
        ctx=browser.new_context(offline=True,java_script_enabled=scripts,service_workers='block',
                            viewport={'width':1440,'height':960},device_scale_factor=1)
        ctx.route('**/*',serve)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:190]) if m.type=='error' else None)
        page.set_default_timeout(6000)
        page.goto('https://classic.invalid/neuron/classic/'+key,wait_until='load')
        page.evaluate("document.fonts.ready.then(()=>true)")
        check(page.evaluate("document.fonts.check('576px Neuron')"),'Classic TTF not ready')
        return page
    def layout(page,label):
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':960})
            check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),('Overflow',label,width))
            checks.append(label+' '+str(width)+'px')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=os.environ.get('QA_BROWSER','chrome'),headless=True,args=[
                    '--disable-gpu','--disable-background-networking','--disable-component-update',
                    '--disable-default-apps','--disable-sync','--no-first-run','--disable-extensions',
                    '--host-resolver-rules=MAP * ~NOTFOUND','--proxy-server=127.0.0.1:9',
                    '--force-color-profile=srgb','--renderer-process-limit=1'])
        try:
            for key in ['base.html','index.html','proof.html']:
                page=visit(False,key)
                check(not page.locator('#classicComposer').is_visible(),'Helper leaked without JS')
                check(page.locator('#spin').is_checked(),'Changed animation default')
                page.uncheck('#spin')
                page.evaluate('window.scrollTo(0,0)')
                if key=='base.html':baseline=snap(page.locator('body'))
                if key=='index.html':match(baseline,snap(page.locator('body')),'Entire fallback equals original',whole=True)
                for i,phrase in enumerate(cases):
                    if i:
                        page.check('#edit')
                        page.locator('#words').fill(phrase)
                        page.check('#image')
                    check(page.locator('pre').text_content()==phrase+'|'+raw,'Changed no-JS line')
                    art=snap(page.locator('pre'))
                    if key=='base.html':shots[phrase]=art
                    else:match(shots[phrase],art,key+' no JS '+phrase)
                page.check('#raw')
                check(page.locator('#noise').is_visible(),'Script-free noise missing')
                page.check('#image')
                layout(page,key+' no JS')
                page.context.close()
            check(len({over(s.tobytes()) for s in shots.values()})==len(cases),'Different prompts produced identical frames')
            page=visit(True,'index.html')
            field=page.locator('#prompt');live=page.locator('#livePreview')
            check(field.is_visible() and field.input_value()==cases[0] and live.is_checked(),'Default prompt')
            check(page.locator('#spin').is_checked(),'Should begin with CSS steps')
            check(page.locator('#classicProof').get_attribute('href')=='proof.html','Link to proof')
            check(page.locator('a[download]').get_attribute('href')=='Neuron.ttf','Download changed')
            page.uncheck('#spin')
            art=page.locator('pre')
            def applied(value,tape=raw):
                page.wait_for_function("t=>document.querySelector('pre').textContent===t",arg=value+'|'+tape)
                check(page.locator('#image').is_checked(),'Did not return to image')
            def holds(value):
                page.wait_for_timeout(235)
                check(art.text_content()==value+'|'+raw,'Draft changed applied line')
            applied(cases[0])
            match(shots[cases[0]],snap(art),'Live original')
            for phrase in cases[1:]:
                field.fill(phrase)
                applied(phrase)
                match(shots[phrase],snap(art),'Live '+phrase)
            layout(page,'live')
            for width in (320,390,768,1440):
                page.set_viewport_size(dict(width=width,height=960))
                box=art.bounding_box()
                check(box['width']%32==0 and box['height']%24==0,('Fractional cell',box))
                match(shots[cases[3]],snap(art),'Live grid '+str(width))
            field.fill('  a blue wale  ')
            field.evaluate("e=>e.setSelectionRange(10,10)")
            page.keyboard.insert_text('h')
            applied('a blue whale')
            check(field.evaluate('e=>[e===document.activeElement,e.selectionStart,e.selectionEnd,e.value]')==
                  [True,11,11,'  a blue whale  '],'Whitespace or caret was rewritten')
            field.dispatch_event('compositionstart')
            field.fill(cases[1]);holds(cases[2])
            field.dispatch_event('compositionend')
            applied(cases[1])
            for invalid in ('','    ','a fox|###'):
                field.fill(invalid);holds(cases[1])
                check(page.locator('#generate').is_disabled(),'Invalid draft should not be submitted')
            field.evaluate("""e=>{e.value='a blue whale';e.dispatchEvent(new Event('input',{bubbles:true}));
                               document.querySelector('#livePreview').click()}""")
            holds(cases[1])
            page.click('#generate');applied(cases[2])
            field.fill(cases[3]);holds(cases[2]);field.press('Enter');applied(cases[3])
            field.fill(cases[1]);holds(cases[3]);live.check();applied(cases[1])
            page.click('#replay')
            check(page.locator('#spin').is_checked() and art.evaluate("e=>getComputedStyle(e).animationName")== 'sample','Replay')
            page.check('#pause')
            check(art.evaluate('e=>getComputedStyle(e).animationPlayState')=='paused','Pause')
            page.click('#replay')
            check(not page.locator('#pause').is_checked(),'Replay did not unpause')
            field.fill(cases[2]);applied(cases[2])
            check(not page.locator('#spin').is_checked(),'Typing should show the final step')
            page.check('#raw')
            noise=page.locator('#noise')
            noise.fill(raw[:-1])
            field.fill(cases[3]);page.wait_for_timeout(200)
            check(page.locator('#raw').is_checked() and noise.text_content()==raw[:-1],'Invalid noise was rewritten')
            new=('~' if raw[0]!='~' else '+')+raw[1:]
            noise.fill(new)
            field.fill(cases[1]);applied(cases[1],new)
            page.emulate_media(reduced_motion='reduce')
            page.click('#replay')
            check(art.evaluate('e=>getComputedStyle(e).animationIterationCount')=='1','Reduced motion replay should run once')
            page.uncheck('#spin')
            for width in (1440,390):
                page.set_viewport_size(dict(width=width,height=960))
                page.screenshot(path=root/f'live-{width}.png',full_page=True)
            checks.extend(['caret','composition','blank and separator','cancel pending','Generate','Enter','toggle back','Replay','Pause','edited noise','reduced motion'])
            page.context.close()
            check(not errors,errors)
            receipt=dict(chrome=browser.version,script='sha256-'+tag.decode(),font=over(ttf),tape=over(raw.encode()),
                         proof=over(proof),source=over(original),candidate=over(enhanced),checks=checks,errors=errors)
            (root/'passed.json').write_text(json.dumps(receipt,indent=2),encoding='utf8')
            print(root.name,len(checks),'checks passed',receipt['candidate'])
        finally:
            browser.close()
            if errors:print(errors[:5])

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--repo',type=Path,default=HERE.parents[2])
    args=p.parse_args()
    test(args.repo.resolve())
