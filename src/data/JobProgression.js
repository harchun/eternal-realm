export function deriveJobProgression(jobStats, level, gear = {}) {
  if (!jobStats || typeof jobStats !== "object") {
    throw new TypeError("jobStats must be a job definition object");
  }
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  const bonus = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;

  return {
    level: safeLevel,
    maxHp: Math.max(1, bonus(jobStats.hp) + (safeLevel - 1) * bonus(jobStats.hpGrowth) + bonus(gear.hp)),
    maxMp: Math.max(0, bonus(jobStats.mp) + (safeLevel - 1) * bonus(jobStats.mpGrowth) + bonus(gear.mp)),
    attack: Math.max(0, bonus(jobStats.damage) + (safeLevel - 1) * bonus(jobStats.damageGrowth) + bonus(gear.attack)),
    defense: Math.max(0, bonus(gear.defense))
  };
}

export function applyExperience(level, experience, gainedExperience) {
  let nextLevel = Math.max(1, Math.floor(Number(level) || 1));
  let nextExperience = Math.max(0, Number(experience) || 0);
  const gained = Math.max(0, Number(gainedExperience) || 0);
  nextExperience += gained;

  let levelsGained = 0;
  while (nextExperience >= nextLevel * 100) {
    nextExperience -= nextLevel * 100;
    nextLevel += 1;
    levelsGained += 1;
  }

  return { level: nextLevel, experience: nextExperience, levelsGained };
}
