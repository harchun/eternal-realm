#!/usr/bin/env python3
"""Local MCP server for Eternal Realm art asset validation and registration.

Run from repo root:
  pip install -r tools/art-pipeline-mcp/requirements.txt
  ETERNAL_REALM_ROOT="$(pwd)" python tools/art-pipeline-mcp/server.py

This server does not automate the Blockbench browser UI; use Blockbench manually
for editable models, then use these tools to validate/register project files.
"""
from __future__ import annotations
import json, os, re, struct
from pathlib import Path
from typing import Any
from mcp.server.fastmcp import FastMCP

ROOT = Path(os.environ.get("ETERNAL_REALM_ROOT", Path(__file__).resolve().parents[2])).resolve()
mcp = FastMCP("eternal-realm-art-pipeline")
MANIFEST = ROOT / "assets/art-pipeline/manifest.json"
PREFIXES = ("assets/", "src/world/", "docs/art-pipeline/")

def repo_path(value: str) -> Path:
    rel = Path(value)
    if rel.is_absolute() or ".." in rel.parts or not value.startswith(PREFIXES):
        raise ValueError("Use a safe repository-relative path under assets/, src/world/, or docs/art-pipeline/.")
    path = (ROOT / rel).resolve()
    if ROOT not in path.parents:
        raise ValueError("Path escapes repository root.")
    if not any(path == (ROOT / prefix.rstrip("/")).resolve() or (ROOT / prefix.rstrip("/")).resolve() in path.parents for prefix in PREFIXES):
        raise ValueError("Resolved path escapes approved repository directories.")
    return path

def load_manifest() -> dict[str, Any]:
    if not MANIFEST.exists():
        return {"schemaVersion": 1, "project": "Eternal Realm", "artDirection": "HD-2D + 2.5D", "assets": []}
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if not isinstance(data.get("assets"), list):
        raise ValueError("manifest.assets must be an array.")
    return data

def save_manifest(data: dict[str, Any]) -> None:
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

@mcp.tool()
def get_art_pipeline_brief(region_id: str = "capital-city") -> dict[str, Any]:
    """Return mandatory style rules and the asset production workflow."""
    return {
      "project": "Eternal Realm", "region_id": region_id,
      "art_direction": "HD-2D + 2.5D, isometric camera, pixel-art materials over depth-aware 3D geometry.",
      "blockbench_url": "https://web.blockbench.net/",
      "model_standard": "Generic Model; editable .bbmodel source; export GLB/glTF; bottom-center pivot; 1 world unit = 1 metre.",
      "hard_rules": [
        "A generated flat image is not a playable map.",
        "Each numbered region is its own scene package.",
        "Capital city must never spawn, aggro, pursue or attack with hostile monsters.",
        "Keep source images, prompts, .bbmodel, exports, textures, provenance and scene metadata.",
        "Never spend 3D-generation credits without explicit approval."
      ],
      "workflow": ["inspect repo", "plan modular assets", "generate images", "model in Blockbench", "save .bbmodel and export GLB", "validate", "register", "integrate with Three.js", "test", "commit to GitHub"]
    }

@mcp.tool()
def list_art_assets(region_id: str = "", status: str = "") -> dict[str, Any]:
    """List asset-manifest entries, optionally filtered by region/status."""
    items = load_manifest()["assets"]
    if region_id: items = [x for x in items if x.get("regionId") == region_id]
    if status: items = [x for x in items if x.get("status") == status]
    return {"count": len(items), "assets": items}

