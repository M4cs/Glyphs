"""Check every H.264 frame against its original browser capture."""
import numpy as np
from PIL import Image
import subprocess,json
from pathlib import Path
here=Path(__file__).resolve().parent
idx=json.loads((here/'timeline.json').read_bytes())
cmd=['ffmpeg','-v','error','-xerror','-i',str(here/'RecursorII.mp4'),'-vf','scale=96:54:flags=area','-f','rawvideo','-pix_fmt','rgb24','-']
with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
    errors=[];deltas=[];last=None;old=None
    for f,k in enumerate(idx):
        data=p.stdout.read(96*54*3)
        decoded=np.frombuffer(data,np.uint8).astype(np.int16).reshape(54,96,3)
        if k!=last:
            im=Image.open(here/'frames'/f'{k:04}.png')
            assert im.size==(1920,1080)
            reference=np.asarray(im.convert('RGB').reduce(20)).astype(np.int16)
            if old is not None:deltas.append((np.abs(reference-old).mean(),k))
            old=reference
            last=k
        errors.append((np.abs(reference-decoded).mean(),f))
    assert p.stdout.read()==b''
assert p.returncode==0
print(len(errors),'frames checked, average and worst mean absolute pixel error:',np.mean([e[0] for e in errors]),max(errors))
print('Frames with large transitions',[(round(float(e),1),k) for e,k in sorted(deltas,reverse=True)[:14]])
print('Unique visual frames during game',len([k for e,k in deltas if e>.01 and k<=2280]))
assert max(errors)[0]<6
