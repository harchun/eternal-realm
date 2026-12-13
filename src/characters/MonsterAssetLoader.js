import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/utils/SkeletonUtils.js";

const loader = new GLTFLoader();
const sourceCache = new Map();
const definitions = {
  wolf: {
    model: "assets/monsters/wolf.glb",
    height: 1.12,
    tint: 0x9aa5aa,
    aliases: { idle: ["idle"], walk: ["walk"], attack: ["attack"], death: ["dead", "death"] }
  },
  orc: {
    model: "assets/monsters/orc.glb",
    height: 1.72,
    aliases: { idle: ["idle"], walk: ["walk", "run"], attack: ["attack"], hit: ["hit"], death: ["death"], special: ["special"] }
  },
  boss: {
    model: "assets/monsters/boss.glb",
    height: 2.45,
    aliases: { idle: ["idle"], walk: ["walk", "run"], attack: ["attack"], hit: ["hit"], death: ["death"], special: ["special"] }
  }
};

function getGLTF(source) {
  if (!sourceCache.has(source)) {
    sourceCache.set(source, new Promise((resolve, reject) => {
      loader.load(source, resolve, undefined, reject);
    }).catch((error) => {
      sourceCache.delete(source);
      throw error;
    }));
  }
  return sourceCache.get(source);
}

export async function loadMonsterModel(type, target, fallbackGroup, onLoaded = () => {}) {
  const definition = definitions[type];
  if (!definition) return null;
  const source = new URL(`../../${definition.model}`, import.meta.url).href;
  const report = (status, detail = "") => window.dispatchEvent(new CustomEvent("monster-model-status", {
    detail: { type, status, detail, source }
  }));
  report("loading");
  try {
    const gltf = await getGLTF(source);
    const model = cloneSkinned(gltf.scene);
    model.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if (definition.tint && node.material) {
        const tintMaterial = (material) => {
          const copy = material.clone();
          copy.color?.setHex(definition.tint);
          return copy;
        };
        node.material = Array.isArray(node.material) ? node.material.map(tintMaterial) : tintMaterial(node.material);
      }
    });

    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = definition.height / Math.max(size.y, 0.001);
    model.scale.setScalar(scale);
    target.remove(fallbackGroup);
    fallbackGroup.traverse((node) => {
      node.geometry?.dispose();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.filter(Boolean).forEach((material) => material.dispose());
    });
    target.add(model);

    model.updateMatrixWorld(true);
    const worldBounds = new THREE.Box3().setFromObject(model);
    const targetPosition = new THREE.Vector3();
    target.getWorldPosition(targetPosition);
    model.position.y += targetPosition.y - worldBounds.min.y;
    model.updateMatrixWorld(true);

    const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
    const actions = {};
    for (const [state, names] of Object.entries(definition.aliases)) {
      const clip = (gltf.animations ?? []).find((item) => names.includes(item.name.toLowerCase()));
      if (!clip || !mixer) continue;
      const action = mixer.clipAction(clip);
      const oneShot = ["attack", "hit", "death", "special"].includes(state);
      action.setLoop(oneShot ? THREE.LoopOnce : THREE.LoopRepeat, oneShot ? 1 : Infinity);
      action.clampWhenFinished = oneShot;
      actions[state] = action;
    }

    const controller = {
      model,
      state: "idle",
      play(state, playbackDuration = 0) {
        const next = actions[state];
        if (!next) return false;
        Object.values(actions).forEach((action) => {
          if (action !== next) action.fadeOut(0.1);
        });
        next.reset();
        const clipDuration = next.getClip()?.duration ?? 0;
        next.timeScale = playbackDuration > 0 && clipDuration > 0 ? clipDuration / playbackDuration : 1;
        next.fadeIn(0.1).play();
        this.state = state;
        return true;
      },
      duration(state) { return actions[state]?.getClip()?.duration ?? 0; },
      update(delta) { mixer?.update(delta); }
    };
    controller.play("idle");
    report("loaded", `模型載入完成，動畫 ${Object.keys(actions).join(", ")}`);
    onLoaded(controller);
    return controller;
  } catch (error) {
    report("failed", error?.message ?? "怪物 GLB 載入失敗");
    console.error("[MonsterAssetLoader] GLB load failed:", source, error);
    return null;
  }
}
