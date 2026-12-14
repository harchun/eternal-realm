# Eternal Realm Art Pipeline MCP

Local MCP server for the project's HD-2D + 2.5D art pipeline.

## Capabilities
- Returns the mandatory style and workflow brief.
- Lists registered assets.
- Validates Blockbench .bbmodel sources and GLB/glTF exports.
- Registers validated source/export pairs in assets/art-pipeline/manifest.json.
- Checks map scene/data package completeness.

It does not automate the Blockbench browser UI and does not generate images. Use the available image-generation capability for visual materials, then open https://web.blockbench.net/ to create editable models. MCP handles local asset validation, inventory and registration.

## Install
Python 3.11+:
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r tools/art-pipeline-mcp/requirements.txt
```

## Run
From repository root:
```bash
ETERNAL_REALM_ROOT="$(pwd)" python tools/art-pipeline-mcp/server.py
```

stdio MCP client example:
```json
{
  "mcpServers": {
    "eternal-realm-art-pipeline": {
      "command": "python",
      "args": ["tools/art-pipeline-mcp/server.py"],
      "cwd": "/absolute/path/to/eternal-realm",
      "env": {"ETERNAL_REALM_ROOT": "/absolute/path/to/eternal-realm"}
    }
  }
}
```

## Tools
- get_art_pipeline_brief(region_id)
- list_art_assets(region_id, status)
- validate_art_asset(source_path, export_path)
- register_art_asset(asset_id, name, region_id, kind, source_path, export_path, prompt, provenance, notes)
- validate_region_package(region_id)

All paths are repository-relative and constrained to approved directories. The server does not expose arbitrary shell execution or network access.

## Blockbench
Open https://web.blockbench.net/, create a Generic Model, save the .bbmodel source, export GLB, then run MCP validation and registration. See docs/art-pipeline/SKILL.md.
