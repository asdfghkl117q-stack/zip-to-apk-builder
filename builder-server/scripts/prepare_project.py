#!/usr/bin/env python3
import json
import re
import shutil
import stat
import sys
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "input"
TEMPLATE_APP = ROOT / "android-template" / "app"
ASSETS = TEMPLATE_APP / "src" / "main" / "assets" / "www"
ZIP_PATH = INPUT / "project.zip"
CONFIG_PATH = INPUT / "build-config.json"
MAX_UNCOMPRESSED = 250 * 1024 * 1024
MAX_FILES = 10000

def fail(message):
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)

def read_config():
    if not CONFIG_PATH.is_file():
        fail("Missing builder-server/input/build-config.json")
    try:
        data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"Invalid build-config.json: {exc}")

    app_name = str(data.get("appName", "My HTML Game")).strip()[:40]
    app_id = str(data.get("applicationId", "com.example.mygame")).strip()
    version = str(data.get("versionName", "1.0")).strip()

    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+", app_id):
        fail("Invalid applicationId in build-config.json")
    if not re.fullmatch(r"[0-9A-Za-z._-]{1,30}", version):
        fail("Invalid versionName in build-config.json")
    if not app_name:
        fail("appName cannot be empty")
    return app_name, app_id, version

def safe_extract(archive, destination):
    total = 0
    infos = archive.infolist()
    if len(infos) > MAX_FILES:
        fail("ZIP contains too many entries")
    for info in infos:
        name = info.filename.replace("\\", "/")
        rel = PurePosixPath(name)
        if rel.is_absolute() or ".." in rel.parts or not rel.parts:
            fail(f"Unsafe path in ZIP: {name}")
        if rel.parts[0] in (".git", ".github"):
            continue
        mode = info.external_attr >> 16
        if stat.S_ISLNK(mode):
            fail(f"Symbolic links are not allowed: {name}")
        total += info.file_size
        if total > MAX_UNCOMPRESSED:
            fail("Uncompressed ZIP size exceeds 250 MB")
        target = destination.joinpath(*rel.parts)
        if info.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info) as src, target.open("wb") as dst:
                shutil.copyfileobj(src, dst)

def main():
    if not ZIP_PATH.is_file():
        fail("Missing builder-server/input/project.zip")
    app_name, app_id, version = read_config()

    work = ROOT / ".project-extract"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)

    try:
        with zipfile.ZipFile(ZIP_PATH) as archive:
            safe_extract(archive, work)
    except zipfile.BadZipFile:
        fail("project.zip is not a valid ZIP archive")

    entries = list(work.iterdir())
    source = entries[0] if len(entries) == 1 and entries[0].is_dir() else work

    indexes = list(source.rglob("index.html"))
    if not indexes:
        fail("No index.html found inside project.zip")
    index = sorted(indexes, key=lambda p: (len(p.relative_to(source).parts), str(p)))[0]
    game_root = index.parent

    if ASSETS.exists():
        shutil.rmtree(ASSETS)
    ASSETS.mkdir(parents=True)
    for item in game_root.iterdir():
        target = ASSETS / item.name
        if item.is_dir():
            shutil.copytree(item, target)
        else:
            shutil.copy2(item, target)

    strings = TEMPLATE_APP / "src" / "main" / "res" / "values" / "strings.xml"
    strings.parent.mkdir(parents=True, exist_ok=True)
    escaped = (app_name.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))
    strings.write_text(
        f'<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="app_name">{escaped}</string></resources>\n',
        encoding="utf-8"
    )

    gradle = TEMPLATE_APP / "build.gradle"
    content = gradle.read_text(encoding="utf-8")
    content = re.sub(r'applicationId\s+"[^"]+"', f'applicationId "{app_id}"', content)
    content = re.sub(r'versionName\s+"[^"]+"', f'versionName "{version}"', content)
    gradle.write_text(content, encoding="utf-8")

    shutil.rmtree(work)
    print(f"Prepared HTML project: {app_name} ({app_id})")

if __name__ == "__main__":
    main()
