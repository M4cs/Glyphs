"""Create an isolated gallery base."""
import hashlib,sys,zipfile,json
from pathlib import Path

base=Path('showcase/seed')
out=Path('../../outputs')
zipname=out/'glyphs.maxbridgland.com.zip'
sha=hashlib.sha256(zipname.read_bytes()).hexdigest()
if sha!='c5f0b2ec6b6506484b96ba4d4f15a49116773fe0dc3c208f05326e6ef345f685':raise SystemExit('Review the latest staged ZIP before importing.')
with zipfile.ZipFile(zipname) as z:
 for f in z.namelist():
  path=base/f
  assert path.resolve().is_relative_to(base.resolve())
  path.parent.mkdir(parents=True,exist_ok=True)
  if not path.exists():path.write_bytes(z.read(f))
  assert path.read_bytes()==z.read(f),f
 Path("showcase/baseline.json").write_text(json.dumps(sorted(z.namelist()),indent=2))
print("Verified",sha)
