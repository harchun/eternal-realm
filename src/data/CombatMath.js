function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function calculateAttackPower(jobStats, level, equipmentAttack = 0) {
  if (!jobStats || typeof jobStats !== "object") {
    throw new TypeError("jobStats must be a job definition object");
  }
  const safeLevel = Math.max(1, Math.floor(finiteNumber(level, 1)));
  return Math.max(0,
    finiteNumber(jobStats.damage) +
    (safeLevel - 1) * finiteNumber(jobStats.damageGrowth) +
    finiteNumber(equipmentAttack)
  );
}

export function calculateBasicAttackDamage(jobStats, level, equipmentAttack = 0, buffActive = false) {
  const power = calculateAttackPower(jobStats, level, equipmentAttack);
  return power + (buffActive ? Math.ceil(power * 0.35) : 0);
}

export function calculateArcherArrowDamage(jobStats, level, equipmentAttack = 0) {
  return Math.max(8, Math.round(calculateAttackPower(jobStats, level, equipmentAttack) * 0.58));
}

export function calculateMageSkillDamage(jobStats, level, equipmentAttack = 0) {
  return Math.round(calculateAttackPower(jobStats, level, equipmentAttack) * 1.55);
}

export function canTargetMonster(type, questComplete) {
  return type !== "boss" || Boolean(questComplete);
}
