/** Orthographic camera tuned for an HD-2D / 2.5D isometric presentation. */
export function createGameCamera(THREE, options = {}) {
  const aspect = options.aspect ?? (globalThis.innerWidth || 1) / Math.max(1, globalThis.innerHeight || 1);
  const viewHeight = options.viewHeight ?? 14.5;
  const halfHeight = viewHeight / 2;
  const halfWidth = halfHeight * aspect;
  const camera = new THREE.OrthographicCamera(
    -halfWidth, halfWidth, halfHeight, -halfHeight,
    options.near ?? 0.1, options.far ?? 180
  );
  camera.position.set(0, options.height ?? 13, options.depth ?? 15);
  camera.lookAt(0, 0, 0);
  camera.userData.baseViewHeight = viewHeight;
  return camera;
}

export function resizeGameCamera(camera, width, height) {
  const aspect = Math.max(1, width) / Math.max(1, height);
  const halfHeight = (camera.userData.baseViewHeight ?? 14.5) / 2;
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
}
