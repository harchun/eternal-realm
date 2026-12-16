/**
 * Asset-first capital city presentation.
 * Sourced KayKit GLTF assets provide every visible 3D structure and prop.
 * CapitalCity.js retains gameplay bounds, ground/path planes and collision data.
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

  // Keep authored ground, roads and moat planes; hide the old primitive city art.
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

    // Every placement is specified by a real-world target height, not an
    // arbitrary multiplier. The 1.9 m player remains the scale reference.
    const loadPack = (folder, file, placements) => {
      loadGLTFAsset(loader, assetRoot + folder + "/" + file + ".gltf")
        .then(gltf => {
          const sourceBounds = new THREE.Box3().setFromObject(gltf.scene);
          const sourceSize = sourceBounds.getSize(new THREE.Vector3());
          const sourceHeight = Math.max(sourceSize.y, 0.001);
          for (const placement of placements) {
            const model = gltf.scene.clone(true);
            model.name = "kaykit-" + file;
            const scale = placement.height / sourceHeight;
            model.scale.setScalar(scale);
            model.position.set(placement.x, 0, placement.z);
            model.rotation.y = placement.rotation ?? 0;
            model.updateMatrixWorld(true);
            const bounds = new THREE.Box3().setFromObject(model);
            // Some KayKit assets have their geometry origin above/below ground.
            model.position.y -= bounds.min.y;
            model.traverse(object => {
              if (!object.isMesh) return;
              object.castShadow = true;
              object.receiveShadow = true;
              if (object.material) {
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                for (const material of materials) material.needsUpdate = true;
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

    // Landmark and civic buildings: 5.5–12 m tall around a 1.9 m avatar.
    loadPack("buildings/green", "building_castle_green", [
      { x: -19, z: -19, height: 12 }
    ]);
    loadPack("buildings/green", "building_blacksmith_green", [
      { x: 20, z: -17, height: 6 }
    ]);
    loadPack("buildings/green", "building_market_green", [
      { x: 20, z: 17, height: 6 }
    ]);
    loadPack("buildings/green", "building_tavern_green", [
      { x: 0, z: 23, height: 7 }
    ]);
    loadPack("buildings/green", "building_church_green", [
      { x: -22, z: 12, height: 8 }
    ]);
    loadPack("buildings/green", "building_home_A_green", [
      { x: -27, z: -5, height: 5.5 },
      { x: 27, z: 24, height: 5.5 }
    ]);
    loadPack("buildings/green", "building_home_B_green", [
      { x: 27, z: -5, height: 6 },
      { x: -27, z: 24, height: 6 }
    ]);
    loadPack("buildings/green", "building_tower_A_green", [
      { x: -33, z: -33, height: 8.5 },
      { x: -33, z: 33, height: 8.5 },
      { x: 33, z: -33, height: 8.5 },
      { x: 33, z: 33, height: 8.5 }
    ]);

    // Continuous fortified perimeter with four broad player/merchant entrances.
    const wallSegments = [];
    const alongWall = [-29, -23, -17, -11, -5, 5, 11, 17, 23, 29];
    for (const x of alongWall) {
      wallSegments.push({ x, z: -33, height: 3.2 });
      wallSegments.push({ x, z: 33, height: 3.2 });
    }
    for (const z of alongWall) {
      wallSegments.push({ x: -33, z, height: 3.2, rotation: Math.PI / 2 });
      wallSegments.push({ x: 33, z, height: 3.2, rotation: Math.PI / 2 });
    }
    loadPack("buildings/neutral", "wall_straight", wallSegments);

    // Four stone bridges cross the moat and line up with the open gate axes.
    loadPack("buildings/neutral", "building_bridge_A", [
      { x: 0, z: -38.5, height: 4 },
      { x: 0, z: 38.5, height: 4 },
      { x: -38.5, z: 0, height: 4, rotation: Math.PI / 2 },
      { x: 38.5, z: 0, height: 4, rotation: Math.PI / 2 }
    ]);
    loadPack("buildings/green", "building_well_green", [
      { x: 0, z: 0, height: 2.5 }
    ]);
    // Military quarter: two distinct, sourced civic buildings balance the
    // palace and commercial blocks while keeping the central avenues open.
    loadPack("buildings/green", "building_barracks_green", [
      { x: 20, z: -27, height: 7.2 }
    ]);
    loadPack("buildings/green", "building_archeryrange_green", [
      { x: -20, z: 27, height: 7.2 }
    ]);
    // Authored gate sections close the visual wall while preserving four
    // passable entrances; their center openings align with the stone bridges.
    loadPack("buildings/neutral", "wall_straight_gate", [
      { x: 0, z: -33, height: 3.2 },
      { x: 0, z: 33, height: 3.2 },
      { x: -33, z: 0, height: 3.2, rotation: Math.PI / 2 },
      { x: 33, z: 0, height: 3.2, rotation: Math.PI / 2 }
    ]);

    // Sourced street props add scale cues and lived-in detail without blocking avenues.
    loadPack("decoration/props", "barrel", [
      { x: 16.2, z: 12.2, height: 0.9 },
      { x: 23.8, z: 12.2, height: 0.9 },
      { x: 16.2, z: 21.8, height: 0.9 },
      { x: 24.0, z: 21.8, height: 0.9 },
      { x: -24.8, z: 17.8, height: 0.9 },
      { x: -19.2, z: 17.8, height: 0.9 }
    ]);
    loadPack("decoration/props", "crate_A_big", [
      { x: 17.2, z: 13.4, height: 0.85 },
      { x: 22.8, z: 13.4, height: 0.85 },
      { x: 17.2, z: 23.0, height: 0.85 },
      { x: 24.8, z: 23.0, height: 0.85 }
    ]);
    loadPack("decoration/props", "sack", [
      { x: 18.2, z: 12.4, height: 0.65 },
      { x: 22.0, z: 12.4, height: 0.65 },
      { x: 19.0, z: 22.0, height: 0.65 }
    ]);
    loadPack("decoration/props", "wheelbarrow", [
      { x: 25.8, z: 17.5, height: 1.05, rotation: -Math.PI / 2 }
    ]);
    loadPack("decoration/props", "resource_lumber", [
      { x: 25.4, z: -22.0, height: 1.0 },
      { x: 26.5, z: -22.0, height: 1.0 }
    ]);
    loadPack("decoration/props", "resource_stone", [
      { x: 14.0, z: -22.0, height: 0.9 },
      { x: 15.0, z: -22.0, height: 0.9 }
    ]);
    loadPack("decoration/props", "weaponrack", [
      { x: 25.0, z: -27.0, height: 1.5 },
      { x: -24.0, z: 29.0, height: 1.5 }
    ]);
    loadPack("decoration/props", "target", [
      { x: -13.5, z: 26.0, height: 1.6 },
      { x: -13.5, z: 29.0, height: 1.6 }
    ]);
    loadPack("decoration/props", "crate_B_big", [
      { x: 25.5, z: 12.5, height: 0.85 },
      { x: 26.5, z: 13.5, height: 0.85 }
    ]);
    loadPack("decoration/props", "crate_long_A", [
      { x: 14.0, z: 14.0, height: 0.7 },
      { x: 24.0, z: 20.0, height: 0.7 }
    ]);
    loadPack("decoration/props", "bucket_empty", [
      { x: 15.0, z: 12.5, height: 0.65 },
      { x: 23.0, z: 21.0, height: 0.65 }
    ]);
    loadPack("decoration/props", "flag_green", [
      { x: -12.5, z: -24.5, height: 2.8 },
      { x: 12.5, z: -24.5, height: 2.8 },
      { x: -12.5, z: 24.5, height: 2.8 },
      { x: 12.5, z: 24.5, height: 2.8 }
    ]);

    // Trees stay deliberately smaller than landmark architecture.
    loadPack("decoration/nature", "tree_single_A", [
      { x: -15, z: -15, height: 4.2 },
      { x: 15, z: -15, height: 4.2 },
      { x: -15, z: 15, height: 4.2 },
      { x: 15, z: 15, height: 4.2 },
      { x: -43, z: -42, height: 4.8 },
      { x: 43, z: -42, height: 4.8 }
    ]);
    loadPack("decoration/nature", "tree_single_B", [
      { x: -43, z: 42, height: 4.8 },
      { x: 43, z: 42, height: 4.8 },
      { x: 0, z: -44, height: 4.8 },
      { x: 0, z: 44, height: 4.8 }
    ]);
  }

  city.loadedAssets = loadedAssets;
  city.failedAssets = failedAssets;
  return city;
}
