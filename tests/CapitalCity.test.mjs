import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("capital is explicitly configured as a monster-free safe zone", () => {
  const region = JSON.parse(read("assets/maps/regions/capital-city.json"));
  assert.equal(region.safeZone, true);
  assert.equal(region.allowHostileSpawns, false);
  assert.equal(region.allowHostileAggro, false);
  assert.equal(region.allowHostileAttacks, false);
  assert.deepEqual(region.playerSpawn, {x:0,y:0,z:10});
});

test("capital hides procedural blockout art and loads sourced KayKit GLTF assets", () => {
  const scene = read("src/world/CapitalCityHD2D.js");
  assert.match(scene, /object\.geometry\?\.type === "PlaneGeometry"/);
  assert.match(scene, /loadPack\("buildings\/green", "building_castle_green"/);
  assert.match(scene, /loadPack\("decoration\/nature", "tree_single_A"/);
  assert.match(scene, /assets\/vendor\/kaykit-medieval/);
  assert.match(scene, /allowHostileSpawns = false/);
  assert.match(scene, /failedAssets/);
  assert.match(scene, /const scale = placement.height \/ sourceHeight/);
  assert.match(scene, /model.position.y -= bounds.min.y/);
  assert.match(scene, /height: 12/);
  assert.match(scene, /height: 5.5/);
  assert.match(scene, /loadPack\("buildings\/neutral", "wall_straight"/);
  assert.match(scene, /const alongWall = \[-29, -23, -17, -11, -5, 5, 11, 17, 23, 29\]/);
  assert.match(scene, /loadPack\("buildings\/neutral", "building_bridge_A"/);
  assert.match(scene, /loadPack\("buildings\/green", "building_well_green"/);
  assert.match(scene, /loadPack\("buildings\/green", "building_barracks_green"/);
  assert.match(scene, /loadPack\("buildings\/green", "building_archeryrange_green"/);
  assert.match(scene, /loadPack\("buildings\/neutral", "wall_straight_gate"/);
  assert.match(scene, /loadPack\("decoration\/props", "resource_lumber"/);
  assert.match(scene, /loadPack\("decoration\/props", "resource_stone"/);
  assert.match(scene, /loadPack\("decoration\/props", "weaponrack"/);
  assert.match(scene, /loadPack\("decoration\/props", "target"/);
  assert.match(scene, /loadPack\("decoration\/props", "barrel"/);
  assert.match(scene, /loadPack\("decoration\/props", "crate_A_big"/);
  assert.match(scene, /loadPack\("decoration\/props", "flag_green"/);
  assert.doesNotMatch(scene, /new THREE\.(?:BoxGeometry|CylinderGeometry|IcosahedronGeometry|ConeGeometry)/);
  assert.doesNotMatch(scene, /makePixelTexture|addFlowerBed|addLamp|addRoof/);
});

test("capital art manifest registers only sourced CC0 KayKit models", () => {
  const manifest = JSON.parse(read("assets/art-pipeline/manifest.json"));
  const assets = manifest.assets.filter(item => item.regionId === "capital-city");
  assert.equal(assets.length, 28);
  assert.ok(manifest.sources.some(source => source.sourceId === "kaykit-medieval-hexagon" && source.license === "CC0 1.0 Universal"));
  for (const item of assets) {
    assert.match(item.source, /github.com\/KayKit-Game-Assets\/KayKit-Medieval-Hexagon-Pack-1.0/);
    assert.match(item.export, /^assets\/vendor\/kaykit-medieval\//);
    assert.equal(item.license, "CC0 1.0 Universal");
    assert.equal(item.status, "integrated-by-pages-build");
  }
});
