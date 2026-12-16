---
name: eternal-realm-existing-assets-integration
description: Mandatory workflow for integrating licensed, pre-existing art assets into Eternal Realm. Never create or model new 3D assets.
---

# Eternal Realm — Existing Asset Integration

This skill governs all game-art work in this repository.

## Fixed target
- Game: HD-2D + 2.5D isometric MMORPG.
- Runtime: Three.js r161; GLB / glTF 2.0 preferred.
- Preserve independent playable maps, stable coordinates, portals, collision, navigation, spawns and scene transitions.
- Capital remains a permanent safe zone; hostile spawns, aggro, pursuit and attacks are forbidden inside it.

## Absolute no-modeling rule
- Do not create, sculpt, edit, assemble or author 3D meshes in Blockbench, Blender, code or any other tool.
- Do not use Three.js primitives or procedural geometry as production art for characters, monsters, NPCs, buildings, vegetation, rocks, props or terrain.
- Do not add new .bbmodel sources or Blockbench workflows.
- Existing placeholders and procedural blockouts may remain temporarily to keep gameplay functional, but must not be expanded or described as finished art. Replace them progressively with licensed, pre-existing assets.
- Code may load and place assets, tune transforms/material parameters/lights, play supplied animations, and implement collision/navigation/gameplay. It may not manufacture replacement meshes.
- Use existing 2D UI/icon/texture assets; search for licensed assets before considering any substitute.

## Asset sourcing and licensing
1. Prefer CC0 or Public Domain assets.
2. Otherwise require explicit permission for commercial use, modification and redistribution.
3. Never use unclear, personal-use-only, non-modifiable or non-commercial assets.
4. Never rip proprietary Lineage M or other commercial game assets.
5. Record asset ID, title, author/publisher, original URL, license/version, acquisition date, original file, runtime file, checksum and intended use.
6. Preserve required attribution for CC BY assets.

## Integration workflow
1. Inspect the current scene, loaders, animation aliases, coordinates, collision, navigation and CI.
2. Search for existing packs matching the project's visual style; inspect actual files and clips, not only thumbnails.
3. Prefer cohesive packs from one publisher/artist. Avoid mixing unrelated styles.
4. Download source assets and package them in the repository or a reproducible build source; avoid runtime dependency on unstable third-party CDNs.
5. Validate GLB/glTF structure, meshes, materials, textures, skins, clips, scale and orientation.
6. Integrate through existing loaders without replacing AI, combat, collision, NPC, map or safe-zone logic.
7. Add license/manifest/loading/regression tests; run CI and confirm Pages deployment.
8. Browser/device validation is separate from CI. Do not mark an asset accepted before actual in-game verification.

## Replacement order
1. Player classes: retain current Gobkit CC0 rigged GLBs; verify orientation, scale, clips and mobile performance.
2. Monsters: retain current Gobkit CC0 wolf/orc/boss GLBs; verify AI-to-animation transitions in game.
3. NPCs and residents: source compatible rigged animated characters.
4. Capital and outdoor buildings, vegetation and props: replace procedural and hand-authored models with existing modular environment packs.
5. Gurudin dungeon and later regions: replace blockouts with licensed dungeon/environment packs while preserving region JSON gameplay contracts.

## Delivery checklist
- Actual source URL and license verified.
- Asset files and dependencies are available to the build.
- Manifest and attribution updated.
- Runtime loader and gameplay integration verified.
- CI passes; deployment status recorded.
- Browser QA status and remaining limitations stated honestly.