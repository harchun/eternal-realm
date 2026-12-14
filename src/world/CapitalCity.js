/**
 * Main capital city blockout inspired by the supplied isometric reference.
 * Scale: 1 world unit = 1 metre. The city is a permanent monster-free safe zone.
 */
export function buildCapitalCity(THREE, scene) {
  const root = new THREE.Group(); root.name = "capital-city";
  const blockers = [];
  const mat = (color, roughness=.88, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
  const stone=mat(0x9b927f), lightStone=mat(0xc8bda5), wallStone=mat(0x887e6c),
    darkStone=mat(0x5f5c53), roof=mat(0x9a5137), roofLight=mat(0xb66b4c),
    grass=mat(0x496b3b), hedge=mat(0x244c2d), path=mat(0xc8b995),
    water=new THREE.MeshStandardMaterial({color:0x347f91,roughness:.22,metalness:.18}),
    gold=mat(0xd8b76e,.32,.58), wood=mat(0x65442d);
  const box=(parent,name,w,h,d,x,y,z,material,block=false)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    if(block && !/(foundation|roof|stairs|banner|awning|column)/i.test(name)){
      // Only solid walk-level building bodies block movement. Decorative roofs,
      // foundations and stairs must not create oversized invisible walls.
      const bounds=new THREE.Box3().setFromObject(mesh);
      const center=bounds.getCenter(new THREE.Vector3());
      const size=bounds.getSize(new THREE.Vector3());
      blockers.push({name,x:center.x,z:center.z,w:Math.max(.2,size.x-.65),d:Math.max(.2,size.z-.65)});
    }
    return mesh;
  };
  const cylinder=(parent,name,r1,r2,h,x,y,z,material,segments=12)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);
    mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const plane=(name,w,d,x,z,material,y=.035)=>{
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);
    mesh.name=name;mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.receiveShadow=true;root.add(mesh);return mesh;
  };
  // A square island and shallow moat frame the complete fortified city.
  plane("capital-island",72,72,0,0,grass,.018);
  plane("north-moat",90,5,0,-38.5,water,.025);
  plane("south-moat",90,5,0,38.5,water,.025);
  plane("west-moat",5,72,-38.5,0,water,.025);
  plane("east-moat",5,72,38.5,0,water,.025);
  // Stone quay edges around the moat.
  for(let i=-4;i<=4;i++){
    for(const z of [-41.2,41.2])box(root,"moat-quay",8,.38,.55,i*9,.18,z,lightStone);
    for(const x of [-41.2,41.2])box(root,"moat-quay",.55,.38,8,x,.18,i*9,lightStone);
  }
  // Main perimeter wall: four open gates, crenellations and corner towers.
  const wallH=3.25, wallT=1.35, half=33;
  // West/east walls have wide central gate openings.
  for(const z of [-22,22]){
    box(root,"west-wall",wallT,wallH,22,-half,wallH/2,z,wallStone,true);
    box(root,"east-wall",wallT,wallH,22,half,wallH/2,z,wallStone,true);
  }
  // North and south walls are split around broad ceremonial gates.
  for(const x of [-22,22]){
    box(root,"north-wall",22,wallH,wallT,x,wallH/2,-half,wallStone,true);
    box(root,"south-wall",22,wallH,wallT,x,wallH/2,half,wallStone,true);
  }
  const towers=[[-33,-33],[-33,33],[33,-33],[33,33]];
  for(const [x,z] of towers){
    cylinder(root,"fortress-tower-base",2.55,2.9,4.4,x,2.2,z,stone,12);
    cylinder(root,"fortress-tower-upper",2.15,2.55,1.15,x,4.95,z,lightStone,12);
    const cap=cylinder(root,"fortress-tower-roof",.15,2.35,2.5,x,6.75,z,roof,12);
    cap.position.y=6.75;
    cylinder(root,"tower-finial",.12,.18,.9,x,8.35,z,gold,8);
    for(let a=0;a<8;a++){
      const angle=a*Math.PI/4;
      box(root,"tower-crenel",.55,.65,.55,x+Math.cos(angle)*2.25,5.65,z+Math.sin(angle)*2.25,lightStone);
    }
  }
  // Battlements and evenly spaced merlons.
  for(const side of [-1,1]){
    for(let p=-25;p<=25;p+=3.2){
      for(const [x,z] of [[p,side*33],[side*33,p]]){
        box(root,"wall-merlon",.9,.65,.9,x,3.45,z,lightStone);
      }
    }
  }
  // Four monumental gatehouses and raised arch lintels.
  const gates=[
    {x:0,z:-33,rot:0,label:"north"},
    {x:0,z:33,rot:0,label:"south"},
    {x:-33,z:0,rot:Math.PI/2,label:"west"},
    {x:33,z:0,rot:Math.PI/2,label:"east"}
  ];
  for(const gate of gates){
    const g=new THREE.Group();g.name=gate.label+"-capital-gate";g.position.set(gate.x,0,gate.z);g.rotation.y=gate.rot;root.add(g);
    box(g,"gate-pillar-left",2.4,5.2,2.2,-4.4,2.6,0,stone,true);
    box(g,"gate-pillar-right",2.4,5.2,2.2,4.4,2.6,0,stone,true);
    box(g,"gate-lintel",7.2,1.05,2.5,0,5.0,0,lightStone);
    box(g,"gate-crown",3.2,.8,2.8,0,5.85,0,roofLight);
    for(const x of [-4.4,4.4]){
      cylinder(g,"gate-pillar-cap",1.35,1.55,.55,x,5.55,0,gold,10);
      box(g,"gate-banner",.1,2.4,.08,x,3.4,1.2,roof);
    }
  }
  // Paved radial avenues and a central ceremonial plaza.
  plane("central-courtyard",27,27,0,0,path,.055);
  plane("north-avenue",8,29,0,-18,path,.06);
  plane("south-avenue",8,29,0,18,path,.06);
  plane("west-avenue",29,8,-18,0,path,.06);
  plane("east-avenue",29,8,18,0,path,.06);
  for(let i=-3;i<=3;i++){
    box(root,"plaza-paving-joint",.055,.018,25,i*3.6,.075,0,darkStone);
    box(root,"plaza-paving-joint",25,.018,.055,0,.075,i*3.6,darkStone);
  }
  // Symmetrical formal gardens with clipped hedges and stone paths.
  const gardenCenters=[[-12,-12],[12,-12],[-12,12],[12,12]];
  for(const [cx,cz] of gardenCenters){
    plane("formal-garden",10.5,10.5,cx,cz,grass,.085);
    for(const s of [-1,1]){
      box(root,"garden-hedge",.55,.72,10.5,cx+s*5,.44,cz,hedge);
      box(root,"garden-hedge",10.5,.72,.55,cx,.44,cz+s*5,hedge);
    }
    for(const [dx,dz] of [[-2.4,-2.4],[2.4,-2.4],[-2.4,2.4],[2.4,2.4]]){
      cylinder(root,"garden-topiary-pot",.65,.82,.35,cx+dx,.25,cz+dz,stone,8);
      const crown=new THREE.Mesh(new THREE.SphereGeometry(.62,8,7),hedge);
      crown.position.set(cx+dx,.95,cz+dz);crown.castShadow=true;root.add(crown);
    }
    const basin=cylinder(root,"garden-fountain-basin",1.65,1.85,.42,cx,.24,cz,lightStone,12);
    cylinder(root,"garden-fountain-water",1.32,1.32,.08,cx,.48,cz,water,16);
    cylinder(root,"garden-fountain-pedestal",.32,.48,1.2,cx,.9,cz,gold,10);
    const finial=new THREE.Mesh(new THREE.OctahedronGeometry(.48),gold);finial.position.set(cx,1.65,cz);root.add(finial);
  }
  // Palace on the north-west quarter: broad stairs, stone wings and terracotta roofs.
  const palace=new THREE.Group();palace.name="royal-palace";palace.position.set(-19,0,-19);root.add(palace);
  box(palace,"palace-foundation",19,.65,13,0,.32,0,darkStone,true);
  box(palace,"palace-main-hall",14,5.2,9,0,3.25,0,lightStone,true);
  box(palace,"palace-front-facade",15,.65,.55,0,5.9,4.5,stone);
  for(const x of [-5.8,-2.9,0,2.9,5.8]){
    cylinder(palace,"palace-column",.36,.44,4.8,x,2.95,4.45,lightStone,10);
  }
  const mainRoof=box(palace,"palace-main-roof",16,1.1,11,0,6.25,0,roof);
  mainRoof.rotation.z=.02;
  for(const x of [-7.1,7.1]){
    box(palace,"palace-side-wing",4.3,4.2,9,x,2.7,0,stone,true);
    box(palace,"palace-side-roof",5,1,10,x,5.15,0,roofLight);
    for(const z of [-2.8,2.8])box(palace,"palace-wing-window",.18,1.2,1.25,x+(x<0?-2.17:2.17),2.7,z,wood);
  }
  box(palace,"palace-grand-stairs",7,.38,4,0,.2,7.4,lightStone);
  for(let i=0;i<5;i++)box(palace,"palace-stair-step",7,.18,.62,0,.1+i*.18,5.8+i*.62,stone);
  // Palace garden terrace, banners and lamps.
  for(const x of [-8,8]){
    const pole=cylinder(palace,"palace-banner-pole",.07,.09,5,x,3.4,5.2,gold,8);
    const banner=box(palace,"palace-banner",.08,1.55,.85,x,4.65,5.2,roof);
  }
  // Civic hall and market buildings occupy the eastern and southern blocks.
  const civic=(name,x,z,w,d,wallColor,roofColor)=>{
    const g=new THREE.Group();g.name=name;g.position.set(x,0,z);root.add(g);
    box(g,name+"-foundation",w+.7,.45,d+.7,0,.22,0,darkStone,true);
    box(g,name+"-body",w,3.5,d,0,2.0,0,wallColor,true);
    box(g,name+"-roof",w+1.2,.9,d+1.2,0,4.15,0,roofColor);
    for(const xx of [-w*.3,0,w*.3])box(g,name+"-door",.95,2,.15,xx,1.25,d/2+.08,wood);
    return g;
  };
  civic("east-guild-hall",20,-17,8,10,lightStone,roof);
  civic("east-market-hall",20,17,9,11,stone,roofLight);
  civic("south-inn",0,23,10,7,lightStone,roof);
  civic("west-chapel",-22,12,8,10,lightStone,roof);
  // Market stalls and crates.
  for(const [x,z] of [[14,8],[22,8],[14,25],[24,25],[-25,4],[-14,25]]){
    box(root,"market-stall-counter",2.8,1.05,1.5,x,.55,z,wood);
    const awning=box(root,"market-stall-awning",3.2,.18,2,x,1.55,z,roofLight);awning.rotation.z=-.08;
    for(const dx of [-1.3,1.3])box(root,"market-stall-post",.13,1.5,.13,x+dx,.75,z,wood);
  }
  // Monumental fountain at the centre of the square.
  cylinder(root,"grand-fountain-basin",4.25,4.65,.6,0,.32,0,lightStone,20);
  cylinder(root,"grand-fountain-water",3.78,3.78,.12,0,.68,0,water,24);
  cylinder(root,"grand-fountain-pedestal",.72,1.1,2.1,0,1.65,0,gold,12);
  blockers.push({x:0,z:0,w:9.5,d:9.5});
  cylinder(root,"grand-fountain-upper-bowl",1.35,.55,.38,0,2.75,0,lightStone,16);
  const fountainTip=new THREE.Mesh(new THREE.OctahedronGeometry(.72),gold);fountainTip.position.set(0,3.35,0);root.add(fountainTip);
  // Street lamps, benches, flower beds and flags.
  for(const [x,z] of [[-7,-24],[7,-24],[-7,24],[7,24],[-24,-7],[24,-7],[-24,7],[24,7],[-9,0],[9,0],[0,-9],[0,9]]){
    cylinder(root,"street-lamp-post",.08,.12,3.3,x,1.65,z,darkStone,8);
    cylinder(root,"street-lamp-globe",.35,.35,.48,x,3.35,z,gold,10);
  }
  for(const [x,z] of [[-7,0],[7,0],[0,-7],[0,7]]){
    box(root,"plaza-bench",2.4,.28,.65,x,.55,z,wood);
    for(const dx of [-.8,.8])box(root,"plaza-bench-leg",.16,.55,.16,x+dx,.27,z,darkStone);
  }
  // Pedestrian paving from the four gates to the central square.
  for(const [x,z] of [[0,-29],[0,29],[-29,0],[29,0]]){
    cylinder(root,"gate-waypoint",.55,.7,.12,x,.1,z,gold,12);
  }
  scene.add(root);
  return {group:root,blockers,gates,bounds:{minX:-34,maxX:34,minZ:-34,maxZ:34}};
}
