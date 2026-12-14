/**
 * Resolve planar movement against blockers one axis at a time.
 * Keeping the X then Z checks separate preserves wall sliding.
 */
export function resolveAxisSeparatedMovement(position, desired, isBlocked = () => false) {
  const startX = Number.isFinite(Number(position?.x)) ? Number(position.x) : 0;
  const startZ = Number.isFinite(Number(position?.z)) ? Number(position.z) : 0;
  const targetX = Number.isFinite(Number(desired?.x)) ? Number(desired.x) : startX;
  const targetZ = Number.isFinite(Number(desired?.z)) ? Number(desired.z) : startZ;
  let x = startX;
  let z = startZ;

  if (!isBlocked(targetX, z)) x = targetX;
  if (!isBlocked(x, targetZ)) z = targetZ;

  return { x, z, movedX: x - startX, movedZ: z - startZ };
}
