/**
 * Talking Island village blockout.
 * Scale: 1 world unit = 1 metre; player reference height ≈ 1.8 m.
 * Geometry is intentionally low-poly and data-driven for later art replacement.
 */
export function buildTalkingIslandVillage(THREE, scene) {
  const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
  const stone=mat(0x77766a), paleStone=mat(0x9b927d), plaster=mat(0xc8b995),
    timber=mat(0x60452e), darkWood=mat(0x392c23), roof=mat(0x55443a),
    roofBlue=mat(0x405b60), glass=new THREE.MeshStandardMaterial({color:0x8eb9bd,roughness:.28,metalness:.12}),
    grass=mat(0x536b4b), gold=mat(0xd9b66e);
  const root=new THREE.Group();root.name="talking-island-village";
  const colliders=[];
  const addBox=(parent,w,h,d,material,x,y,z,shadow=true)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);
    m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;
  };
  const addBuilding=(name,x,z,w=6,d=5,wallH=3,roofMat=roof)=>{
    const g=new THREE.Group();g.name=name;g.position.set(x,0,z);
    addBox(g,w+.35,.22,d+.35,stone,0,.11,0);
    addBox(g,w,wallH,.18,plaster,0,.22+wallH/2,-d/2+.09);
    addBox(g,.18,wallH,d,plaster,-w/2+.09,.22+wallH/2,0);
    addBox(g,.18,wallH,d,plaster,w/2-.09,.22+wallH/2,0);
    addBox(g,(w-1.15)/2,wallH,.18,plaster,-(w+1.15)/4,.22+wallH/2,d/2-.09);
    addBox(g,(w-1.15)/2,wallH,.18,plaster,(w+1.15)/4,.22+wallH/2,d/2-.09);
    // Front door and lintel; facade is decorative in this blockout.
    addBox(g,1.05,2.12,.14,darkWood,0,1.28,d/2-.23);
    addBox(g,1.34,.18,.22,timber,0,2.42,d/2+.02);
    for(const wx of [-w*.29,w*.29]){
      addBox(g,1.05,.9,.13,timber,wx,1.85,d/2+.08);
      addBox(g,.82,.68,.05,glass,wx,1.85,d/2+.16,false);
      addBox(g,.055,.76,.06,darkWood,wx,1.85,d/2+.2,false);
    }
    for(const side of [-1,1]){
      const p=addBox(g,w*.64,.24,d+.5,roofMat,side*w*.22,wallH+.58,0);
      p.rotation.z=side*-.48;
    }
    addBox(g,.22,.22,d+.6,timber,0,wallH+1.28,0);
    addBox(g,1.4,.15,.7,paleStone,0,.075,d/2+.48);
    // Collision footprint excludes the doorway centre to keep a walk-up approach.
    colliders.push({x:x-w/2-.35,z:z-d/2-.35,w:w+.7,d:d+.7,door:{x,z:z+d/2+.85,r:1.05}});
    root.add(g);return g;
  };
  // Main plaza and intersecting stone streets.
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(6.7,48),mat(0x8a806c));
  plaza.rotation.x=-Math.PI/2;plaza.position.set(0,.035,0);plaza.receiveShadow=true;root.add(plaza);
  const plazaRing=new THREE.Mesh(new THREE.RingGeometry(6.25,6.42,48),gold);
  plazaRing.rotation.x=-Math.PI/2;plazaRing.position.y=.055;root.add(plazaRing);
  const roads=[
    {w:5.2,d:42,x:0,z:0},{w:34,d:4.8,x:0,z:0},
    {w:4.2,d:16,x:-10,z:0},{w:4.2,d:16,x:10,z:0}
  ];
  for(const r of roads){const p=new THREE.Mesh(new THREE.PlaneGeometry(r.w,r.d),paleStone);p.rotation.x=-Math.PI/2;p.position.set(r.x,.025,r.z);p.receiveShadow=true;root.add(p)}
  // Tile seams make the walkable lanes legible at the isometric camera angle.
  for(let z=-19;z<=19;z+=2.5)for(const x of [-2.45,2.45])
    addBox(root,.08,.025,.12,stone,x,.045,z,false);
  for(let x=-16;x<=16;x+=2.5)for(const z of [-2.25,2.25])
    addBox(root,.12,.025,.08,stone,x,.045,z,false);
  // Four readable town buildings around, but not blocking, the central crossroad.
  addBuilding("weapon-shop", -10.2,-8.3,6.2,5.6,3.1,roofBlue);
  addBuilding("general-store", 10.2,-8.3,6.2,5.6,3.1);
  addBuilding("warehouse", -10.2,8.3,6.2,5.6,3.1);
  addBuilding("inn", 10.2,8.3,6.2,5.6,3.1,roofBlue);
  // Small well / fountain landmark in the square.
  const well=new THREE.Group();well.name="village-well";well.position.set(0,0,0);
  const basin=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.18,.48,16),stone);basin.position.y=.24;well.add(basin);
  const water=new THREE.Mesh(new THREE.CircleGeometry(.82,24),new THREE.MeshStandardMaterial({color:0x5b9b9b,roughness:.22,metalness:.25}));
  water.rotation.x=-Math.PI/2;water.position.y=.49;well.add(water);
  const postMat=timber;
  for(const x of [-.8,.8])addBox(well,.13,1.5,.13,postMat,x,1.18,0);
  addBox(well,2.05,.14,.2,postMat,0,1.95,0);
  root.add(well);
  // Decorative street lamps and planters.
  for(const [x,z] of [[-5.8,-5.8],[5.8,-5.8],[-5.8,5.8],[5.8,5.8]]){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,2.45,8),timber);pole.position.set(x,1.225,z);root.add(pole);
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.38,.42),gold);lamp.position.set(x,2.55,z);root.add(lamp);
    const glow=new THREE.PointLight(0xffd58b,.45,5);glow.position.set(x,2.5,z);root.add(glow);
  }
  // Town boundary markers and trees outside the main circulation area.
  for(const [x,z] of [[-17,-16],[17,-16],[-17,16],[17,16]]){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,1.5,8),timber);trunk.position.set(x,.75,z);trunk.castShadow=true;root.add(trunk);
    for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.ConeGeometry(1.1-i*.16,1.5,8),mat(i===0?0x244a32:0x315b3a));crown.position.set(x,1.65+i*.58,z);crown.castShadow=true;root.add(crown)}
  }
  // NPCs are independent clickable groups, with a floating service marker.
  const npcSpecs=[
    {id:"weapon",name:"武器商人・羅伊",role:"武器商店",x:-5.8,z:-8.3,color:0x8b6542,desc:"販售新手用的長劍、短弓與法杖。先整理裝備，再到村外迎戰魔物。"},
    {id:"general",name:"雜貨商・莉娜",role:"雜貨商店",x:5.8,z:-8.3,color:0x668b75,desc:"村莊補給品都在這裡。出發狩獵前，記得確認藥水與背包空間。"},
    {id:"warehouse",name:"倉庫管理員・班",role:"倉庫",x:-5.8,z:8.3,color:0x667b91,desc:"倉庫可保管冒險途中取得的素材與裝備。靠近晨曦營地守衛隊長也能使用現有倉庫功能。"},
    {id:"inn",name:"旅店老闆・瑪莎",role:"旅店",x:5.8,z:8.3,color:0x8b6b82,desc:"旅店是冒險者休息與交換情報的地方。更多休息與旅館功能將在後續版本開放。"},
    {id:"guide",name:"新手嚮導・艾文",role:"新手指引",x:-2.8,z:5.8,color:0x8a8b56,desc:"沿著石板大道前往村外。先熟悉戰鬥、補給與裝備，再挑戰更危險的區域。"}
  ];
  const npcs=[];
  for(const spec of npcSpecs){
    const g=new THREE.Group();g.name="town-npc-"+spec.id;g.position.set(spec.x,0,spec.z);g.userData.townNpc=spec;
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.27,.34,.92,9),mat(spec.color));body.position.y=.68;body.castShadow=true;g.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.235,12,10),mat(0xd8ad88));head.position.y=1.34;head.castShadow=true;g.add(head);
    const belt=new THREE.Mesh(new THREE.BoxGeometry(.58,.12,.4),gold);belt.position.y=.55;g.add(belt);
    const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:0xf2d17a}));marker.position.y=1.95;g.add(marker);
    const nameCanvas=document.createElement("canvas");nameCanvas.width=256;nameCanvas.height=64;
    const ctx=nameCanvas.getContext("2d");ctx.fillStyle="#f3dfb2";ctx.font="bold 24px sans-serif";ctx.textAlign="center";ctx.fillText(spec.name,128,42);
    const tex=new THREE.CanvasTexture(nameCanvas);tex.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
    label.position.y=2.35;label.scale.set(2.4,.6,1);g.add(label);
    root.add(g);npcs.push(g);
  }
  scene.add(root);
  return {group:root,npcs,colliders};
}

/** Returns true when the candidate point overlaps a building footprint. */
export function isVillagePositionBlocked(x,z,colliders,radius=.48){
  for(const c of colliders){
    const left=c.x-c.w/2-radius,right=c.x+c.w/2+radius;
    const top=c.z-c.d/2-radius,bottom=c.z+c.d/2+radius;
    const inFootprint=x>left&&x<right&&z>top&&z<bottom;
    if(!inFootprint)continue;
    const door=c.door;
    if(door&&Math.abs(x-door.x)<door.r&&Math.abs(z-door.z)<radius+1.15)continue;
    return true;
  }
  return false;
}