@mcp.tool()
def validate_art_asset(source_path: str, export_path: str) -> dict[str, Any]:
    """Validate a Blockbench .bbmodel source and GLB/glTF export."""
    source, export = repo_path(source_path), repo_path(export_path)
    errors = []
    if not source.exists(): errors.append("Missing .bbmodel source.")
    elif source.suffix.lower() != ".bbmodel": errors.append("Source must have .bbmodel extension.")
    else:
        try:
            bb = json.loads(source.read_text(encoding="utf-8"))
            if not isinstance(bb, dict) or not ("elements" in bb or "outliner" in bb):
                errors.append("Source does not look like a Blockbench model document.")
        except Exception as exc: errors.append(f"Invalid .bbmodel JSON: {exc}")
    if not export.exists(): errors.append("Missing model export.")
    elif export.suffix.lower() == ".glb":
        raw = export.read_bytes()
        if len(raw) < 20 or raw[:4] != b"glTF": errors.append("Invalid GLB header.")
        else:
            version, length = struct.unpack_from("<II", raw, 4)
            if version != 2 or length != len(raw): errors.append("Expected valid GLB v2 with matching length.")
            else:
                size, kind = struct.unpack_from("<II", raw, 12)
                if kind != 0x4E4F534A or 20 + size > len(raw): errors.append("Missing valid GLB JSON chunk.")
                else:
                    try:
                        doc = json.loads(raw[20:20+size].decode("utf-8").rstrip(" \x00"))
                        if not doc.get("meshes"): errors.append("GLB has no meshes.")
                        if any(b.get("uri") for b in doc.get("buffers", [])): errors.append("GLB must embed buffers.")
                        if any(i.get("uri") or "bufferView" not in i for i in doc.get("images", [])): errors.append("GLB must embed images.")
                    except Exception as exc: errors.append(f"Invalid GLB JSON: {exc}")
    elif export.suffix.lower() == ".gltf":
        try:
            doc = json.loads(export.read_text(encoding="utf-8"))
            if not doc.get("meshes"): errors.append("glTF has no meshes.")
            for item in [*doc.get("buffers", []), *doc.get("images", [])]:
                uri = item.get("uri")
                if uri and not uri.startswith("data:") and not (export.parent / uri).exists():
                    errors.append(f"Missing referenced file: {uri}")
        except Exception as exc: errors.append(f"Invalid glTF: {exc}")
    else: errors.append("Export must be .glb or .gltf.")
    return {"valid": not errors, "source": source_path, "export": export_path, "errors": errors}

@mcp.tool()
def register_art_asset(asset_id: str, name: str, region_id: str, kind: str,
                       source_path: str, export_path: str, prompt: str = "",
                       provenance: str = "original-generated", notes: str = "") -> dict[str, Any]:
    """Register an asset only after both editable source and export pass validation."""
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,79}", asset_id):
        raise ValueError("asset_id must be lowercase kebab-case (2-80 chars).")
    if kind not in {"building", "prop", "tile", "texture", "sprite", "character", "effect", "environment"}:
        raise ValueError("Unsupported kind.")
    result = validate_art_asset(source_path, export_path)
    if not result["valid"]: return {"registered": False, "validation": result}
    data = load_manifest()
    entry = {"assetId": asset_id, "name": name, "regionId": region_id, "kind": kind,
             "source": source_path, "export": export_path, "prompt": prompt,
             "provenance": provenance, "notes": notes, "status": "validated"}
    existing = next((i for i, item in enumerate(data["assets"]) if item.get("assetId") == asset_id), None)
    if existing is None: data["assets"].append(entry)
    else: data["assets"][existing] = entry
    save_manifest(data)
    return {"registered": True, "asset": entry, "manifest": "assets/art-pipeline/manifest.json"}

@mcp.tool()
def validate_region_package(region_id: str) -> dict[str, Any]:
    """Check the scene module, map JSON and registered asset files for a region."""
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,79}", region_id):
        raise ValueError("region_id must be lowercase kebab-case.")
    scene = repo_path(f"src/world/{region_id}.js")
    region_json = repo_path(f"assets/maps/regions/{region_id}.json")
    problems = []
    if not scene.exists(): problems.append(f"Missing scene: src/world/{region_id}.js")
    if not region_json.exists(): problems.append(f"Missing region data: assets/maps/regions/{region_id}.json")
    elif region_json.exists():
        try:
            data = json.loads(region_json.read_text(encoding="utf-8"))
            if data.get("id") != region_id: problems.append("Region id mismatch.")
            if data.get("safeZone") is True and data.get("allowHostileSpawns") is not False:
                problems.append("Safe zones must explicitly set allowHostileSpawns=false.")
        except Exception as exc: problems.append(f"Invalid region JSON: {exc}")
    for item in load_manifest()["assets"]:
        if item.get("regionId") == region_id:
            for key in ("source", "export"):
                if not repo_path(item[key]).exists(): problems.append(f"Missing {key}: {item[key]}")
    return {"valid": not problems, "regionId": region_id, "problems": problems}

if __name__ == "__main__":
    mcp.run()
