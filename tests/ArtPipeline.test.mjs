import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("art pipeline policy prohibits modeling and requires licensed existing assets", () => {
  const policy = readFileSync(new URL("../docs/art-pipeline/ASSET-ONLY-POLICY.md", import.meta.url), "utf8");
  assert.match(policy, /禁止自行建模/);
  assert.match(policy, /CC0/);
  assert.match(policy, /原始來源 URL/);
  assert.match(policy, /不得擷取/);
  assert.match(policy, /GLB/);
});

test("art pipeline skill enforces existing-asset-only workflow", () => {
  const skill = readFileSync(new URL("../docs/art-pipeline/SKILL.md", import.meta.url), "utf8");
  assert.match(skill, /Do not create, sculpt, edit, assemble or author 3D meshes/);
  assert.match(skill, /pre-existing assets/);
  assert.doesNotMatch(skill, /web\.blockbench\.net/);
  const manifest = JSON.parse(readFileSync(new URL("../assets/art-pipeline/manifest.json", import.meta.url), "utf8"));
  assert.doesNotMatch(JSON.stringify(manifest), /blockbench|\.bbmodel/i);
  assert.match(skill, /permanent safe zone/);
});

test("art manifest declares project style and valid asset entries", () => {
  const data = JSON.parse(readFileSync(new URL("../assets/art-pipeline/manifest.json", import.meta.url), "utf8"));
  assert.equal(data.artDirection, "HD-2D + 2.5D");
  assert.ok(Array.isArray(data.assets));
  assert.equal(data.schemaVersion, 2);
  assert.equal(data.sources[0].license, "CC0 1.0 Universal");
  assert.equal(data.assets.length, 35);
  assert.ok(data.assets.every(asset => asset.license === "CC0 1.0 Universal"));
  assert.ok(data.assets.filter(asset => asset.regionId === "capital-city").every(asset => asset.export.includes("assets/vendor/kaykit-medieval/")));
  assert.equal(data.assets.filter(asset => asset.regionId === "gurudin-dungeon").length, 7);
  assert.ok(data.sources.some(source => source.sourceId === "kaykit-dungeon-remastered" && source.license === "CC0 1.0 Universal"));
  for (const asset of data.assets) {
    assert.ok(asset.assetId);
    assert.ok(asset.source);
    assert.ok(asset.provenance);
  }
});
test("Gurudin dungeon visual dressing uses official CC0 GLB assets", () => {
  const scene = readFileSync(new URL("../assets/maps/scenes/01-gurudin-dungeon.js", import.meta.url), "utf8");
  assert.match(scene, /buildGurudinDungeon\(THREE, scene, GLTFLoader = null\)/);
  assert.match(scene, /pillar_decorated\.gltf\.glb/);
  assert.match(scene, /wall\.gltf\.glb/);
  assert.match(scene, /wall_gated\.gltf\.glb/);
  assert.match(scene, /torch_mounted\.gltf\.glb/);
  assert.match(scene, /chest_gold\.glb/);
  assert.match(scene, /rubble_large\.gltf\.glb/);
  assert.match(scene, /spawn:\{x:0,z:-34\}/);
  assert.match(scene, /const blockers = \[/);
  assert.match(scene, /loadedAssets, failedAssets/);
});
