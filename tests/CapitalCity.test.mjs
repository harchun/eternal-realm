import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("capital is explicitly configured as a monster-free safe zone", () => {
  const region = JSON.parse(read("assets/maps/regions/capital-city.json"));
  assert.equal(region.safeZone, true);
  assert.equal(region.allowHostileSpawns, false);
  assert.equal(region.allowHostileAggro, false);
  assert.equal(region.allowHostileAttacks, false);
  assert.deepEqual(region.playerSpawn, {x:0,y:0,z:10});
});

test("HD-2D capital scene layers generated materials and loads modular glTF assets", () => {
  const scene = read("src/world/CapitalCityHD2D.js");
  assert.match(scene, /CanvasTexture/);
  assert.match(scene, /GLTFLoader/);
  assert.match(scene, /capital-arched-gate-detail/);
  assert.match(scene, /capital-flower-bed/);
  assert.match(scene, /capital-bridge-deck/);
  assert.match(scene, /allowHostileSpawns=false/);
});

test("Blockbench sources and glTF exports exist for every registered capital asset", () => {
  const manifest = JSON.parse(read("assets/art-pipeline/manifest.json"));
  const assets = manifest.assets.filter(item => item.regionId === "capital-city");
  assert.equal(assets.length, 4);
  for (const item of assets) {
    assert.ok(existsSync(new URL("../" + item.source, import.meta.url)), item.source);
    assert.ok(existsSync(new URL("../" + item.export, import.meta.url)), item.export);
    const bb = JSON.parse(read(item.source));
    const gltf = JSON.parse(read(item.export));
    assert.ok(bb.elements.length > 0);
    assert.ok(gltf.meshes.length > 0);
    assert.ok(gltf.buffers[0].uri.startsWith("data:application/octet-stream;base64,"));
  }
});
