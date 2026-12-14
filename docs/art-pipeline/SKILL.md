---
name: eternal-realm-hd2d-asset-production
description: Strict production workflow for the Eternal Realm HD-2D + 2.5D MMORPG. Use when creating game art, image-generation material, Blockbench models, maps, buildings, props, characters, monsters, textures, or importing art assets into the GitHub game project.
---

# Eternal Realm HD-2D + 2.5D Asset Production

This skill is mandatory for all game-art production tasks in this repository.

## Fixed target
- Game style: HD-2D + 2.5D, isometric camera.
- Combine detailed pixel-art textures/materials with depth-aware 3D geometry, layered occlusion, lighting and shadows.
- Avoid generic flat illustration and generic low-poly appearance. Low-poly blockout is temporary only.
- All maps are independent playable scenes; never replace a playable scene with one flattened generated map image.
- Preserve supplied map layouts and stable region coordinates, portals, exits, collision and navigation.
- The capital is a permanent safe zone: no hostile monster spawn, aggro, pursuit, attack or hostile encounter can occur inside its bounds. Friendly guards, merchants and residents are allowed.

## Tools and boundaries
- Generate required concept images, texture sources, sprite sheets and isolated asset illustrations using the available image-generation tool. Save each generated image into the repository; do not stop at displaying it in chat.
- Use Blockbench Browser at https://web.blockbench.net/ for editable modular 3D modeling. Preserve every .bbmodel source and export a game-ready .glb or .gltf.
- Blockbench is a browser GUI. Do not claim MCP can control its interface unless an actual browser-control tool is available and used. The MCP server validates, registers and inventories files; the modeling step remains in Blockbench.
- Credit-metered 3D generation is optional. Check plan and balance first; never spend credits without explicit approval for that specific generation.
- GitHub is the source of truth. Every accepted asset must be committed to harchun/eternal-realm; never claim success until GitHub confirms the commit.

## Strict asset workflow
1. Inspect the repo, current scene, coordinates, import paths, manifests and CI checks before editing.
2. Define asset IDs, target paths, intended use, dimensions, pivot/origin and expected file types.
3. Generate visuals with the image-generation tool. Prefer isolated transparent-background objects, clean texture views, or deliberate atlases. Keep image prompt, source, rights/provenance and intended usage in metadata. Avoid accidental text, labels, watermark or UI.
4. For 3D objects, open Blockbench, create a Generic Model, follow naming/scale/pivot rules, save .bbmodel, and export .glb. Use modular pieces, not one huge city mesh. Separate render geometry and collision metadata.
5. Store source model, export, textures, previews and manifest metadata together. Never represent a picture as a 3D model.
6. Validate .bbmodel JSON, GLB v2 signature/length/JSON chunk, mesh presence, embedded buffers/images, texture references, dimensions, origins and naming.
7. Integrate GLB/texture into Three.js using existing loaders. Add collision, walkable areas, navigation, doors, NPCs, portals, spawns and safe-zone rules as gameplay data.
8. Verify hostile spawns and hostile AI are disabled within the capital safe-zone bounds.
9. Add tests and CI validation. Ensure files exist in the committed tree and referenced assets resolve.
10. Commit to GitHub and confirm CI/Pages status. Report exact SHA, changed paths, verification and limitations. CI success is not browser QA.

## Blockbench standard
- URL: https://web.blockbench.net/
- Format: Generic Model.
- Units: 1 game world unit = 1 metre unless scene metadata says otherwise.
- Static model origin: bottom-center. Doors/gates: hinge pivot.
- File names: lowercase kebab-case.
- Export: GLB preferred; GLTF permitted when all referenced files are committed.
- Modular assets: wall segment, tower, gatehouse, roof, shop facade, market stall, lamp, fountain, hedge, statue, tree, bridge, moat bank, floor tile.
- Use shared palettes/materials and trim sheets; keep collision geometry simple.

## Capital-city asset plan
Create separate reusable assets for:
- Fortifications: straight/corner walls, battlements, towers, gatehouses, bridges and moat banks.
- Civic buildings: palace, church, market hall, guild hall, inn, warehouse and shops.
- Plaza: paving, stairs, fountain/obelisk, statues, lamps, banners and signs.
- Gardens: hedges, flower beds, trees, planters, benches and path borders.
- Water: moat surfaces, shoreline and bridge supports.
- Friendly NPCs: guards, merchants, residents and service NPCs.
- No monsters in the capital.

## Required delivery
Every asset task must end with:
- generated visual files saved in the repo, or a specific blocker;
- .bbmodel source and GLB export for Blockbench-modeled models;
- manifest entry with asset ID, region, kind, source, export, prompt and provenance;
- actual Three.js scene integration or explicit reason it is not integrated;
- passing CI or exact failure details;
- GitHub commit SHA and changed paths.


## First production milestone: capital city
The capital scene is the first required HD-2D integration target. Use `assets/maps/regions/capital-city.json` as the safe-zone contract, `src/world/CapitalCityHD2D.js` as the visual scene, and `assets/maps/capital-city/blockbench/` plus `models/` as editable source/export pairs. Do not add hostile spawn points or hostile encounter triggers inside the capital bounds.
