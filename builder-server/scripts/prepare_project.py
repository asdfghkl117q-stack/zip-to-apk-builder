import json, os, re, shutil, sys, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; INPUT=ROOT/'input'; Z=INPUT/'project.zip'; C=INPUT/'build-config.json'
DEST=ROOT/'android-template/app/src/main/assets/www'; STR=ROOT/'android-template/app/src/main/res/values/strings.xml'; ICON=ROOT/'android-template/app/src/main/res/drawable/app_icon.png'
if not Z.is_file() or not C.is_file(): sys.exit('Missing project.zip or build-config.json')
c=json.loads(C.read_text(encoding='utf-8')); name=str(c.get('appName','My Game')).strip()[:40] or 'My Game'; pkg=str(c.get('packageName','com.example.game')).strip()
if not re.fullmatch(r'[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+',pkg): sys.exit('Invalid packageName')
shutil.rmtree(DEST,ignore_errors=True); DEST.mkdir(parents=True)
with zipfile.ZipFile(Z) as a:
 infos=a.infolist()
 if len(infos)>10000 or sum(x.file_size for x in infos)>500*1024*1024: sys.exit('ZIP exceeds safety limits')
 for i in infos:
  n=i.filename.replace('\\','/'); parts=Path(n).parts
  if n.startswith('/') or '..' in parts or (i.external_attr>>16)&0o170000==0o120000: sys.exit('Unsafe ZIP entry: '+n)
  t=(DEST/n).resolve()
  if DEST.resolve() not in t.parents and t!=DEST.resolve(): sys.exit('Unsafe ZIP path')
  if i.is_dir(): t.mkdir(parents=True,exist_ok=True)
  else:
   t.parent.mkdir(parents=True,exist_ok=True)
   with a.open(i) as src,t.open('wb') as dst: shutil.copyfileobj(src,dst)
if not (DEST/'index.html').exists():
 ch=list(DEST.iterdir())
 if len(ch)==1 and ch[0].is_dir() and (ch[0]/'index.html').exists():
  for x in ch[0].iterdir(): shutil.move(str(x),str(DEST/x.name))
  ch[0].rmdir()
if not (DEST/'index.html').is_file(): sys.exit('Web ZIP must contain index.html at root or one folder deep')
import xml.sax.saxutils as sx
STR.write_text('<resources>\n<string name="app_name">'+sx.escape(name)+'</string>\n</resources>\n',encoding='utf-8')
if (INPUT/'app-icon.png').is_file(): shutil.copyfile(INPUT/'app-icon.png',ICON)
# Android applicationId is passed to Gradle by workflow.
print(f'Prepared WebView project: {name} ({pkg})')
