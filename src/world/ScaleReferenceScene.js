/**
 * Scale reference props for the first village blockout.
 * World convention: 1 Three.js world unit = 1 metre.
 * Character height target: approximately 1.8 m.
 */
export function buildScaleReferenceScene(THREE, scene) {
  const material = (color, roughness = 0.88) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const stone = material(0x777363);
  const plaster = material(0xc4b58f);
  const timber = material(0x59402b);
  const roof = material(0x493d35);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x8eb5b5, roughness: 0.3, metalness: 0.12
  });

  const village = new THREE.Group();
  village.name = 'scale-reference-village';

  // A compact 6 m × 5 m cottage. Wall height 3 m; roof peak 4.55 m.
  const house = new THREE.Group();
  house.name = 'scale-reference-house';
  house.position.set(-8.2, 0, 0);

  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(6.35, 0.22, 5.35), stone
  );
  foundation.position.y = 0.11;
  foundation.receiveShadow = true;
  house.add(foundation);

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(6, 3, 5), plaster
  );
  walls.position.y = 1.72;
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  // Front doorway and timber frame.
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.15, 0.12), timber
  );
  door.position.set(0, 1.19, 2.56);
  door.castShadow = true;
  house.add(door);
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.18, 0.22), timber
  );
  lintel.position.set(0, 2.34, 2.58);
  house.add(lintel);

  // Front windows, positioned at a believable human height.
  for (const x of [-1.85, 1.85]) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.95, 0.16), timber
    );
    frame.position.set(x, 1.85, 2.56);
    house.add(frame);
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.72, 0.08), glass
    );
    pane.position.set(x, 1.85, 2.65);
    house.add(pane);
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.82, 0.08), timber
    );
    cross.position.set(x, 1.85, 2.71);
    house.add(cross);
  }

  // Two sloped roof planes; their ridge reaches approximately 4.55 m.
  for (const side of [-1, 1]) {
    const roofPanel = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.24, 5.55), roof
    );
    roofPanel.position.set(side * 1.34, 3.78, 0);
    roofPanel.rotation.z = side * -0.48;
    roofPanel.castShadow = true;
    house.add(roofPanel);
  }
  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 5.7, 8), timber
  );
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, 4.57, 0);
  house.add(ridge);

  // Small stone doorstep, 0.9 m wide.
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.16, 0.62), stone
  );
  step.position.set(0, 0.08, 2.9);
  house.add(step);
  village.add(house);

  // A measured 2 m post with half-metre ticks for visual calibration.
  const ruler = new THREE.Group();
  ruler.name = 'two-metre-scale-post';
  ruler.position.set(4.9, 0, 2.2);
  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2, 0.12), timber
  );
  post.position.y = 1;
  post.castShadow = true;
  ruler.add(post);

  for (let i = 0; i <= 4; i++) {
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 2 === 0 ? 0.48 : 0.3, 0.035, 0.16),
      material(0xe7d39e)
    );
    tick.position.set(0.2, i * 0.5, 0);
    ruler.add(tick);
  }

  const baseMark = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.025, 0.12),
    material(0xe7d39e)
  );
  baseMark.position.set(0.7, 0.025, 0);
  ruler.add(baseMark);
  village.add(ruler);

  // One deliberately placed reference tree, about 3.8 m tall.
  const tree = new THREE.Group();
  tree.name = 'scale-reference-tree';
  tree.position.set(5.9, 0, -3.1);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 1.55, 8),
    timber
  );
  trunk.position.y = 0.775;
  trunk.castShadow = true;
  tree.add(trunk);

  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(1.12 - i * 0.16, 1.55, 8),
      material(i === 0 ? 0x244a32 : 0x315b3a)
    );
    crown.position.y = 1.65 + i * 0.58;
    crown.castShadow = true;
    tree.add(crown);
  }
  village.add(tree);

  // A short paved apron visually anchors the house without blocking the road.
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.7),
    material(0x82785f)
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(-8.2, 0.025, 3.35);
  apron.receiveShadow = true;
  village.add(apron);

  scene.add(village);
  return village;
}
