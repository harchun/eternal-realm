export const BOSS_PHASES = Object.freeze({
  guardian: Object.freeze({
    id: "guardian",
    title: "守望者",
    threshold: 0.70,
    damage: 15,
    speed: 1.25,
    attackInterval: 1.65,
    windup: 0.72,
    projectileColor: 0x78b7e8
  }),
  awakened: Object.freeze({
    id: "awakened",
    title: "甦醒",
    threshold: 0.35,
    damage: 20,
    speed: 1.55,
    attackInterval: 1.3,
    windup: 0.6,
    projectileColor: 0xb38af0
  }),
  enraged: Object.freeze({
    id: "enraged",
    title: "狂怒",
    threshold: 0,
    damage: 28,
    speed: 1.9,
    attackInterval: 0.95,
    windup: 0.48,
    projectileColor: 0xf06b54
  })
});

export function resolveBossPhase(hp, maxHp) {
  const health = Number(hp);
  const maximum = Number(maxHp);
  if (!Number.isFinite(health) || !Number.isFinite(maximum) || maximum <= 0 || health <= 0) return "enraged";
  const ratio = Math.max(0, Math.min(1, health / maximum));
  if (ratio <= BOSS_PHASES.enraged.threshold + 0.35) return "enraged";
  if (ratio <= BOSS_PHASES.awakened.threshold + 0.35) return "awakened";
  return "guardian";
}

export function getBossPhaseStats(phase) {
  return BOSS_PHASES[phase] || BOSS_PHASES.guardian;
}
