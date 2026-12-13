/**
 * Talking Island village blockout.
 * Scale: 1 world unit = 1 metre; player reference height ≈ 1.8 m.
 * Geometry is intentionally low-poly and data-driven for later art replacement.
 */
export function buildTalkingIslandVillage(THREE, scene) {
  const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
  const stone=mat(0x77766a), paleStone=mat(0x9b927d), plaster=mat(0xc8b995),
    timber=mat(0x60452e), darkWood=mat(0x392c23), roof=mat(0x55443a),
    roofBlue=mat(0x405b60), glass=new THREE.MeshStandardMaterial({color:0x8eb9bd,roughness:.28,metalness:.12,emissive:0xffa45c,emissiveIntensity:0}),
    grass=mat(0x536b4b), gold=mat(0xd9b66e);
  const root=new THREE.Group();root.name="talking-island-village";
  const colliders=[];
  const buildingEntrances=[];
  const buildingDoors=[];
  const outdoorLights=[];
  const windowMaterials=[];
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
    // Hinged front door: the pivot stays at the left jamb so the leaf can swing open.
    const doorPivot=new THREE.Group();doorPivot.name=name+"-door-pivot";
    doorPivot.position.set(-.525,1.28,d/2-.23);g.add(doorPivot);
    const doorLeaf=addBox(doorPivot,1.05,2.12,.14,darkWood,.525,0,0);
    doorLeaf.castShadow=true;
    buildingDoors.push({id:name,pivot:doorPivot,openAngle:-Math.PI*.43});
    addBox(g,1.34,.18,.22,timber,0,2.42,d/2+.02);
    for(const wx of [-w*.29,w*.29]){
      addBox(g,1.05,.9,.13,timber,wx,1.85,d/2+.08);
      const windowPane=addBox(g,.82,.68,.05,glass,wx,1.85,d/2+.16,false);windowMaterials.push(windowPane.material);
      addBox(g,.055,.76,.06,darkWood,wx,1.85,d/2+.2,false);
    }
    for(const side of [-1,1]){
      const p=addBox(g,w*.64,.24,d+.5,roofMat,side*w*.22,wallH+.58,0);
      p.rotation.z=side*-.48;
    }
    addBox(g,.22,.22,d+.6,timber,0,wallH+1.28,0);
    // Layered eave trim and roof seams give each blockout building a readable silhouette.
    for(const side of [-1,1]){
      addBox(g,w*.68,.12,.16,darkWood,side*w*.22,wallH+.34,d/2+.12);
      for(let row=0;row<3;row++){
        const seam=addBox(g,w*.61,.045,.09,mat(roofMat===roofBlue?0x30494d:0x40352d),side*w*.22,wallH+.43+row*.24,-d*.28+row*.28,false);
        seam.rotation.z=side*-.48;
      }
    }
    addBox(g,1.4,.15,.7,paleStone,0,.075,d/2+.48);
    const sign=addBox(g,1.9,.48,.13,darkWood,0,2.72,d/2+.2);
    sign.castShadow=true;
    const signCanvas=document.createElement("canvas");signCanvas.width=384;signCanvas.height=96;
    const signCtx=signCanvas.getContext("2d");signCtx.fillStyle="#e8d2a5";signCtx.font="bold 44px sans-serif";signCtx.textAlign="center";
    signCtx.fillText(({ "weapon-shop":"武器店","general-store":"雜貨店","warehouse":"倉庫","inn":"旅店" })[name]||name,192,64);
    const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
    const signSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:signTexture,transparent:true,depthWrite:false}));
    signSprite.position.set(0,2.72,d/2+.29);signSprite.scale.set(1.72,.43,1);g.add(signSprite);
    // Collision footprint excludes the doorway centre to keep a walk-up approach.
    colliders.push({x:x-w/2-.35,z:z-d/2-.35,w:w+.7,d:d+.7,door:{x,z:z+d/2+.85,r:1.05}});
    const entrance=new THREE.Group();entrance.name=name+"-entrance";entrance.position.set(x,0,z+d/2+.95);entrance.userData.buildingDoor={id:name};
    const marker=new THREE.Mesh(new THREE.TorusGeometry(.55,.055,8,20),gold);marker.rotation.x=Math.PI/2;marker.position.y=.08;entrance.add(marker);
    const glyph=new THREE.Mesh(new THREE.ConeGeometry(.16,.28,4),gold);glyph.position.y=1.15;entrance.add(glyph);
    root.add(entrance);buildingEntrances.push({id:name,group:g,entrance,spawn:{x,z:z+d/2+.95}});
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

  // Warm street lamps are kept dim by day and enabled by the day/night controller.
  const lampPositions=[[-6.8,-15.5],[6.8,-15.5],[-15.2,-3.8],[15.2,-3.8],[-6.8,15.5],[6.8,15.5]];
  for(let i=0;i<lampPositions.length;i++){
    const [x,z]=lampPositions[i],lamp=new THREE.Group();lamp.name="village-street-lamp-"+i;lamp.position.set(x,0,z);
    const poleMat=mat(0x493c2d),metalMat=mat(0x78654b);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.075,.11,3.25,8),poleMat);pole.position.y=1.62;pole.castShadow=true;lamp.add(pole);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.62,.09,.09),metalMat);arm.position.set(.24,3.12,0);lamp.add(arm);
    const housing=new THREE.Mesh(new THREE.BoxGeometry(.38,.32,.38),metalMat);housing.position.set(.48,2.91,0);lamp.add(housing);
    const bulbMat=new THREE.MeshStandardMaterial({color:0xffd49a,emissive:0xffa84c,emissiveIntensity:0});
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),bulbMat);bulb.position.set(.48,2.69,0);lamp.add(bulb);
    const glow=new THREE.PointLight(0xffb968,0,9,2);glow.position.set(.48,2.62,0);lamp.add(glow);
    root.add(lamp);outdoorLights.push({light:glow,bulb:bulbMat});
  }

  // Instanced indoor rooms are staged away from the outdoor map and enabled only while entered.
  const interiorRooms=[];
  const interiorNpcs=[];
  const interiorColliders=[];
  const interiorSpecs=[
    {id:"weapon-shop",title:"武器店",x:100,z:100,wall:0x75624b,accent:0x9b7948},
    {id:"general-store",title:"雜貨店",x:120,z:100,wall:0x66745e,accent:0x9a8a5d},
    {id:"warehouse",title:"倉庫",x:140,z:100,wall:0x596b78,accent:0x8a9a9a},
    {id:"inn",title:"旅店",x:160,z:100,wall:0x765c70,accent:0xb58c65}
  ];
  for(const spec of interiorSpecs){
    const room=new THREE.Group();room.name="interior-"+spec.id;room.visible=false;room.position.set(spec.x,0,spec.z);
    const floorMat=mat(0x746b58),wallMat=mat(spec.wall),trimMat=mat(spec.accent),woodMat=mat(0x493629);
    addBox(room,8,.22,7,floorMat,0,-.11,0);
    addBox(room,8,3,.22,wallMat,0,1.5,-3.5);
    addBox(room,.22,3,7,wallMat,-4,1.5,0);
    addBox(room,.22,3,7,wallMat,4,1.5,0);
    addBox(room,3.4,3,.22,wallMat,-2.3,1.5,3.5);
    addBox(room,3.4,3,.22,wallMat,2.3,1.5,3.5);
    addBox(room,8,.16,.18,trimMat,0,2.85,-3.34);
    // A central runner and warm wall lamps make the room read as an occupied interior.
    const rugMat=mat(spec.id==="inn"?0x76504a:0x65533d);
    const rug=new THREE.Mesh(new THREE.PlaneGeometry(2.25,2.8),rugMat);rug.rotation.x=-Math.PI/2;rug.position.set(0,.012,.35);room.add(rug);
    for(const lampX of [-3.35,3.35]){
      const sconce=addBox(room,.18,.42,.12,trimMat,lampX,2.05,-3.28,false);
      const glow=new THREE.PointLight(spec.id==="inn"?0xffbd78:0xffd79b,.32,5);glow.position.set(lampX,2.1,-2.85);room.add(glow);
      const flame=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:0xffd38a}));flame.position.set(lampX,2.12,-3.18);room.add(flame);
    }
    if(spec.id==="weapon-shop"||spec.id==="general-store"){
      addBox(room,3.2,.95,.8,woodMat,0,.48,-1.65);
      interiorColliders.push({room:spec.id,x:0,z:-1.65,w:3.2,d:.8});
      for(let i=0;i<3;i++)addBox(room,.12,.9,.12,trimMat,-1.2+i*1.2,1.15,-3.12);
      if(spec.id==="weapon-shop"){addBox(room,.12,1.7,.12,trimMat,-2.8,1.05,-2.5);addBox(room,.12,1.7,.12,trimMat,2.8,1.05,-2.5);}
    }else if(spec.id==="warehouse"){
      for(let row=0;row<2;row++)for(let col=0;col<3;col++){addBox(room,1.05,.65,.75,woodMat,-2.4+col*2.4,.42+row*.9,-2.65);if(row===0)interiorColliders.push({room:spec.id,x:-2.4+col*2.4,z:-2.65,w:1.05,d:.75});}
    }else{
      addBox(room,2.5,.38,1.5,woodMat,-1.7,.2,-1.8);
      addBox(room,1.3,.75,.9,woodMat,2.1,.38,-1.7);
      interiorColliders.push({room:spec.id,x:-1.7,z:-1.8,w:2.5,d:1.5},{room:spec.id,x:2.1,z:-1.7,w:1.3,d:.9});
      addBox(room,1.1,.12,.12,trimMat,2.1,.82,-1.7);
    }
    const staffId=({ "weapon-shop":"weapon","general-store":"general","warehouse":"warehouse","inn":"inn" })[spec.id];
    const staffSpec=({weapon:{id:"weapon",name:"武器商人・羅伊",role:"武器商店",color:0x8b6542,desc:"販售新手用的長劍、短弓與法杖。先整理裝備，再到村外迎戰魔物。"},general:{id:"general",name:"雜貨商・莉娜",role:"雜貨商店",color:0x668b75,desc:"村莊補給品都在這裡。出發狩獵前，記得確認藥水與背包空間。"},warehouse:{id:"warehouse",name:"倉庫管理員・班",role:"倉庫",color:0x667b91,desc:"倉庫可保管冒險途中取得的素材與裝備。"},inn:{id:"inn",name:"旅店老闆・瑪莎",role:"旅店",color:0x8b6b82,desc:"旅店是冒險者休息與交換情報的地方。"}})[staffId];
    const staff=new THREE.Group();staff.name="interior-staff-"+staffId;staff.position.set(0,0,-2.35);staff.userData.townNpc=staffSpec;
    const staffBody=new THREE.Mesh(new THREE.CylinderGeometry(.27,.34,.92,9),mat(staffSpec.color));staffBody.position.y=.68;staffBody.castShadow=true;staff.add(staffBody);
    const staffHead=new THREE.Mesh(new THREE.SphereGeometry(.235,12,10),mat(0xd8ad88));staffHead.position.y=1.34;staffHead.castShadow=true;staff.add(staffHead);
    const staffArmMat=mat(staffSpec.color);
    const staffLeftArm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.43,4,7),staffArmMat);staffLeftArm.position.set(-.34,.83,0);staffLeftArm.rotation.z=-.12;staff.add(staffLeftArm);
    const staffRightArm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.43,4,7),staffArmMat);staffRightArm.position.set(.34,.83,0);staffRightArm.rotation.z=.12;staff.add(staffRightArm);
    const staffBelt=new THREE.Mesh(new THREE.BoxGeometry(.58,.12,.4),gold);staffBelt.position.y=.55;staff.add(staffBelt);
    const staffApron=new THREE.Mesh(new THREE.BoxGeometry(.48,.48,.045),mat(staffId==="general"?0x385d48:staffId==="inn"?0x6d3f43:staffId==="warehouse"?0x43566a:0x5a3829));staffApron.position.set(0,.82,.19);staff.add(staffApron);
    if(staffId==="weapon"){const hammer=new THREE.Mesh(new THREE.BoxGeometry(.12,.42,.12),darkWood);hammer.position.set(.39,.88,-.02);hammer.rotation.z=-.35;staff.add(hammer)}
    if(staffId==="general"){const pouch=new THREE.Mesh(new THREE.BoxGeometry(.24,.25,.2),gold);pouch.position.set(-.34,.65,.04);staff.add(pouch)}
    if(staffId==="warehouse"){const strap=new THREE.Mesh(new THREE.BoxGeometry(.12,.72,.08),gold);strap.position.set(.13,.94,.22);strap.rotation.z=-.28;staff.add(strap)}
    if(staffId==="inn"){const bow=new THREE.Mesh(new THREE.TorusGeometry(.22,.035,6,12,Math.PI),gold);bow.position.set(0,1.62,.02);staff.add(bow)}
    const staffMarker=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:0xf2d17a}));staffMarker.position.y=1.95;staff.add(staffMarker);
    staff.userData.animationParts={body:staffBody,head:staffHead,marker:staffMarker,leftArm:staffLeftArm,rightArm:staffRightArm};
    const staffCanvas=document.createElement("canvas");staffCanvas.width=256;staffCanvas.height=64;
    const staffCtx=staffCanvas.getContext("2d");staffCtx.fillStyle="#f3dfb2";staffCtx.font="bold 24px sans-serif";staffCtx.textAlign="center";staffCtx.fillText(staffSpec.name,128,42);
    const staffTexture=new THREE.CanvasTexture(staffCanvas);staffTexture.colorSpace=THREE.SRGBColorSpace;
    const staffLabel=new THREE.Sprite(new THREE.SpriteMaterial({map:staffTexture,transparent:true,depthWrite:false}));staffLabel.position.y=2.35;staffLabel.scale.set(2.4,.6,1);staff.add(staffLabel);
    room.add(staff);interiorNpcs.push(staff);
    interiorColliders.push({room:spec.id,x:0,z:-2.35,w:.85,d:.7});
    const exit=new THREE.Group();exit.name="exit-"+spec.id;exit.position.set(0,0,2.35);exit.userData.buildingExit={id:spec.id};
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.06,8,24),gold);ring.rotation.x=Math.PI/2;ring.position.y=.08;exit.add(ring);
    const arrow=new THREE.Mesh(new THREE.ConeGeometry(.18,.3,4),gold);arrow.position.y=1.1;exit.add(arrow);room.add(exit);
    scene.add(room);interiorRooms.push({id:spec.id,title:spec.title,group:room,exit,spawn:{x:spec.x,z:spec.z+1.2}});
  }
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
    const armMat=mat(spec.color);
    const leftArm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.43,4,7),armMat);leftArm.position.set(-.34,.83,0);leftArm.rotation.z=-.12;g.add(leftArm);
    const rightArm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.43,4,7),armMat);rightArm.position.set(.34,.83,0);rightArm.rotation.z=.12;g.add(rightArm);
    const belt=new THREE.Mesh(new THREE.BoxGeometry(.58,.12,.4),gold);belt.position.y=.55;g.add(belt);
    const workApron=new THREE.Mesh(new THREE.BoxGeometry(.48,.48,.045),mat(spec.id==="weapon"?0x5a3829:spec.id==="general"?0x385d48:spec.id==="warehouse"?0x43566a:spec.id==="inn"?0x6d3f43:0x68633a));workApron.position.set(0,.82,.19);g.add(workApron);
    const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:0xf2d17a}));marker.position.y=1.95;g.add(marker);
    const nameCanvas=document.createElement("canvas");nameCanvas.width=256;nameCanvas.height=64;
    const ctx=nameCanvas.getContext("2d");ctx.fillStyle="#f3dfb2";ctx.font="bold 24px sans-serif";ctx.textAlign="center";ctx.fillText(spec.name,128,42);
    const tex=new THREE.CanvasTexture(nameCanvas);tex.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
    label.position.y=2.35;label.scale.set(2.4,.6,1);g.add(label);
    g.userData.animationParts={body,head,marker,leftArm,rightArm};
    root.add(g);npcs.push(g);
  }
  scene.add(root);
  
  // Small civilian population follows short loops along the safe central streets.
  const pedestrians=[];
  const pedestrianRoutes=[
    [{x:-4.2,z:-3.1},{x:-1.2,z:-3.1},{x:2.2,z:-3.1},{x:4.1,z:-.8},{x:2.2,z:2.8},{x:-2.2,z:2.8},{x:-4.2,z:.2}],
    [{x:4.1,z:3.1},{x:1.2,z:3.1},{x:-2.2,z:3.1},{x:-4.1,z:.8},{x:-2.1,z:-2.8},{x:2.1,z:-2.8}],
    [{x:-1.5,z:-5.1},{x:-1.5,z:-1.5},{x:-1.5,z:2.0},{x:1.5,z:5.1},{x:1.5,z:1.5},{x:1.5,z:-2.0}],
    [{x:5.1,z:-1.2},{x:2.0,z:-1.2},{x:-2.0,z:-1.2},{x:-5.1,z:1.2},{x:-2.0,z:1.2},{x:2.0,z:1.2}]
  ];
  const pedestrianColors=[0x788c9b,0x9a765d,0x6e8870,0x927d9b];
  pedestrianRoutes.forEach((route,index)=>{
    const civilian=new THREE.Group();civilian.name="village-pedestrian-"+(index+1);
    const cloth=mat(pedestrianColors[index]),skin=mat(0xd8ad88);
    const torso=new THREE.Mesh(new THREE.CylinderGeometry(.22,.27,.76,8),cloth);torso.position.y=.58;torso.castShadow=true;civilian.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),skin);head.position.y=1.12;head.castShadow=true;civilian.add(head);
    const leftArm=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.32,3,6),cloth);leftArm.position.set(-.27,.62,0);leftArm.rotation.z=-.1;civilian.add(leftArm);
    const rightArm=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.32,3,6),cloth);rightArm.position.set(.27,.62,0);rightArm.rotation.z=.1;civilian.add(rightArm);
    civilian.position.set(route[0].x,0,route[0].z);
    civilian.userData.patrol={route,index:1,speed:.72+index*.06,phase:index*1.7,wait:0,socialTimer:0,socialCooldown:0,socialPartner:null,torso,head,leftArm,rightArm};
    root.add(civilian);pedestrians.push(civilian);
  });
  return {group:root,npcs,colliders,buildingEntrances,buildingDoors,pedestrians,interiorRooms,interiorNpcs,interiorColliders,outdoorLights,windowMaterials};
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

/** Returns true when an indoor candidate overlaps furniture or an NPC. */
export function isInteriorPositionBlocked(x,z,roomId,colliders,radius=.48){
  for(const c of colliders){if(c.room!==roomId)continue;const left=c.x-c.w/2-radius,right=c.x+c.w/2+radius,top=c.z-c.d/2-radius,bottom=c.z+c.d/2+radius;if(x>left&&x<right&&z>top&&z<bottom)return true;}
  return false;
}
