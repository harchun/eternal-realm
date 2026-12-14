/**
 * HD-2D detail pass for the capital city.
 * The underlying layout/collision contract remains in CapitalCity.js.
 * All surface textures are generated deterministically at runtime; modular
 * editable Blockbench sources and matching glTF exports live beside this file.
 */
import { buildCapitalCity as buildCapitalCityBase } from "./CapitalCity.js";
import { createGLTFAssetLoader, loadGLTFAsset } from "../engine/AssetLoader.js";

function makePixelTexture(THREE, kind) {
  const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;
  const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
  const palettes={
    stone:["#817d70","#aaa18d","#5e5a50","#c2b69b"],
    roof:["#914c37","#b96c4e","#65372d","#d28a61"],
    paving:["#b8ad92","#d0c4a6","#887f6d","#e0d5ba"],
    grass:["#365c38","#4f7544","#274b32","#719052"],
    wood:["#5b3d2b","#81583a","#382a22","#a8794d"],
    water:["#1f6672","#328b94","#65b6b1","#164a60"]
  };
  const p=palettes[kind]||palettes.stone;ctx.fillStyle=p[0];ctx.fillRect(0,0,128,128);
  let seed=kind.split("").reduce((n,c)=>n+c.charCodeAt(0),71);
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  if(kind==="stone"||kind==="paving"){
    const step=kind==="stone"?16:20;
    for(let y=0,row=0;y<128;y+=step,row++)for(let x=0;x<128;x+=step){
      const offset=kind==="stone"?(row%2?8:0):Math.floor(rand()*4);
      const xx=(x+offset)%128,yy=y;
      ctx.fillStyle=p[2];ctx.fillRect(xx,yy,step-1,step-1);
      ctx.fillStyle=p[0];ctx.fillRect(xx+1,yy+1,step-3,step-3);
      ctx.fillStyle=p[1];ctx.fillRect(xx+2,yy+2,step*.42,2);
      ctx.fillStyle=p[3];ctx.fillRect(xx+2,yy+step-4,step*.35,1);
    }
  }else if(kind==="roof"){
    for(let y=0;y<128;y+=12)for(let x=0;x<128;x+=16){
      const xx=x+(Math.floor(y/12)%2?8:0);
      ctx.fillStyle=p[2];ctx.fillRect(xx,y,15,11);
      ctx.fillStyle=p[0];ctx.fillRect(xx+1,y+1,13,8);
      ctx.fillStyle=p[1];ctx.fillRect(xx+2,y+2,8,2);
      ctx.fillStyle=p[3];ctx.fillRect(xx+1,y+9,12,1);
    }
  }else if(kind==="grass"){
    for(let i=0;i<850;i++){ctx.fillStyle=p[Math.floor(rand()*4)];ctx.fillRect(Math.floor(rand()*128),Math.floor(rand()*128),1+Math.floor(rand()*3),1+Math.floor(rand()*3))}
  }else if(kind==="wood"){
    for(let y=0;y<128;y+=16){ctx.fillStyle=p[2];ctx.fillRect(0,y,128,2);ctx.fillStyle=p[1];ctx.fillRect(0,y+3,128,1);for(let x=12;x<128;x+=31){ctx.fillStyle=p[2];ctx.fillRect(x,y+4,2,9);}}
  }else if(kind==="water"){
    for(let i=0;i<90;i++){const x=rand()*128,y=rand()*128;ctx.fillStyle=p[Math.floor(rand()*4)];ctx.globalAlpha=.45+rand()*.35;ctx.fillRect(x,y,5+rand()*15,1+rand()*2)}ctx.globalAlpha=1;
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;
  return texture;
}

export function buildCapitalCity(THREE, scene, GLTFLoader=null) {
  const city=buildCapitalCityBase(THREE,scene),root=city.group;
  root.name="capital-city-hd2d";
  root.userData.regionId="capital-city";
  root.userData.safeZone=true;
  root.userData.allowHostileSpawns=false;
  const textures={
    stone:makePixelTexture(THREE,"stone"),roof:makePixelTexture(THREE,"roof"),
    paving:makePixelTexture(THREE,"paving"),grass:makePixelTexture(THREE,"grass"),
    wood:makePixelTexture(THREE,"wood"),water:makePixelTexture(THREE,"water")
  };
  const materialCache=new Map();
  root.traverse(object=>{
    if(!object.isMesh||!object.material)return;
    const name=(object.name||"").toLowerCase();
    if(["palace-main-roof","palace-side-roof","east-guild-hall-roof","east-market-hall-roof","south-inn-roof","west-chapel-roof"].includes(name)){object.visible=false;return;}
    const kind=name.includes("roof")||name.includes("banner")?"roof":
      name.includes("water")||name.includes("moat")?"water":
      name.includes("garden")||name.includes("topiary")?"grass":
      name.includes("wood")||name.includes("stall")||name.includes("bench")?"wood":
      name.includes("plaza")||name.includes("avenue")||name.includes("courtyard")||name.includes("paving")?"paving":
      name.includes("wall")||name.includes("tower")||name.includes("stone")||name.includes("palace")||name.includes("gate")?"stone":"";
    if(!kind)return;
    const original=Array.isArray(object.material)?object.material[0]:object.material;
    const key=kind+":"+original.color?.getHexString?.();
    if(!materialCache.has(key)){
      const next=original.clone();next.map=textures[kind];next.color?.multiplyScalar?.(kind==="water"?1.08:1);
      next.roughness=kind==="water"?.3:kind==="roof"?.86:.92;next.needsUpdate=true;materialCache.set(key,next);
    }
    object.material=materialCache.get(key);
  });

  const mat=(color,roughness=.88,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const stone=mat(0xbab19c),pale=mat(0xe0d4b8),darkStone=mat(0x625e54),roof=mat(0x934b35),roofGold=mat(0xb7774d),
    wood=mat(0x68472f),darkWood=mat(0x38291f),glass=mat(0x547c82,.28,.18),gold=mat(0xd2ae62,.34,.52),
    leaf=mat(0x315b3b),leafLight=mat(0x527d45),flower=mat(0xe6c1c2),blueFlower=mat(0x7e9ed0),
    flame=new THREE.MeshStandardMaterial({color:0xffc56e,emissive:0xff8a32,emissiveIntensity:1.25});
  const addBox=(parent,name,w,h,d,x,y,z,material,block=false)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.name=name;
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    if(block){const bounds=new THREE.Box3().setFromObject(mesh),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());city.blockers.push({x:center.x,z:center.z,w:Math.max(.2,size.x),d:Math.max(.2,size.z)});}return mesh;
  };
  const addSphere=(parent,name,r,x,y,z,material)=>{
    const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),material);mesh.name=name;
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const addRoof=(parent,name,w,d,x,y,z,height=1.8,color=roof)=>{
    const slope=Math.atan2(height,d/2),length=Math.hypot(d/2,height);
    const left=addBox(parent,name+"-left-slope",w,.38,length,x,y+height/2,z-d/4,color);
    left.rotation.x=slope;
    const right=addBox(parent,name+"-right-slope",w,.38,length,x,y+height/2,z+d/4,color);
    right.rotation.x=-slope;
    addBox(parent,name+"-ridge",w+.15,.32,.42,x,y+height,z,roofGold);
    addBox(parent,name+"-front-eave",w+.45,.2,.25,x,y+.08,z+d/2,stone);
    addBox(parent,name+"-rear-eave",w+.45,.2,.25,x,y+.08,z-d/2,stone);
  };
  const addWindow=(parent,x,y,z,scale=1)=>{
    addBox(parent,"window-stone-frame",.92*scale,1.18*scale,.24,x,y,z,pale);
    addBox(parent,"window-dark-recess",.67*scale,.92*scale,.08,x,y,z+.13,wood);
    addBox(parent,"window-glass",.48*scale,.72*scale,.04,x,y,z+.19,glass);
    addBox(parent,"window-mullion-v",.055*scale,.78*scale,.05,x,y,z+.22,darkWood);
    addBox(parent,"window-mullion-h",.52*scale,.055*scale,.05,x,y,z+.22,darkWood);
    addBox(parent,"window-sill",1.05*scale,.13*scale,.36,x,y-.56*scale,z+.12,pale);
  };
  const addTree=(x,z,scale=1,blossom=false)=>{
    const group=new THREE.Group();group.name=blossom?"capital-blossom-tree":"capital-tree";group.position.set(x,0,z);root.add(group);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16*scale,.25*scale,1.55*scale,7),wood);trunk.position.y=.78*scale;trunk.castShadow=true;group.add(trunk);
    for(let i=0;i<4;i++){
      const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((.78-i*.08)*scale,1),blossom?flower:(i%2?leaf:leafLight));
      crown.position.set(Math.sin(i*2.1)*.34*scale,1.75*scale+i*.3*scale,Math.cos(i*1.7)*.28*scale);
      crown.castShadow=true;crown.receiveShadow=true;group.add(crown);
    }
    city.blockers.push({x,z,w:1.15*scale,d:1.15*scale});
    return group;
  };
  const addLamp=(x,z)=>{
    const group=new THREE.Group();group.name="capital-lantern";group.position.set(x,0,z);root.add(group);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.075,.12,3.1,8),darkStone);pole.position.y=1.55;pole.castShadow=true;group.add(pole);
    addBox(group,"lamp-arm",.68,.1,.1,.28,2.9,0,gold);
    addBox(group,"lamp-housing",.55,.48,.55,.48,2.72,0,darkWood);
    const pane=addBox(group,"lamp-glass",.34,.3,.34,.48,2.7,.03,flame);
    const light=new THREE.PointLight(0xffbd70,.28,7,2);light.position.set(.48,2.75,.1);group.add(light);
    city.blockers.push({x,z,w:.55,d:.55});
  };
  const addFlowerBed=(x,z,w=2.8,d=1.4)=>{
    const bed=new THREE.Group();bed.name="capital-flower-bed";bed.position.set(x,0,z);root.add(bed);
    addBox(bed,"flowerbed-soil",w,.18,d,0,.1,0,mat(0x3e5133));
    city.blockers.push({x,z,w:w*.82,d:d*.82});
    for(let i=0;i<15;i++){
      const fx=(((i*7)%13)/6-1)*(w-.3)/2,fz=(((i*11)%13)/6-1)*(d-.3)/2;
      addBox(bed,"flower-stem",.035,.22,.035,fx,.28,fz,leaf);
      addSphere(bed,"flower-head",.13,fx,.42,fz,i%3===0?blueFlower:flower);
    }
  };

  // Raised ceremonial bridge decks tie all four open gates to the outer bank.
  for(const gate of [{x:0,z:-37,axis:"z"},{x:0,z:37,axis:"z"},{x:-37,z:0,axis:"x"},{x:37,z:0,axis:"x"}]){
    const horizontal=gate.axis==="x";
    addBox(root,"capital-bridge-deck",horizontal?13:5,.42,horizontal?5:13,gate.x,.12,gate.z,pale);
    for(const side of [-1,1]){
      const rx=horizontal?gate.x:gate.x+side*3,rz=horizontal?gate.z+side*3:gate.z;
      addBox(root,"capital-bridge-rail",horizontal?13:.3,.72,horizontal?.3:13,rx,.72,rz,stone);
      for(let i=-4;i<=4;i+=2){
        addBox(root,"capital-bridge-post",.38,.9,.38,horizontal?gate.x+i:rx,.88,horizontal?rz:gate.z+i,gold);
      }
    }
  }

  // Carved arches, heraldic shields and portcullis grooves at the four gates.
  for(const gate of [{x:0,z:-33,rot:0},{x:0,z:33,rot:Math.PI},{x:-33,z:0,rot:Math.PI/2},{x:33,z:0,rot:-Math.PI/2}]){
    const frame=new THREE.Group();frame.name="capital-arched-gate-detail";frame.position.set(gate.x,0,gate.z);frame.rotation.y=gate.rot;root.add(frame);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(4.35,.42,10,40,Math.PI),pale);
    arch.position.set(0,3.35,.04);arch.castShadow=true;frame.add(arch);
    for(const x of [-4.35,4.35]){
      addBox(frame,"gate-pillar-capital",.72,.5,2.55,x,5.45,0,gold);
      for(let y=.8;y<4.8;y+=1.05)addBox(frame,"gate-pillar-band",2.52,.12,2.36,x,y,0,pale);
    }
    addBox(frame,"gate-keystone",1.1,.85,.85,0,7.15,0,gold);
    const shield=new THREE.Mesh(new THREE.OctahedronGeometry(.82,0),gold);shield.position.set(0,5.95,.72);frame.add(shield);
    addBox(frame,"gate-portcullis-beam",.12,3.8,.12,0,1.9,.95,darkWood);
  }

  // Detailed gabled roofs, masonry trim, timber framing and shopfronts.
  const buildings=[
    {id:"royal-palace",x:-19,z:-19,w:19,d:13,wallTop:5.8,roofY:6.1,height:2.7},
    {id:"east-guild-hall",x:20,z:-17,w:8,d:10,wallTop:3.8,roofY:4.25,height:1.8},
    {id:"east-market-hall",x:20,z:17,w:9,d:11,wallTop:3.8,roofY:4.25,height:1.9},
    {id:"south-inn",x:0,z:23,w:10,d:7,wallTop:3.8,roofY:4.2,height:1.65},
    {id:"west-chapel",x:-22,z:12,w:8,d:10,wallTop:3.8,roofY:4.2,height:2.3}
  ];
  for(const b of buildings){
    const g=new THREE.Group();g.name=b.id+"-hd2d-details";g.position.set(b.x,0,b.z);root.add(g);
    addRoof(g,b.id+"-roof",b.w+1.5,b.d+1.5,0,b.roofY,0,b.height,b.id==="west-chapel"?0x536b78:roof);
    for(const x of [-b.w*.36,b.w*.36])addWindow(g,x,2.55,b.d/2+.12,.92);
    addBox(g,b.id+"-door-canopy",2.2,.2,1.1,0,2.55,b.d/2+.65,roofGold);
    addBox(g,b.id+"-door",1.45,2.35,.2,0,1.22,b.d/2+.23,darkWood);
    for(const x of [-b.w/2,b.w/2])for(let y=.6;y<b.wallTop;y+=.9)addBox(g,"facade-corner-stone",.32,.3,.34,x,y,b.d/2+.08,pale);
    if(b.id==="royal-palace"){
      for(const x of [-6,0,6])addBox(g,"palace-balustrade-post",.35,1.1,.35,x,5.9,b.d/2+1.1,gold);
      addBox(g,"palace-balustrade-rail",13,.18,.22,0,6.35,b.d/2+1.1,pale);
      for(const x of [-7,7]){
        const spire=new THREE.Mesh(new THREE.ConeGeometry(.72,3.1,8),roofGold);spire.position.set(x,8.6,-3);spire.castShadow=true;g.add(spire);
        addSphere(g,"palace-spire-finial",.18,x,10.25,-3,gold);
      }
    }else{
      // Visible timber framing breaks up broad low-poly facades.
      for(const x of [-b.w*.42,b.w*.42])addBox(g,"shop-timber-post",.18,b.wallTop,.18,x,b.wallTop/2,b.d/2+.2,darkWood);
      addBox(g,"shop-timber-beam",b.w,.2,.18,0,b.wallTop-.22,b.d/2+.2,darkWood);
    }
  }

  // Four occupied residential plots make the capital read as a lived-in town, not an empty plaza.
  const addHouse=(id,x,z,wallColor,roofColor,signColor)=>{
    const g=new THREE.Group();g.name=id;g.position.set(x,0,z);root.add(g);
    const w=5.8,d=6.2;
    addBox(g,id+"-foundation",w+.5,.42,d+.5,0,.21,0,darkStone,true);
    addBox(g,id+"-body",w,3.35,d,0,1.88,0,wallColor,true);
    addRoof(g,id+"-roof",w+1.1,d+1.1,0,3.45,0,1.9,roofColor);
    addBox(g,id+"-doorway",1.2,2.2,.18,0,1.15,d/2+.12,darkWood);
    addBox(g,id+"-door-plaque",.55,.8,.08,0,1.25,d/2+.23,signColor);
    addBox(g,id+"-door-step",1.8,.22,.9,0,.12,d/2+.48,pale);
    for(const wx of [-1.85,1.85]){
      addWindow(g,wx,2.25,d/2+.12,.82);
      addBox(g,id+"-window-shutter-left",.18,.95,.16,wx-.56,2.25,d/2+.25,wood);
      addBox(g,id+"-window-shutter-right",.18,.95,.16,wx+.56,2.25,d/2+.25,wood);
    }
    for(const side of [-1,1]){
      addBox(g,id+"-timber-post",.2,3.15,.2,side*2.72,1.82,d/2+.12,darkWood);
      addBox(g,id+"-eave-bracket",.7,.18,.2,side*2.55,3.28,d/2+.18,roofGold);
    }
    addBox(g,id+"-front-beam",w,.2,.2,0,3.05,d/2+.12,darkWood);
    const chimney=new THREE.Mesh(new THREE.BoxGeometry(.8,1.8,.85),stone);chimney.name=id+"-chimney";chimney.position.set(1.75,4.55,-1.55);chimney.castShadow=true;g.add(chimney);
    addBox(g,id+"-chimney-cap",1,.18,1.05,1.75,5.48,-1.55,pale);
    addBox(g,id+"-sign-arm",.12,.12,.8,1.1,2.45,d/2+.55,gold);
    addBox(g,id+"-hanging-sign",.95,.72,.12,1.1,2.05,d/2+.92,signColor);
    addLamp(x-4.1,z+3.8);
    addFlowerBed(x+4.0,z+3.4,1.7,1.1);
    return g;
  };
  addHouse("northwest-residence",-27,-5,stone,roof,roofGold);
  addHouse("northeast-residence",27,-5,pale,roofGold,roof);
  addHouse("southwest-residence",-27,24,pale,roof,roofGold);
  addHouse("southeast-residence",27,24,stone,roofGold,roof);

  // Paved pedestrian links, curb stones and drainage channels connect every district.
  for(const axis of ["north","south","east","west"]){
    const horizontal=axis==="east"||axis==="west";
    const x=axis==="west"?-25:axis==="east"?25:0;
    const z=axis==="north"?-25:axis==="south"?25:0;
    const length=horizontal?42:42;
    for(const side of [-1,1]){
      const curb=addBox(root,"district-curb",horizontal?length:.22,.16,horizontal?.22:length,x+(horizontal?0:side*4.6),.11,z+(horizontal?side*4.6:0),pale);
      curb.receiveShadow=true;
    }
  }

  // Garden geometry: clipped hedges, patterned flower beds, pergolas and blossom trees.
  for(const [cx,cz] of [[-12,-12],[12,-12],[-12,12],[12,12]]){
    addFlowerBed(cx-2.8,cz,2.2,1.3);addFlowerBed(cx+2.8,cz,2.2,1.3);
    for(const [dx,dz] of [[-3.2,-3.2],[3.2,-3.2],[-3.2,3.2],[3.2,3.2]])addTree(cx+dx,cz+dz,.48,Math.abs(cx+cz)%2===0);
    for(const side of [-1,1]){
      addBox(root,"garden-stone-post",.4,1.1,.4,cx+side*5.15,.55,cz+5.15,pale);
      addSphere(root,"garden-post-finial",.25,cx+side*5.15,1.25,cz+5.15,gold);
    }
  }
  for(const [x,z] of [[-17,-4],[-17,4],[17,-4],[17,4],[-5,-26],[5,-26],[-5,26],[5,26]])addFlowerBed(x,z,2.2,1.15);

  // Market stalls gain striped awnings, hanging lanterns, produce crates and barrels.
  const stallSpots=[[14,8],[22,8],[14,25],[24,25],[-25,4],[-14,25]];
  stallSpots.forEach(([x,z],i)=>{
    const canopy=new THREE.Group();canopy.name="market-awning-detail";canopy.position.set(x,1.68,z);root.add(canopy);
    for(let panel=0;panel<6;panel++){
      const stripe=addBox(canopy,"awning-striped-panel",.54,.16,2.2,-1.35+panel*.54,0,0,panel%2?roofGold:roof);
      stripe.rotation.x=-.12;
    }
    for(const side of [-1,1])addBox(canopy,"awning-valance",.22,.42,.12,side*1.55,-.23,1.02,roof);
    const crate=new THREE.Group();crate.name="market-produce-crate";crate.position.set(x+1.9,0,z+.3);root.add(crate);
    addBox(crate,"produce-crate",.85,.72,.85,0,.36,0,wood);
    for(let k=0;k<4;k++)addSphere(crate,"market-produce",.18,-.25+k*.17,.85,0,k%2?leaf:roofGold);
    addLamp(x-1.9,z+1.4);
  });

  // A more sculpted fountain crown, four small water jets and a surrounding seal.
  const seal=new THREE.Mesh(new THREE.RingGeometry(5.1,5.35,64),gold);seal.rotation.x=-Math.PI/2;seal.position.y=.095;root.add(seal);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2;
    const jet=new THREE.Mesh(new THREE.CylinderGeometry(.035,.09,1.35,8),glass);
    jet.position.set(Math.cos(angle)*2.55,.95,Math.sin(angle)*2.55);jet.rotation.z=Math.cos(angle)*-.25;jet.rotation.x=Math.sin(angle)*.25;root.add(jet);
    addSphere(root,"fountain-water-orb",.2,Math.cos(angle)*2.55,1.72,Math.sin(angle)*2.55,glass);
  }
  for(const [x,z] of [[-7,-24],[7,-24],[-7,24],[7,24],[-24,-7],[24,-7],[-24,7],[24,7],[-9,0],[9,0],[0,-9],[0,9]])addLamp(x,z);

  // Four small guard kiosks and statues make the gate approaches legible.
  for(const [x,z,rot] of [[-27,-27,0],[27,-27,0],[-27,27,0],[27,27,0]]){
    const plinth=addBox(root,"capital-statue-plinth",1.8,.7,1.8,x,.35,z,pale,true);
    const statue=new THREE.Group();statue.name="capital-knight-statue";statue.position.set(x,0,z);root.add(statue);
    addBox(statue,"statue-body",.58,1.45,.42,0,1.35,0,darkStone);
    addSphere(statue,"statue-head",.34,0,2.28,0,gold);
    addBox(statue,"statue-sword",.12,1.5,.12,.55,1.55,0,gold);
    addBox(statue,"statue-crossguard",.72,.12,.12,.55,1.75,0,gold);
  }
  // Additional trees soften the outside banks; the moat itself remains open.
  for(const [x,z,s] of [[-43,-42,.9],[0,-44,1.1],[43,-42,.9],[-44,0,1],[44,0,1],[-43,42,.9],[0,44,1.1],[43,42,.9]])addTree(x,z,s,true);

  // Actual authored SVG building artwork is loaded into the playable scene as transparent facade sprites.
  // The 3D collision/building volumes remain authoritative; these planes provide the hand-painted HD-2D facade pass.
  const facadeArt=[
    {file:"royal-palace.svg",x:-19,y:4.9,z:-12.05,w:17.2,h:9.5},
    {file:"cathedral.svg",x:-22,y:3.7,z:17.35,w:7.8,h:6.1},
    {file:"city-gate.svg",x:0,y:3.65,z:-30.15,w:11.2,h:7.2},
    {file:"market-shop.svg",x:20,y:2.95,z:22.85,w:8.8,h:5.9}
  ];
  const facadeLoader=new THREE.TextureLoader();
  for(const art of facadeArt){
    facadeLoader.load("./assets/maps/capital-city/art/"+art.file,texture=>{
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.magFilter=THREE.NearestFilter;
      const plane=new THREE.Mesh(
        new THREE.PlaneGeometry(art.w,art.h),
        new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.035,side:THREE.DoubleSide,depthWrite:false})
      );
      plane.name="capital-art-"+art.file.replace(".svg","");
      plane.position.set(art.x,art.y,art.z);
      plane.renderOrder=4;
      root.add(plane);
    },undefined,error=>console.warn("Capital facade art fallback:",art.file,error));
  }

  // Imported, editable Blockbench-authored modular GLB assets augment the city.
  const loadedAssets=[];
  if(GLTFLoader){
    const loader=createGLTFAssetLoader(GLTFLoader);
    const placements=[
      {file:"capital-watchtower.gltf",positions:[[-33,-33],[-33,33],[33,-33],[33,33]],scale:1.0},
      {file:"capital-gatehouse.gltf",positions:[[0,-33],[0,33],[-33,0],[33,0]],scale:1.0},
      {file:"capital-palace-ornament.gltf",positions:[[-19,-12.5]],y:5.7,scale:1.0},
      {file:"capital-fountain-ornament.gltf",positions:[[-12,-12],[12,-12],[-12,12],[12,12]],y:.05,scale:.22}
    ];
    for(const item of placements){
      loadGLTFAsset(loader,"./assets/maps/capital-city/models/"+item.file).then(gltf=>{
        for(const [x,z] of item.positions){
          const model=gltf.scene.clone(true);model.name="bbmodel-export-"+item.file;model.position.set(x,item.y??.05,z);model.scale.setScalar(item.scale);
          model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
          if(item.file==="capital-watchtower.gltf")root.traverse(o=>{if(["fortress-tower-base","fortress-tower-upper","fortress-tower-roof","tower-finial","tower-crenel"].includes(o.name))o.visible=false});
          if(item.file==="capital-gatehouse.gltf")root.traverse(o=>{if(["gate-pillar-left","gate-pillar-right","gate-lintel","gate-crown","gate-pillar-cap","gate-banner"].includes(o.name))o.visible=false});
          root.add(model);loadedAssets.push(item.file);
        }
      }).catch(error=>console.warn("Capital model fallback:",item.file,error));
    }
  }
  // The visual dressing also contributes to the walkability collision map.
  root.traverse(object=>{
    if(!object.isMesh)return;
    const name=object.name||"";
    if(!["garden-hedge","market-stall-counter","market-stall-post","capital-bridge-rail","gate-pillar-left","gate-pillar-right"].includes(name))return;
    const bounds=new THREE.Box3().setFromObject(object),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    city.blockers.push({x:center.x,z:center.z,w:Math.max(.2,size.x),d:Math.max(.2,size.z)});
  });
  city.loadedAssets=loadedAssets;
  city.textures=textures;
  return city;
}
