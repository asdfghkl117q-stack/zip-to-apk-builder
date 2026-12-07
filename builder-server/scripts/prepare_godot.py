import json, pathlib, re, shutil, sys, zipfile
root=pathlib.Path('builder-server'); inp=root/'input'; out=root/'godot-project'; cfg=json.loads((inp/'build-config.json').read_text(encoding='utf-8'))
if not (inp/'project.zip').is_file(): sys.exit('Missing project.zip')
shutil.rmtree(out,ignore_errors=True); out.mkdir(parents=True)
with zipfile.ZipFile(inp/'project.zip') as z:
 infos=z.infolist()
 if len(infos)>20000 or sum(i.file_size for i in infos)>1024*1024*1024: sys.exit('ZIP exceeds safety limits')
 for i in infos:
  n=i.filename.replace('\\','/'); p=pathlib.PurePosixPath(n)
  if n.startswith('/') or '..' in p.parts or (i.external_attr>>16)&0o170000==0o120000: sys.exit('Unsafe ZIP entry: '+n)
  dest=(out/n).resolve()
  if out.resolve() not in dest.parents and dest!=out.resolve(): sys.exit('Unsafe ZIP path')
  if i.is_dir(): dest.mkdir(parents=True,exist_ok=True)
  else:
   dest.parent.mkdir(parents=True,exist_ok=True)
   with z.open(i) as s,dest.open('wb') as d: shutil.copyfileobj(s,d)
if not (out/'project.godot').exists():
 children=list(out.iterdir())
 if len(children)==1 and children[0].is_dir() and (children[0]/'project.godot').exists():
  for x in children[0].iterdir(): shutil.move(str(x),str(out/x.name))
  children[0].rmdir()
if not (out/'project.godot').is_file(): sys.exit('Godot project ZIP must contain project.godot')
ver=str(cfg.get('engineVersion','4.3')).strip(); major=ver.split('.')[0]
if major=='4' and not (out/'export_presets.cfg').exists():
 pkg=str(cfg.get('packageName','com.example.game'))
 if not re.fullmatch(r'[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+',pkg): sys.exit('Invalid packageName')
 preset=f'''[preset.0]\nname="Android"\nplatform="Android"\nrunnable=true\ndedicated_server=false\ncustom_features=""\nexport_filter="all_resources"\ninclude_filter=""\nexclude_filter=""\nexport_path="build/game.apk"\n\n[preset.0.options]\ncustom_template/debug=""\ncustom_template/release=""\ngradle_build/use_gradle_build=false\narchitectures/armeabi-v7a=false\narchitectures/arm64-v8a=true\narchitectures/x86=false\narchitectures/x86_64=false\nversion/code=1\nversion/name="1.0"\npackage/unique_name="{pkg}"\n'''
 (out/'export_presets.cfg').write_text(preset,encoding='utf-8')
if major=='3' and not (out/'export_presets.cfg').exists(): sys.exit('Godot 3 requires an Android export preset created in Godot Editor and included in the ZIP.')
print(f'Prepared Godot {ver} project')
