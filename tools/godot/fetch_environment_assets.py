#!/usr/bin/env python3
"""Fetch the existing CC0 KayKit medieval environment pack for Godot import."""
from pathlib import Path
from shutil import copy2
from urllib.request import urlopen
import json
import os
import subprocess

ROOT = Path(__file__).resolve().parents[2]
RUNNER_TEMP = Path(os.environ.get("RUNNER_TEMP", "/tmp"))
REPO = "https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0.git"
SELECTED = {
    "buildings/green": ["building_castle_green", "building_church_green", "building_blacksmith_green", "building_market_green", "building_tavern_green", "building_home_A_green", "building_home_B_green", "building_tower_A_green", "building_well_green", "building_barracks_green", "building_archeryrange_green"],
    "buildings/neutral": ["wall_straight", "building_bridge_A", "wall_straight_gate"],
    "decoration/nature": ["tree_single_A", "tree_single_B"],
    "decoration/props": ["barrel", "crate_A_big", "sack", "wheelbarrow", "flag_green", "resource_lumber", "resource_stone", "weaponrack", "target", "crate_B_big", "crate_long_A", "bucket_empty"],
}

def main() -> None:
    checkout = RUNNER_TEMP / "kaykit-medieval"
    if checkout.exists():
        subprocess.run(["git", "-C", str(checkout), "pull", "--ff-only"], check=True)
    else:
        subprocess.run(["git", "clone", "--depth", "1", REPO, str(checkout)], check=True)
    source = checkout / "addons/kaykit_medieval_hexagon_pack/Assets/gltf"
    target = ROOT / "assets/vendor/kaykit-medieval/Assets/gltf"
    copied = 0
    for folder, names in SELECTED.items():
        src_dir, dst_dir = source / folder, target / folder
        dst_dir.mkdir(parents=True, exist_ok=True)
        for name in names:
            for suffix in (".gltf", ".bin"):
                src = src_dir / (name + suffix)
                if not src.is_file():
                    raise SystemExit(f"Missing official KayKit file: {src}")
                copy2(src, dst_dir / src.name)
            document = json.loads((dst_dir / (name + ".gltf")).read_text(encoding="utf-8"))
            for image in document.get("images", []):
                uri = image.get("uri")
                if uri:
                    texture = src_dir / uri
                    if not texture.is_file():
                        raise SystemExit(f"Missing texture dependency: {texture}")
                    copy2(texture, dst_dir / texture.name)
            for buffer in document.get("buffers", []):
                uri = buffer.get("uri")
                if uri and not (dst_dir / uri).is_file():
                    raise SystemExit(f"Missing buffer dependency: {dst_dir / uri}")
            copied += 1
    vendor = ROOT / "assets/vendor/kaykit-medieval"
    vendor.mkdir(parents=True, exist_ok=True)
    copy2(checkout / "README.md", vendor / "README.md")
    copy2(checkout / "LICENSE.txt", vendor / "LICENSE.txt")
    if copied != 28:
        raise SystemExit(f"Expected 28 models; copied {copied}")
    print(f"Imported source files for {copied} KayKit CC0 models.")

if __name__ == "__main__":
    main()
