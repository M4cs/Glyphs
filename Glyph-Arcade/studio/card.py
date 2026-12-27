"""Create the optional share card from the live, locally compiled font."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess
subprocess.run(['node','studio/card.mjs'],check=True)
folder=Path('cache/covers').resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--disable-extensions'],ignore_default_args=['--no-sandbox'])
    p=b.new_page(viewport={'width':1200,'height':630})
    p.goto((folder/'social.html').as_uri())
    p.evaluate('document.fonts.ready.then(()=>true)')
    assert p.evaluate("document.fonts.check('432px Recursor','x')")
    p.screenshot(path=folder/'share.jpg',type='jpeg',quality=95)
    b.close()
