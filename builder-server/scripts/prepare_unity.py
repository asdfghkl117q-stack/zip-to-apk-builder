import pathlib, shutil, sys, zipfile
src=pathlib.Path('builder-server/input/project.zip'); out=pathlib.Path('builder-server/unity-project')
if not src.is_file(): sys.exit('Missing project.zip')
shutil.rmtree(out,ignore_errors=True); out.mkdir(parents=True)
with zipfile.ZipFile(src) as z:
 infos=z.infolist()
 if len(infos)>30000 or sum(i.file_size for i in infos)>2*1024*1024*1024: sys.exit('ZIP exceeds safety limits')
 for i in infos:
  n=i.filename.replace('\\','/'); p=pathlib.PurePosixPath(n)
  if n.startswith('/') or '..' in p.parts or (i.external_attr>>16)&0o170000==0o120000: sys.exit('Unsafe ZIP entry: '+n)
  d=(out/n).resolve()
  if out.resolve() not in d.parents and d!=out.resolve(): sys.exit('Unsafe ZIP path')
  if i.is_dir(): d.mkdir(parents=True,exist_ok=True)
  else:
   d.parent.mkdir(parents=True,exist_ok=True)
   with z.open(i) as s,d.open('wb') as t: shutil.copyfileobj(s,t)
if not (out/'ProjectSettings/ProjectVersion.txt').exists() or not (out/'Assets').is_dir():
 children=list(out.iterdir())
 if len(children)==1 and children[0].is_dir():
  inner=children[0]
  if (inner/'ProjectSettings/ProjectVersion.txt').exists() and (inner/'Assets').is_dir():
   for x in inner.iterdir(): shutil.move(str(x),str(out/x.name))
   inner.rmdir()
if not (out/'ProjectSettings/ProjectVersion.txt').exists() or not (out/'Assets').is_dir(): sys.exit('Unity ZIP must contain Assets/ and ProjectSettings/ProjectVersion.txt')
print('Prepared Unity project')
