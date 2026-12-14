/** Central Three.js renderer configuration for Eternal Realm. */
export function createGameRenderer(THREE, canvas, options = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: options.antialias ?? true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, options.pixelRatioCap ?? 1.7));
  renderer.setSize(globalThis.innerWidth || 1, globalThis.innerHeight || 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  return renderer;
}

export function resizeGameRenderer(renderer, width, height) {
  renderer.setSize(Math.max(1, width), Math.max(1, height), false);
}
