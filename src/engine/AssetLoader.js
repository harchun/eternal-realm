/** Centralized glTF loading with consistent errors and progress hooks. */
export function createGLTFAssetLoader(GLTFLoader) {
  if (typeof GLTFLoader !== "function") throw new TypeError("GLTFLoader constructor is required");
  return new GLTFLoader();
}

export function loadGLTFAsset(loader, url, options = {}) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      gltf => {
        options.onLoad?.(gltf);
        resolve(gltf);
      },
      event => options.onProgress?.(event),
      error => {
        options.onError?.(error);
        reject(error);
      }
    );
  });
}
