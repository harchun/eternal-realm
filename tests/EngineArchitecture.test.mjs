import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createGameRenderer, resizeGameRenderer } from "../src/engine/Renderer.js";
import { createGameCamera, resizeGameCamera } from "../src/engine/Camera.js";
import { createWorldLighting } from "../src/engine/Lighting.js";
import { createGLTFAssetLoader, loadGLTFAsset } from "../src/engine/AssetLoader.js";
import { WorldSceneManager } from "../src/engine/WorldSceneManager.js";
import { FixedStepLoop } from "../src/engine/FixedStepLoop.js";

const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("renderer factory enables WebGL shadows and color pipeline", () => {
  class FakeRenderer {
    constructor(options) { this.options = options; this.shadowMap = {}; this.calls = []; }
    setPixelRatio(value) { this.pixelRatio = value; }
    setSize(...args) { this.size = args; }
  }
  const renderer = createGameRenderer({ WebGLRenderer: FakeRenderer, PCFSoftShadowMap: 7, SRGBColorSpace: 8, ACESFilmicToneMapping: 9 }, {}, { pixelRatioCap: 1.4 });
  assert.equal(renderer.shadowMap.enabled, true);
  assert.equal(renderer.shadowMap.type, 7);
  assert.equal(renderer.outputColorSpace, 8);
  assert.equal(renderer.toneMapping, 9);
  resizeGameRenderer(renderer, 900, 500);
  assert.deepEqual(renderer.size, [900, 500, false]);
});

test("camera factory uses an orthographic projection and preserves aspect on resize", () => {
  class FakeCamera {
    constructor(left, right, top, bottom, near, far) { Object.assign(this, {left,right,top,bottom,near,far,userData:{},position:{set:(...v)=>this.positionValue=v},zoom:1}); }
    lookAt(...v) { this.lookTarget = v; }
    updateProjectionMatrix() { this.updated = true; }
  }
  const camera = createGameCamera({ OrthographicCamera: FakeCamera }, { aspect: 2, viewHeight: 16 });
  assert.equal(camera.left, -16);
  assert.equal(camera.right, 16);
  assert.equal(camera.top, 8);
  assert.equal(camera.bottom, -8);
  resizeGameCamera(camera, 1000, 500);
  assert.equal(camera.left, -16);
  assert.equal(camera.right, 16);
  assert.equal(camera.updated, true);
});

test("world lighting exposes animated day/night lights and shadow casting sun", () => {
  class FakeLight {
    constructor(...args) { this.args=args; this.position={set:(...v)=>this.positionValue=v}; this.shadow={mapSize:{set:(...v)=>this.mapSize=v},camera:{}}; }
  }
  const scene={children:[],add(light){this.children.push(light)}};
  const lights=createWorldLighting({HemisphereLight:FakeLight,DirectionalLight:FakeLight},scene,{shadowMapSize:1024});
  assert.equal(scene.children.length,3);
  assert.equal(lights.sun.castShadow,true);
  assert.deepEqual(lights.sun.mapSize,[1024,1024]);
  assert.equal(lights.moonFill.args[1],0);
});

test("shared GLTF loader resolves models and reports failures", async () => {
  class FakeLoader {
    load(url,onLoad,onProgress,onError) {
      if(url.includes("missing")) onError(new Error("missing"));
      else onLoad({scene:{name:"model"}});
    }
  }
  const loader=createGLTFAssetLoader(FakeLoader);
  assert.equal((await loadGLTFAsset(loader,"model.gltf")).scene.name,"model");
  await assert.rejects(loadGLTFAsset(loader,"missing.gltf"),/missing/);
});

test("world scene manager registers, switches and disposes named region groups", () => {
  const scene={add(group){group.parent=this},remove(group){group.parent=null}};
  const manager=new WorldSceneManager(scene);
  const capital={visible:true,parent:null},forest={visible:true,parent:null};
  manager.register("capital-city",capital,{active:true});
  manager.register("forest",forest);
  assert.equal(capital.visible,true);
  assert.equal(forest.visible,false);
  manager.setActive("forest");
  assert.equal(capital.visible,false);
  assert.equal(forest.visible,true);
  assert.equal(manager.dispose("forest"),true);
  assert.equal(manager.get("forest"),null);
});

test("game entry wires the modular engine and capital uses shared glTF loader", () => {
  const html=source("index.html");
  const capital=source("src/world/CapitalCityHD2D.js");
  assert.match(html,/createGameRenderer\(THREE/);
  assert.match(html,/createGameCamera\(THREE/);
  assert.match(html,/createWorldLighting\(THREE,scene/);
  assert.match(html,/new WorldSceneManager\(scene\)/);
  assert.match(html,/resizeGameCamera\(camera/);
  assert.match(capital,/loadGLTFAsset\(loader/);
});

test("capital collision blockers use transformed world-space bounds", () => {
  const base = source("src/world/CapitalCity.js");
  const detail = source("src/world/CapitalCityHD2D.js");
  assert.ok(base.includes("new THREE.Box3().setFromObject(mesh)"));
  assert.ok(base.includes("center.x,z:center.z"));
  assert.ok(detail.includes('object.geometry?.type === "PlaneGeometry"'), "detail layer must leave 3D production geometry to sourced assets");
  for (const primitive of ["BoxGeometry", "CylinderGeometry", "IcosahedronGeometry", "ConeGeometry"]) {
    assert.ok(!detail.includes("new THREE." + primitive), "procedural art primitive remains: " + primitive);
  }
});

test("capital region remains monster-free and the runtime blocks hostile actions inside it", () => {
  const region = JSON.parse(source("assets/maps/regions/capital-city.json"));
  const html = source("index.html");
  const detail = source("src/world/CapitalCityHD2D.js");
  assert.equal(region.safeZone,true);
  assert.equal(region.allowHostileSpawns,false);
  assert.equal(region.allowHostileAggro,false);
  assert.equal(region.allowHostileAttacks,false);
  assert.ok(html.includes("const isInsideCapital=(position)=>"));
  assert.ok(html.includes("inSafeZone:inCampSafeZone"));
  assert.ok(html.includes("if(!inCampSafeZone&&m.aggro"));
  assert.ok(detail.includes("root.userData.allowHostileSpawns = false"));
});

test("capital service buildings connect to the existing interiors without revealing the starter village", () => {
  const html = source("index.html");
  assert.ok(html.includes("capitalServiceLayout="));
  assert.ok(html.includes("capitalCity.group.add(door.entrance)"));
  assert.ok(html.includes("door.spawn={x:layout.spawn[0],z:layout.spawn[1]}"));
  assert.ok(html.includes("door.id==='general-store'?'general'"));
  assert.ok(html.includes("if(activeInterior)return;"));
  assert.ok(!html.includes("talkingIslandVillage.group.visible=true"));
});


test("game entry runs simulation through the fixed-step engine loop", () => {
  const html = source("index.html");
  assert.match(html, /import \{ FixedStepLoop \} from '.\/src\/engine\/FixedStepLoop\.js'/);
  assert.match(html, /function updateFrame\(dt\)/);
  assert.match(html, /function renderFrame\(\)/);
  assert.match(html, /new FixedStepLoop\(\{update:updateFrame,render:renderFrame/);
  assert.match(html, /fixedLoop\.start\(\)/);
  assert.match(html, /fixedLoop\.resetClock\(\)/);
  assert.doesNotMatch(html, /function animate\(\)/);
  assert.equal(typeof FixedStepLoop, "function");
});
