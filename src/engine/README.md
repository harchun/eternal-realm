# Three.js Engine Architecture

The browser game uses Three.js 0.161 as its world renderer. The engine layer is intentionally dependency-injected: modules receive the Three.js namespace and renderer canvas from the application entry point.

## Modules

- `Renderer.js`: WebGLRenderer creation, shadow map, output color space, tone mapping and viewport resize.
- `Camera.js`: orthographic camera for the HD-2D / 2.5D presentation, with aspect-safe resizing.
- `Lighting.js`: shared hemisphere, directional sun and moon-fill lights. The existing day/night and weather systems animate these instances.
- `AssetLoader.js`: shared GLTFLoader factory and Promise-based model loading with error handling.
- `WorldSceneManager.js`: named world-region group registration, visibility switching and disposal.\n- `FixedStepLoop.js`: fixed 60 Hz simulation stepping, bounded catch-up, frame-stall clamping and visibility-safe clock reset.

## Runtime integration

`index.html` imports the engine modules and creates the renderer, orthographic camera and lighting rig through them. The capital city is registered as the active `capital-city` region. Its editable Blockbench exports are loaded through the shared GLTF asset loader.

## Camera and visual contract

The camera uses an orthographic projection and a fixed world-space vertical view height. Its position follows the player at an elevated diagonal angle; the zoom setting changes orthographic zoom instead of changing perspective focal length. This is the intended 2.5D foundation for the HD-2D art direction.

## Extension rules

1. Keep renderer, camera, lighting and asset-loading policy in `src/engine/`, not duplicated in scene files.
2. Scene modules should return Three.js groups and collision metadata; they should not create a second renderer or animation loop.
3. Register world regions through `WorldSceneManager` so only the active region is visible.
4. Use glTF/GLB for runtime models and retain editable `.bbmodel` sources alongside generated exports.
5. Keep safe-zone and encounter rules in region/gameplay data, separate from visual scene construction.

## Simulation timing contract

Gameplay systems that need deterministic time progression should consume the fixed delta supplied by `FixedStepLoop`. Rendering remains requestAnimationFrame-driven and receives an interpolation alpha. Reset the clock when a tab becomes hidden or the game is paused; do not feed the full background-tab elapsed time into combat, movement or cooldown systems. The application entry now runs gameplay/world updates through `FixedStepLoop` at 60 Hz while the renderer remains requestAnimationFrame-driven. The visibility-change handler clears movement input and resets the simulation clock, preventing background-tab time from advancing combat or cooldowns.
