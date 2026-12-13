/**
 * Lightweight local weather simulation: pooled point particles, no textures or external assets.
 */
export function createWeatherSystem(THREE, scene) {
  const puddles = [];
  const puddleSpots = [
    [-1.65,-26], [.95,-20], [-.55,-13], [1.55,-6], [-1.25,2],
    [.35,10], [-1.6,18], [1.15,25], [-.7,32], [1.7,36]
  ];
  for (let i = 0; i < puddleSpots.length; i++) {
    const [x,z] = puddleSpots[i];
    const surface = new THREE.Mesh(
      new THREE.CircleGeometry(1, 20),
      new THREE.MeshStandardMaterial({ color: 0x243d50, roughness: .18, metalness: .42, transparent: true, opacity: 0, depthWrite: false })
    );
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(x, .028, z);
    surface.scale.set(.42 + (i % 3) * .12, .22 + (i % 2) * .08, 1);
    scene.add(surface);
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(.26, .32, 20),
      new THREE.MeshBasicMaterial({ color: 0xb8d8e8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(x, .034, z);
    scene.add(ripple);
    puddles.push({ surface, ripple, phase: i * .73 });
  }
  const count = 420;
  const positions = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - .5) * 24;
    positions[i * 3 + 1] = Math.random() * 15;
    positions[i * 3 + 2] = (Math.random() - .5) * 24;
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xb9d7ef, size: .075, transparent: true, opacity: 0,
    depthWrite: false, sizeAttenuation: true
  });
  const rain = new THREE.Points(geometry, material);
  rain.frustumCulled = false;
  scene.add(rain);
  const state = { type: "clear", intensity: 0, elapsed: 0, duration: 115, lightning: 0, transition: 0 };
  function update(dt, center) {
    state.elapsed += dt;
    if (state.elapsed >= state.duration) {
      state.elapsed = 0;
      state.type = state.type === "clear" ? "rain" : state.type === "rain" ? "storm" : "clear";
      state.duration = state.type === "clear" ? 115 : state.type === "rain" ? 48 : 22;
      state.transition = 3.5;
    }
    if (state.transition > 0) state.transition = Math.max(0, state.transition - dt);
    const target = state.type === "clear" ? 0 : state.type === "rain" ? .62 : .92;
    state.intensity += (target - state.intensity) * Math.min(1, dt * .45);
    material.opacity = state.intensity * .72;
    rain.visible = state.intensity > .015;
    for (const puddle of puddles) {
      puddle.surface.material.opacity = state.intensity * .38;
      puddle.surface.visible = state.intensity > .015;
      puddle.phase += dt * (1.3 + state.intensity);
      puddle.ripple.scale.setScalar(.72 + (Math.sin(puddle.phase) + 1) * .24);
      puddle.ripple.material.opacity = state.intensity * .22 * (.35 + .65 * (Math.sin(puddle.phase) + 1) * .5);
      puddle.ripple.visible = state.intensity > .08;
    }
    rain.position.set(center.x, 0, center.z);
    const attr = geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      positions[k] += dt * (state.type === "storm" ? 2.4 : 1.1);
      positions[k + 1] -= dt * (state.type === "storm" ? 18 : 13) * state.intensity;
      positions[k + 2] += dt * .8;
      if (positions[k + 1] < .15 || Math.abs(positions[k]) > 13 || Math.abs(positions[k + 2]) > 13) {
        positions[k] = (Math.random() - .5) * 24;
        positions[k + 1] = 9 + Math.random() * 7;
        positions[k + 2] = (Math.random() - .5) * 24;
      }
    }
    attr.needsUpdate = true;
    state.lightning = 0;
    if (state.type === "storm" && Math.random() < dt * .055) state.lightning = .8 + Math.random() * .8;
    return state;
  }
  function dispose() { scene.remove(rain); geometry.dispose(); material.dispose(); for (const puddle of puddles) { scene.remove(puddle.surface, puddle.ripple); puddle.surface.geometry.dispose(); puddle.surface.material.dispose(); puddle.ripple.geometry.dispose(); puddle.ripple.material.dispose(); } }
  return { state, update, dispose };
}
