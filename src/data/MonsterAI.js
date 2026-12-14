export function resolveMonsterIntent({
  distance,
  attackRange,
  aggroRadius,
  wasAggro = false,
  inSafeZone = false,
  leashMargin = 5
}) {
  const safeDistance = Number.isFinite(Number(distance)) ? Math.max(0, Number(distance)) : Infinity;
  const range = Math.max(0, Number(attackRange) || 0);
  const aggro = Math.max(0, Number(aggroRadius) || 0);
  const leash = Math.max(0, Number(leashMargin) || 0);

  if (inSafeZone || safeDistance > aggro + leash) {
    return { aggro: false, state: "patrol" };
  }

  if (wasAggro || safeDistance < aggro) {
    return { aggro: true, state: safeDistance <= range ? "attack" : "chase" };
  }

  return { aggro: false, state: "patrol" };
}


/**
 * Calculate deterministic local separation steering for a moving monster.
 * Neighbours must already be filtered to living, same-instance, non-boss allies.
 */
export function calculateMonsterSeparation(position, neighbours, ownIndex = 0, radius = 1.2, strength = 0.42) {
  const px = Number(position?.x) || 0;
  const pz = Number(position?.z) || 0;
  const safeRadius = Math.max(0.001, Number(radius) || 1.2);
  const safeStrength = Math.max(0, Number(strength) || 0);
  let x = 0;
  let z = 0;

  for (const ally of neighbours || []) {
    const dx = px - (Number(ally?.x) || 0);
    const dz = pz - (Number(ally?.z) || 0);
    const distanceSquared = dx * dx + dz * dz;
    if (distanceSquared > 0 && distanceSquared < safeRadius * safeRadius) {
      const distance = Math.sqrt(distanceSquared);
      const weight = (safeRadius - distance) / safeRadius;
      x += (dx / distance) * weight;
      z += (dz / distance) * weight;
    } else if (distanceSquared === 0) {
      const angle = (ownIndex - (Number(ally?.index) || 0)) * 0.61803398875;
      x += Math.cos(angle);
      z += Math.sin(angle);
    }
  }

  const length = Math.hypot(x, z);
  return length > 0.0001
    ? { x: (x / length) * safeStrength, z: (z / length) * safeStrength }
    : { x: 0, z: 0 };
}
