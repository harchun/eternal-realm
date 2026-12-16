/**
 * Asset-first capital city presentation.
 * All visible 3D architecture and vegetation comes from the licensed KayKit GLTF pack.
 * CapitalCity.js remains the source of gameplay bounds, safe-zone and collision data.
 */
import { buildCapitalCity as buildCapitalCityBase } from "./CapitalCity.js";
import { createGLTFAssetLoader, loadGLTFAsset } from "../engine/AssetLoader.js";

export function buildCapitalCity(THREE, scene, GLTFLoader = null) {
  const city = buildCapitalCityBase(THREE, scene);
  const root = city.group;
  root.name = "capital-city-hd2d";
  root.userData.regionId = "capital-city";
  root.userData.safeZone = true;
  root.userData.allowHostileSpawns = false;

  // Keep only the authored ground/path/water surfaces from the old blockout.
  // Hide every primitive building, wall, lamp, tree, fountain and decoration:
  // these were the source of the doubled-up, visibly procedural city.
  root.traverse(object => {
    if (!object.isMesh) return;
    object.visible = object.geometry?.type === "PlaneGeometry";
    if (object.visible) {
      object.castShadow = false;
      object.receiveShadow = true;
    }
  });

  const loadedAssets = [];
  const failedAssets = [];
  if (GLTFLoader) {
    const loader = createGLTFAssetLoader(GLTFLoader);
    const assetRoot = "./assets/vendor/kaykit-medieval/Assets/gltf/";
    const loadPack = (folder, file, placements) => {
      loadGLTFAsset(loader, assetRoot + folder + "/" + file + ".gltf")
        .then(gltf => {
          for (const placement of placements) {
            const model = gltf.scene.clone(true);
            model.name = "kaykit-" + file;
            model.position.set(placement.x, placement.y ?? 0, placement.z);
            model.rotation.y = placement.rotation ?? 0;
            model.scale.setScalar(placement.scale ?? 1);
            model.traverse(object => {
              if (!object.isMesh) return;
              object.castShadow = true;
              object.receiveShadow = true;
              if (object.material) {
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                for (const material of materials) {
                  material.needsUpdate = true;
                }
              }
            });
            root.add(model);
          }
          loadedAssets.push(file);
        })
        .catch(error => {
          failedAssets.push(file);
          console.error("Capital asset failed to load:", file, error);
        });
    };

    // The civic centre is deliberately legible: one landmark palace,
    // four distinct civic buildings and a compact residential ring.
    loadPack("buildings/green", "building_castle_green", [
      { x: -19, z: -19, scale: 12 }
    ]);
    loadPack("buildings/green", "building_blacksmith_green", [
      { x: 20, z: -17, scale: 8 }
    ]);
    loadPack("buildings/green", "building_market_green", [
      { x: 20, z: 17, scale: 8 }
    ]);
    loadPack("buildings/green", "building_tavern_green", [
      { x: 0, z: 23, scale: 8 }
    ]);
    loadPack("buildings/green", "building_church_green", [
      { x: -22, z: 12, scale: 8 }
    ]);
    loadPack("buildings/green", "building_home_A_green", [
      { x: -27, z: -5, scale: 5.5 },
      { x: 27, z: 24, scale: 5.5 }
    ]);
    loadPack("buildings/green", "building_home_B_green", [
      { x: 27, z: -5, scale: 5.5 },
      { x: -27, z: 24, scale: 5.5 }
    ]);
    loadPack("buildings/green", "building_tower_A_green", [
      { x: -33, z: -33, scale: 5.5 },
      { x: -33, z: 33, scale: 5.5 },
      { x: 33, z: -33, scale: 5.5 },
      { x: 33, z: 33, scale: 5.5 }
    ]);
    loadPack("decoration/nature", "tree_single_A", [
      { x: -15, z: -15, scale: 3.5 },
      { x: 15, z: -15, scale: 3.5 },
      { x: -15, z: 15, scale: 3.5 },
      { x: 15, z: 15, scale: 3.5 },
      { x: -43, z: -42, scale: 3.8 },
      { x: 43, z: -42, scale: 3.8 }
    ]);
    loadPack("decoration/nature", "tree_single_B", [
      { x: -43, z: 42, scale: 3.8 },
      { x: 43, z: 42, scale: 3.8 },
      { x: 0, z: -44, scale: 4 },
      { x: 0, z: 44, scale: 4 }
    ]);
  }

  city.loadedAssets = loadedAssets;
  city.failedAssets = failedAssets;
  return city;
}
