export const MAX_ENHANCEMENT_LEVEL = 5;

export function normalizeEnhancements(value = {}, equipment = {}) {
  const normalized = {};
  for (const slot of ["weapon", "armor", "accessory"]) {
    const itemId = equipment?.[slot];
    if (!itemId) continue;
    // Migrate legacy slot-based saves to item-based enhancement levels.
    const savedLevel = value?.[itemId] ?? value?.[slot] ?? 0;
    const level = Math.floor(Number(savedLevel) || 0);
    normalized[itemId] = Math.max(0, Math.min(MAX_ENHANCEMENT_LEVEL, level));
  }
  // Preserve enhancement levels for known item IDs that are not currently equipped.
  for (const [itemId, savedLevel] of Object.entries(value || {})) {
    if (["weapon", "armor", "accessory"].includes(itemId)) continue;
    const level = Math.floor(Number(savedLevel) || 0);
    if (level > 0) normalized[itemId] = Math.max(0, Math.min(MAX_ENHANCEMENT_LEVEL, level));
  }
  return normalized;
}

export function getEnhancementCost(currentLevel) {
  const level = Math.max(0, Math.floor(Number(currentLevel) || 0));
  if (level >= MAX_ENHANCEMENT_LEVEL) return null;
  return 100 * (level + 1) * (level + 1);
}

export function calculateEnhancedStats(item, enhancementLevel = 0) {
  if (!item || typeof item !== "object") {
    return { attack: 0, defense: 0, hp: 0 };
  }
  const level = Math.max(0, Math.min(MAX_ENHANCEMENT_LEVEL, Math.floor(Number(enhancementLevel) || 0)));
  return {
    attack: Math.max(0, Number(item.attack) || 0) + level * 2,
    defense: Math.max(0, Number(item.defense) || 0) + level,
    hp: Math.max(0, Number(item.hp) || 0) + level * 5
  };
}

export function attemptEnhancement({ gold, currentLevel, roll = 0.9 }) {
  const cost = getEnhancementCost(currentLevel);
  const balance = Math.max(0, Math.floor(Number(gold) || 0));
  if (cost === null) return { success: false, reason: "max_level", gold: balance, level: currentLevel };
  if (balance < cost) return { success: false, reason: "insufficient_gold", gold: balance, level: currentLevel, cost };
  const success = Number(roll) < 0.85;
  return {
    success,
    reason: success ? "success" : "failed",
    gold: balance - cost,
    level: success ? Math.max(0, Math.floor(Number(currentLevel) || 0)) + 1 : Math.max(0, Math.floor(Number(currentLevel) || 0)),
    cost
  };
}
