/**
 * 古魯丁地監場景；保留房間布局、碰撞與傳送資料，裝飾改用官方 CC0 GLB。
 */
import { createGLTFAssetLoader, loadGLTFAsset } from "../../../src/engine/AssetLoader.js";

export function buildGurudinDungeon(THREE, scene, GLTFLoader = null) {
  const root = new THREE.Group();
  root.name = "region-01-gurudin-dungeon";
  const mat = (color, roughness = .94, emissive = 0) => new THREE.MeshStandardMaterial({ color, roughness, emissive });
  const stone = mat(0x555650), floorMat = mat(0x383b39), trim = mat(0x777263), dark = mat(0x242725), metal = mat(0x75664c), flameMat = new THREE.MeshStandardMaterial({color:0xff9a3c,emissive:0xff5a14,emissiveIntensity:1.6});
  const addBox = (name, w, h, d, x, y, z, material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    m.name = name; m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
  };
  // Main floor plane and modular grid seams.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(96,96), floorMat);
  floor.name = "crypt-floor"; floor.rotation.x = -Math.PI/2; floor.position.y = -.08; floor.receiveShadow = true; root.add(floor);
  for (let x=-48; x<=48; x+=4) addBox("floor-seam-x",.035,.018,96,x,.01,0,stone);
  for (let z=-48; z<=48; z+=4) addBox("floor-seam-z",96,.018,.035,0,.01,z,stone);
  // Perimeter walls establish a closed room; four corridors are opened inward.
  const wallH=5, thick=2;
  addBox("north-outer-wall",96,wallH,thick,0,wallH/2,47,stone);
  addBox("south-outer-wall",96,wallH,thick,0,wallH/2,-47,stone);
  addBox("west-outer-wall",thick,wallH,96,-47,wallH/2,0,stone);
  addBox("east-outer-wall",thick,wallH,96,47,wallH/2,0,stone);
  // Tomb chamber partitions: deliberately leave six-metre corridor openings.
  addBox("west-gallery-north-wall",18,4,1.4,-24,2,8.4,trim);
  addBox("west-gallery-south-wall",18,4,1.4,-24,2,-8.4,trim);
  addBox("east-gallery-north-wall",18,4,1.4,24,2,8.4,trim);
  addBox("east-gallery-south-wall",18,4,1.4,24,2,-8.4,trim);
  addBox("north-chamber-west-wall",1.4,5,20,-11,2.5,28,trim);
  addBox("north-chamber-east-wall",1.4,5,20,11,2.5,28,trim);
  addBox("north-chamber-back-wall",22,5,1.4,0,2.5,38,trim);
  addBox("south-crypt-west-wall",1.4,4,18,-12,2,-29,trim);
  addBox("south-crypt-east-wall",1.4,4,18,12,2,-29,trim);
  addBox("south-crypt-back-wall-left",9,4,1.4,-7.5,2,-38,trim);
  addBox("south-crypt-back-wall-right",9,4,1.4,7.5,2,-38,trim);
  // Repeated pillars, sarcophagi and rubble create readable navigation silhouettes.
  const pillarPositions=[[-11,5],[11,5],[-34,5],[34,5],[-34,-5],[34,-5],[-8,29],[8,29]];
  for (let i=0;i<pillarPositions.length;i++) {
    const [x,z]=pillarPositions[i];
    addBox("crypt-pillar-base-"+i,2.1,.5,2.1,x,.25,z,trim);
    addBox("crypt-pillar-shaft-"+i,1.35,3.1,1.35,x,2.05,z,stone);
    addBox("crypt-pillar-cap-"+i,2,.45,2,x,3.82,z,trim);
  }
  const sarcophagi=[[-31,0],[-24,-3],[31,0],[24,-3],[-5,-29],[5,-29]];
  for (let i=0;i<sarcophagi.length;i++) {
    const [x,z]=sarcophagi[i];
    addBox("stone-sarcophagus-"+i,3.2,.65,5,x,.34,z,trim);
    addBox("stone-sarcophagus-lid-"+i,3.45,.4,5.25,x,.86,z,stone);
  }
  // Ancient gate at the north crypt; lock state is driven by gameplay data.
  addBox("sealed-gate-frame-left",.7,4.2,.9,-2.4,2.1,18,metal);
  addBox("sealed-gate-frame-right",.7,4.2,.9,2.4,2.1,18,metal);
  addBox("sealed-gate-top",5.4,.7,1,0,4.2,18,metal);
  for(let i=0;i<7;i++) addBox("gate-bar-"+i,.18,3.4,.2,-1.8+i*.6,1.75,18,dark);
  // Torch sconces: flame and point light are subtle, warm and local.
  const torches=[[-10,0,6],[10,0,6],[-39,0,-3],[39,0,-3],[0,0,39]];
  const lights=[];
  torches.forEach(([x,y,z],i)=>{
    const sconce=addBox("torch-sconce-"+i,.35,.75,.35,x,2.2,z,metal);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.22,.62,7),flameMat); flame.name="torch-flame-"+i; flame.position.set(x,2.95,z); root.add(flame);
    const light=new THREE.PointLight(0xff9a4b,1.1,12,2); light.position.set(x,3.1,z); root.add(light); lights.push(light);
  });
  // Dark stone altar and a readable chest landmark.
  addBox("ancient-seal-altar",5,.7,4,0,.35,34,trim);
  addBox("ancient-seal-stone",1.4,2.2,1.4,0,1.8,34,metal);
  addBox("relic-chest-body",2,.9,1.25,-5,.45,-29,trim);
  addBox("relic-chest-lid",2.1,.35,1.35,-5,1.05,-29,metal);
  // Exit portal visual marker; actual transition is handled by region graph.
  const portal = new THREE.Group(); portal.name="portal-gurudin-01"; portal.position.set(0,0,-43); portal.userData.portal={kind:'dungeon_exit',name:'返回說話之島'};
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.7,.18,10,32),new THREE.MeshStandardMaterial({color:0x6c9bb7,emissive:0x285b83,emissiveIntensity:1.1}));
  ring.position.y=2.1; portal.add(ring);
  const glow=new THREE.PointLight(0x5798c9,1.5,10); glow.position.y=2.1; portal.add(glow); root.add(portal);
  const loadedAssets = [];
  const failedAssets = [];
  if (GLTFLoader) {
    const loader = createGLTFAssetLoader(GLTFLoader);
    const assetRoot = "./assets/vendor/kaykit-dungeon/Assets/gltf/";
    const addAsset = (file, placements) => {
      loadGLTFAsset(loader, assetRoot + file).then(gltf => {
        const bounds = new THREE.Box3().setFromObject(gltf.scene);
        const sourceHeight = Math.max(bounds.getSize(new THREE.Vector3()).y, 0.001);
        for (const placement of placements) {
          const model = gltf.scene.clone(true);
          model.name = "kaykit-dungeon-" + file;
          model.scale.setScalar((placement.height ?? 2) / sourceHeight);
          model.position.set(placement.x, placement.y ?? 0, placement.z);
          model.rotation.y = placement.rotation ?? 0;
          model.updateMatrixWorld(true);
          const modelBounds = new THREE.Box3().setFromObject(model);
          model.position.y -= modelBounds.min.y;
          model.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
          root.add(model);
        }
        loadedAssets.push(file);
      }).catch(error => { failedAssets.push(file); console.error("Dungeon asset failed to load:", file, error); });
    };
    for (let i=0;i<pillarPositions.length;i++) {
      for (const part of ["base","shaft","cap"]) {
        const old = root.getObjectByName("crypt-pillar-" + part + "-" + i);
        if (old) old.visible = false;
      }
    }
    addAsset("pillar_decorated.gltf.glb", pillarPositions.map(([x,z]) => ({x,y:0,z,height:4.25})));
    torches.forEach(([x,y,z],i) => {
      for (const name of ["torch-sconce-" + i,"torch-flame-" + i]) { const old=root.getObjectByName(name); if(old) old.visible=false; }
    });
    addAsset("torch_mounted.gltf.glb", torches.map(([x,y,z]) => ({x,y:0,z,height:2.8})));
    for (let i=0;i<sarcophagi.length;i++) {
      for (const name of ["stone-sarcophagus-"+i,"stone-sarcophagus-lid-"+i]) { const old=root.getObjectByName(name); if(old) old.visible=false; }
    }
    for (const name of ["relic-chest-body","relic-chest-lid","ancient-seal-altar","ancient-seal-stone"]) {
      const old = root.getObjectByName(name);
      if (old) old.visible = false;
    }
    for (const name of ["sealed-gate-frame-left","sealed-gate-frame-right","sealed-gate-top"]) {
      const old=root.getObjectByName(name);
      if(old) old.visible=false;
    }
    for(let i=0;i<7;i++){const old=root.getObjectByName("gate-bar-"+i);if(old)old.visible=false;}
    addAsset("wall_gated.gltf.glb", [{x:0,y:0,z:18,height:4.8}]);
    addAsset("chest.glb", [{x:-5,y:0,z:-29,height:1.25}]);
    addAsset("chest_gold.glb", [{x:0,y:0,z:34,height:1.45}]);
    addAsset("rubble_large.gltf.glb", [{x:-39,y:0,z:12,height:1.2},{x:39,y:0,z:12,height:1.2},{x:-39,y:0,z:-18,height:1.2},{x:39,y:0,z:-18,height:1.2}]);
    // Replace the blockout perimeter and chamber partitions with a modular sourced wall.
    const oldWallNames = [
      "north-outer-wall","south-outer-wall","west-outer-wall","east-outer-wall",
      "west-gallery-north-wall","west-gallery-south-wall","east-gallery-north-wall","east-gallery-south-wall",
      "north-chamber-west-wall","north-chamber-east-wall","north-chamber-back-wall",
      "south-crypt-west-wall","south-crypt-east-wall","south-crypt-back-wall-left","south-crypt-back-wall-right"
    ];
    for (const name of oldWallNames) { const old=root.getObjectByName(name); if(old) old.visible=false; }
    root.traverse(object => { if(object.isMesh && object.name.startsWith("floor-seam-")) object.visible=false; });
    loadGLTFAsset(loader, assetRoot + "wall.gltf.glb").then(gltf => {
      const sourceBounds = new THREE.Box3().setFromObject(gltf.scene);
      const sourceSize = sourceBounds.getSize(new THREE.Vector3());
      const scale = 5 / Math.max(sourceSize.y, 0.001);
      const sourceRunsAlongX = sourceSize.x >= sourceSize.z;
      const segmentLength = Math.max(1.5, Math.max(sourceSize.x, sourceSize.z) * scale);
      const placeRun = (axis, fixed, center, length, rotation=0) => {
        const count = Math.max(1, Math.ceil(length / segmentLength));
        const spacing = length / count;
        for (let i=0;i<count;i++) {
          const along = center - length/2 + spacing*(i+.5);
          const model = gltf.scene.clone(true);
          model.name = "kaykit-dungeon-wall";
          model.scale.setScalar(scale);
          model.rotation.y = rotation + (sourceRunsAlongX ? 0 : Math.PI/2);
          model.position.set(axis==="x" ? along : fixed, 0, axis==="x" ? fixed : along);
          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const midpoint = bounds.getCenter(new THREE.Vector3());
          model.position.x += model.position.x - midpoint.x;
          model.position.z += model.position.z - midpoint.z;
          model.position.y -= bounds.min.y;
          model.traverse(object => { if(object.isMesh){object.castShadow=true;object.receiveShadow=true;} });
          root.add(model);
        }
      };
      placeRun("x",-47,0,92,0);
      placeRun("x",47,0,92,0);
      placeRun("z",-47,0,92,Math.PI/2);
      placeRun("z",47,0,92,Math.PI/2);
      placeRun("x",8.4,-24,18,0);
      placeRun("x",-8.4,-24,18,0);
      placeRun("x",8.4,24,18,0);
      placeRun("x",-8.4,24,18,0);
      placeRun("z",-11,28,20,Math.PI/2);
      placeRun("z",11,28,20,Math.PI/2);
      placeRun("x",38,0,22,0);
      placeRun("z",-12,-29,18,Math.PI/2);
      placeRun("z",12,-29,18,Math.PI/2);
      placeRun("x",-38,-7.5,9,0);
      placeRun("x",-38,7.5,9,0);
      loadedAssets.push("wall.gltf.glb");
    }).catch(error => { failedAssets.push("wall.gltf.glb"); console.error("Dungeon wall asset failed to load:", error); });
  }
  scene.add(root);
  const blockers = [
    {x:-24,z:8.4,w:18,d:1.4},{x:-24,z:-8.4,w:18,d:1.4},
    {x:24,z:8.4,w:18,d:1.4},{x:24,z:-8.4,w:18,d:1.4},
    {x:-11,z:28,w:1.4,d:20},{x:11,z:28,w:1.4,d:20},{x:0,z:38,w:22,d:1.4},
    {x:-12,z:-29,w:1.4,d:18},{x:12,z:-29,w:1.4,d:18},{x:-7.5,z:-38,w:9,d:1.4},{x:7.5,z:-38,w:9,d:1.4},
    {x:-11,z:5,w:2.1,d:2.1},{x:11,z:5,w:2.1,d:2.1},
    {x:-34,z:5,w:2.1,d:2.1},{x:34,z:5,w:2.1,d:2.1},
    {x:-34,z:-5,w:2.1,d:2.1},{x:34,z:-5,w:2.1,d:2.1},
    {x:-8,z:29,w:2,d:2},{x:8,z:29,w:2,d:2},
    {x:-31,z:0,w:3.45,d:5.25},{x:-24,z:-3,w:3.45,d:5.25},
    {x:31,z:0,w:3.45,d:5.25},{x:24,z:-3,w:3.45,d:5.25},
    {x:-5,z:-29,w:3.45,d:5.25},{x:5,z:-29,w:3.45,d:5.25},
    {x:0,z:18,w:5.4,d:1}
  ];
  return {group:root, lights, portal, blockers, spawn:{x:0,z:-34}, bounds:{minX:-45,maxX:45,minZ:-45,maxZ:45}, loadedAssets, failedAssets};
}
