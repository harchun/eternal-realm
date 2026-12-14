/** Shared daylight rig; weather and day/night systems may animate these lights. */
export function createWorldLighting(THREE, scene, options = {}) {
  const hemisphere = new THREE.HemisphereLight(0xe9f3ff, 0x4c5d40, options.hemisphereIntensity ?? 1.65);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffe5bd, options.sunIntensity ?? 2.0);
  sun.position.set(-9, 17, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(options.shadowMapSize ?? 1536, options.shadowMapSize ?? 1536);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -42;
  sun.shadow.camera.right = 42;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -42;
  sun.shadow.bias = -0.00018;
  scene.add(sun);
  const moonFill = new THREE.DirectionalLight(0x7188c4, 0);
  moonFill.position.set(8, 10, -8);
  scene.add(moonFill);
  return { hemisphere, sun, moonFill };
}
