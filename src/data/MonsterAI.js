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
