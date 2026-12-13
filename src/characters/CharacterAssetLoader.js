import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";
import { getCharacterDefinition } from "../data/CharacterCatalog.js";

const loader = new GLTFLoader();

export function loadCharacterModel(job, target, fallbackGroup, onLoaded = () => {}) {
  const definition = getCharacterDefinition(job);
  return new Promise((resolve) => {
    const source = definition.modelUrl ?? new URL(`../../${definition.model}`, import.meta.url).href;
    const report = (status, detail = "") => window.dispatchEvent(new CustomEvent("character-model-status", { detail: { job, status, detail, source } }));
    report("loading");
    loader.load(
      source,
      (gltf) => {
        const model = gltf.scene;
        report("loaded", `動畫片段 ${gltf.animations?.length ?? 0} 個`);
        model.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });

        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const height = Math.max(size.y, 0.001);
        const scale = definition.fallbackHeight / height;
        model.scale.setScalar(scale);
        target.remove(fallbackGroup);
        target.add(model);

        // Snap the model's actual world-space bounding-box bottom to the
        // player's ground origin after it has been attached to its parent.
        // This handles GLB files whose scene root has an unexpected offset.
        model.updateMatrixWorld(true);
        const worldBounds = new THREE.Box3().setFromObject(model);
        const targetWorldPosition = new THREE.Vector3();
        target.getWorldPosition(targetWorldPosition);
        model.position.y += targetWorldPosition.y - worldBounds.min.y;
        model.updateMatrixWorld(true);
        const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
        const clips = gltf.animations ?? [];
        const actions = {};
        if (mixer) {
          for (const [state, names] of Object.entries(definition.animationAliases)) {
            const clip = clips.find((item) => names.some((name) => item.name.toLowerCase() === name.toLowerCase()));
            if (!clip) continue;
            const action = mixer.clipAction(clip);
            const oneShot = ["attack", "hit", "death", "special"].includes(state);
            action.setLoop(oneShot ? THREE.LoopOnce : THREE.LoopRepeat, oneShot ? 1 : Infinity);
            action.clampWhenFinished = oneShot;
            actions[state] = action;
          }
          actions.idle?.play();
        }
        const controller = {
          model,
          mixer,
          actions,
          play(state, playbackDuration = 0) {
            const next = actions[state];
            if (!next) return false;
            Object.values(actions).forEach((action) => {
              if (action !== next) action.fadeOut(0.12);
            });
            next.reset();
            const clipDuration = next.getClip()?.duration ?? 0;
            next.timeScale = playbackDuration > 0 && clipDuration > 0 ? clipDuration / playbackDuration : 1;
            next.fadeIn(0.12).play();
            return true;
          },
          duration(state) { return actions[state]?.getClip()?.duration ?? 0; },
          update(delta) { mixer?.update(delta); }
        };
        onLoaded(controller);
        resolve(controller);
      },
      undefined,
      (error) => { report("failed", error?.message ?? "GLTF 載入失敗"); console.error("[CharacterAssetLoader] GLB load failed:", source, error); resolve(null); }
    );
  });
}
