import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";
import { getCharacterDefinition } from "../data/CharacterCatalog.js";

const loader = new GLTFLoader();

export function loadCharacterModel(job, target, fallbackGroup, onLoaded = () => {}) {
  const definition = getCharacterDefinition(job);
  return new Promise((resolve) => {
    loader.load(
      new URL(`../../${definition.model}`, import.meta.url).href,
      (gltf) => {
        const model = gltf.scene;
        model.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });

        const bounds = new (model.constructor === Object ? Object : globalThis.THREE?.Box3 ?? class {})();
        // Model scale is normalized by the caller when THREE is provided.
        target.remove(fallbackGroup);
        target.add(model);
        const mixer = gltf.animations?.length && globalThis.THREE?.AnimationMixer
          ? new globalThis.THREE.AnimationMixer(model)
          : null;
        const clips = gltf.animations ?? [];
        const aliases = definition.animationAliases;
        const actions = {};
        if (mixer) {
          for (const [state, names] of Object.entries(aliases)) {
            const clip = clips.find((item) => names.some((name) => item.name.toLowerCase() === name.toLowerCase()));
            if (clip) actions[state] = mixer.clipAction(clip);
          }
          actions.idle?.play();
        }
        const controller = {
          model,
          mixer,
          actions,
          play(state) {
            const next = actions[state];
            if (!next) return;
            Object.values(actions).forEach((action) => {
              if (action !== next) action.fadeOut(0.12);
            });
            next.reset().fadeIn(0.12).play();
          },
          update(delta) { mixer?.update(delta); }
        };
        onLoaded(controller);
        resolve(controller);
      },
      undefined,
      () => resolve(null)
    );
  });
}
