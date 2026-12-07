import json, pathlib, sys
p=pathlib.Path('builder-server/input/build-config.json')
if not p.exists(): sys.exit('Missing builder-server/input/build-config.json')
c=json.loads(p.read_text(encoding='utf-8'))
t=str(c.get('projectType','web')).lower()
if t not in {'web','godot','unity'}: sys.exit('projectType must be web, godot, or unity')
print(f'project_type={t}')
