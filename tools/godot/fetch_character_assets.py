#!/usr/bin/env python3
"""Fetch and validate the project's existing CC0 Gobkit rigged GLB characters."""
from pathlib import Path
from urllib.request import Request, urlopen
import json
import struct

HEADERS = {"User-Agent": "eternal-realm-godot-build"}
WANTED = {
    "KnightCaptain": ("gobkit-human003-pack", "assets/characters/knight/knight.glb", ["Idle", "Walk", "Run", "Attack", "Hit", "Death", "Special"]),
    "Archer": ("gobkit-human003-pack", "assets/characters/archer/archer.glb", ["Idle", "Walk", "Run", "Attack", "Hit", "Death", "Special"]),
    "Priestess": ("gobkit-human003-pack", "assets/characters/mage/mage.glb", ["Idle", "Walk", "Run", "Attack", "Hit", "Death", "Special"]),
    "King": ("gobkit-human003-pack", "assets/characters/prince/prince.glb", ["Idle", "Walk", "Run", "Attack", "Hit", "Death", "Special"]),
    "Dingo": ("gobkit-animal007-pack", "assets/monsters/wolf.glb", ["idle", "walk", "attack", "dead"]),
    "OrcWarbandChampion": ("gobkit-human006-pack", "assets/monsters/orc.glb", ["Idle", "Walk", "Run", "Attack", "Hit", "Death", "Special"]),
    "WerewolfCaptain": ("gobkit-human011-pack", "assets/monsters/boss.glb", ["Idle", "Walk", "Run", "Attack", "Hit", "Death", "Special"]),
}

def get_bytes(url: str) -> bytes:
    with urlopen(Request(url, headers=HEADERS), timeout=120) as response:
        return response.read()

def main() -> None:
    manifest = json.loads(get_bytes("https://gobkit.com/api/free"))
    resolved = {}
    for pack in manifest.get("packs", []):
        for model in pack.get("models", []):
            name = model.get("name")
            if name not in WANTED or pack.get("id") != WANTED[name][0]:
                continue
            if "CC0 1.0" not in pack.get("license", ""):
                raise SystemExit(f"CC0 license validation failed: {name}")
            if model.get("format") != "glb" or not model.get("rigged"):
                raise SystemExit(f"Expected rigged GLB: {name}")
            resolved[name] = model["url"]
    missing = set(WANTED) - set(resolved)
    if missing:
        raise SystemExit("Official Gobkit manifest missing models: " + ", ".join(sorted(missing)))

    for name, (pack_id, relative_path, required_clips) in WANTED.items():
        raw = get_bytes(resolved[name])
        if len(raw) < 20 or raw[:4] != b"glTF":
            raise SystemExit(f"Invalid GLB header: {name}")
        version, declared_length = struct.unpack_from("<II", raw, 4)
        if version != 2 or declared_length != len(raw):
            raise SystemExit(f"Invalid GLB v2 length/version: {name}")
        json_length, json_type = struct.unpack_from("<II", raw, 12)
        if json_type != 0x4E4F534A:
            raise SystemExit(f"Missing glTF JSON chunk: {name}")
        document = json.loads(raw[20:20 + json_length].decode("utf-8").rstrip(" \x00"))
        if not document.get("skins") or not document.get("meshes"):
            raise SystemExit(f"Model is not a rigged mesh: {name}")
        clip_names = {clip.get("name", "").lower() for clip in document.get("animations", [])}
        missing_clips = {clip.lower() for clip in required_clips} - clip_names
        if missing_clips:
            raise SystemExit(f"Missing animation clips for {name}: " + ", ".join(sorted(missing_clips)))
        if any(buffer.get("uri") for buffer in document.get("buffers", [])):
            raise SystemExit(f"External buffer reference not allowed: {name}")
        if any(image.get("uri") or "bufferView" not in image for image in document.get("images", [])):
            raise SystemExit(f"External image reference not allowed: {name}")
        path = Path(relative_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
        print(f"Validated {name}: {len(raw)} bytes; animations={len(clip_names)}")

if __name__ == "__main__":
    main()
