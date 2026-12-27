"""Encode lossless Chrome captures as a single portable H.264/AAC movie."""
from pathlib import Path
import json,subprocess,sys,os
base=Path(__file__).resolve().parent
inputs=json.loads((base/'timeline.json').read_text())
assert len(inputs)==3000
audio=Path(sys.argv[1]) if len(sys.argv)>1 else base/('soundtrack.wav' if (base/'soundtrack.wav').exists() else 'replay.m4a')
dst=Path(sys.argv[2]) if len(sys.argv)>2 else base/'RecursorII.mp4'
quality=sys.argv[3] if len(sys.argv)>3 else '15'
for n in set(inputs):
    path=base/'frames'/f'{n:04}.png'
    assert path.stat().st_size>1500,path
print('Encoding',len(set(inputs)),'distinct timestamps at full resolution',flush=True)
cmd=['ffmpeg','-y','-hide_banner','-v','error','-framerate','60','-c:v','png','-f','image2pipe','-i','-',
     '-i',str(audio),'-map','0:v','-map','1:a','-t','50','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p',
     '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','medium',
     '-profile:v','high','-level','4.2','-crf',quality,'-g','120','-threads',str(min((os.cpu_count() or 4)//2,8)),
     *(['-c:a','copy'] if audio.suffix.lower()=='.m4a' else ['-c:a','aac','-b:a','256k','-ar','48000']),'-movflags','+faststart',
     '-metadata','title=Recursor II | Glyph Arcade','-metadata','artist=Max Bridgland',
     '-metadata','comment=The gameplay is 1,141 characters rendered with RecursorII.ttf.',str(dst)]
with subprocess.Popen(cmd,stdin=subprocess.PIPE) as p:
    last=None
    for i,k in enumerate(inputs):
        if k!=last:
            data=(base/'frames'/f'{k:04}.png').read_bytes()
            last=k
        p.stdin.write(data)
        if i%600==0:print(i,flush=True)
    p.stdin.close()
assert p.returncode==0
print('Encoded',dst.stat().st_size,'bytes')
