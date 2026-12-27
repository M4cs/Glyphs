from browser import *
with local() as url,browser() as (c,errors):
 p=c.new_page()
 goto(p,urlFor(sys.argv[1] if len(sys.argv)>1 else 'web',url)+'#guide')
 p.locator('.fork-screen .game-line').first.wait_for(state='visible')
 def verify():
    first,second=p.locator('.game-line').all_text_contents()
    pos=int(p.locator('.position').input_value())-1
    assert len(first)==len(second)
    keys=[(i,a,b) for i,(a,b) in enumerate(zip(first,second)) if a!=b]
    assert keys==[(pos,first[pos],p.locator('.replace').input_value())],keys
    print(len(first),keys)
    return second
 verify()
 snap(p,'proof-crown')
 for i in range(2):
    p.locator(f'[data-index="{i}"]').click()
    verify()
    snap(p,'proof'+str(i))
 p.locator('[data-index="2"]').click()
 p.locator('[data-cmd=compare]').click()
 p.wait_for_timeout(1520)
 p.locator('[data-cmd=compare]').click()
 snap(p,'proof-both')
 p.locator('[data-index="2"]').click()
 p.locator('.position').fill('870')
 p.locator('.position').press('Enter')
 p.locator('.position').blur()
 p.locator('.replace').select_option('t')
 alt=verify()
 for w in [1024,800,412,360,320]:
    resize(p,w,900);assertFit(p)
    if w==412:snap(p,'proof-mobile')
 p.locator('.fork-note a').last.click()
 p.locator('.glass .game-line').wait_for(state='visible')
 assert p.locator('.glass .game-line').text_content()==alt
 p.keyboard.press('f')
 p.wait_for_timeout(1150)
 print('Inspect',p.locator('.pad').inner_text(),len(p.workers),flush=True)
 snap(p,'alternate')
 assert p.locator('.pad [data-key=f]').text_content()=='FVolley'
 assert not errors

