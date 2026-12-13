const DEFAULT_BOUNDS = Object.freeze({
  minX: -23,
  maxX: 23,
  minZ: -34,
  maxZ: 34
});

export function normalizePlanarInput(x, z, deadzoneSquared = 0.01) {
  const inputX = Number.isFinite(Number(x)) ? Number(x) : 0;
  const inputZ = Number.isFinite(Number(z)) ? Number(z) : 0;
  const lengthSquared = inputX * inputX + inputZ * inputZ;

  if (lengthSquared <= Math.max(0, Number(deadzoneSquared) || 0)) {
    return { x: 0, z: 0, moving: false };
  }

  const length = Math.sqrt(lengthSquared);
  return { x: inputX / length, z: inputZ / length, moving: true };
}

export function clampPlanarPosition(x, z, bounds = DEFAULT_BOUNDS) {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const safeX = Number.isFinite(Number(x)) ? Number(x) : 0;
  const safeZ = Number.isFinite(Number(z)) ? Number(z) : 0;
  return {
    x: clamp(safeX, bounds.minX, bounds.maxX),
    z: clamp(safeZ, bounds.minZ, bounds.maxZ)
  };
}

export function stepPlanarPosition(position, direction, deltaSeconds, speed, bounds = DEFAULT_BOUNDS) {
  const dt = Math.max(0, Number(deltaSeconds) || 0);
  const moveSpeed = Math.max(0, Number(speed) || 0);
  const nextX = Number(position?.x) + (Number(direction?.x) || 0) * dt * moveSpeed;
  const nextZ = Number(position?.z) + (Number(direction?.z) || 0) * dt * moveSpeed;
  return clampPlanarPosition(nextX, nextZ, bounds);
}
