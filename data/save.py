"""Snapshot a complete offline game and check the archive before replacing the public ZIP."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import time,re,shutil
root=Path(__file__).resolve().parents[1]
folder=root/'Sicherungen'
folder.mkdir(exist_ok=True)
html=(root/'index.html').read_text(encoding='utf8')
scripts=re.findall(r'<script src="([^"]+)"',html)
name='Fuenfstetten-'+time.strftime('%Y%m%d-%H%M%S')+'.zip'
target=folder/name
with ZipFile(target,'w',compression=ZIP_DEFLATED,compresslevel=5) as z:
 z.writestr('index.html',html)
 for f in scripts+['LICENSE-three.txt','Anleitung.txt']:
  z.write(root/f,f)
with ZipFile(target) as z:
 assert z.testzip() is None
 assert all(f in z.namelist() for f in scripts)
shutil.copyfile(target,root/'Fuenfstetten.tmp')
(root/'Fuenfstetten.tmp').replace(root/'Fuenfstetten.zip')

print(target.name,target.stat().st_size)

