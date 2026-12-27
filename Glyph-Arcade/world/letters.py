from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pathlib import Path
root=Path(__file__).resolve().parent
dest=root/'out'/'type'
dest.mkdir(exist_ok=True,parents=True)
for family,name,filename in [('space-grotesk','space','space-grotesk-latin-wght-normal.woff2'),('ibm-plex-mono','mono','ibm-plex-mono-latin-600-normal.woff2')]:
    font=TTFont(root.parent/'node_modules'/('@fontsource-variable' if name=='space' else '@fontsource')/family/'files'/filename)
    if 'fvar' in font:font=instantiateVariableFont(font,{'wght':700},updateFontNames=True)
    font.flavor=None
    font.save(dest/(name+'.ttf'))
    print(family,font['name'].getDebugName(1),font['name'].getDebugName(16))

