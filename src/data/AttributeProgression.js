const ATTRIBUTE_KEYS = ["strength", "vitality", "intelligence", "agility"];

export function normalizeAttributes(value = {}) {
  return Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [
    key,
    Math.max(0, Math.floor(Number(value?.[key]) || 0))
  ]));
}

export function availableAttributePoints(level, attributes = {}) {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  const normalized = normalizeAttributes(attributes);
  const spent = ATTRIBUTE_KEYS.reduce((sum, key) => sum + normalized[key], 0);
  return Math.max(0, safeLevel - 1 - spent);
}

export function allocateAttributePoint(level, attributes = {}, key) {
  if (!ATTRIBUTE_KEYS.includes(key)) {
    return { attributes: normalizeAttributes(attributes), points: availableAttributePoints(level, attributes), allocated: false };
  }
  const normalized = normalizeAttributes(attributes);
  const points = availableAttributePoints(level, normalized);
  if (points <= 0) return { attributes: normalized, points, allocated: false };
  normalized[key] += 1;
  return { attributes: normalized, points: points - 1, allocated: true };
}

export function deriveAttributeBonuses(attributes = {}) {
  const a = normalizeAttributes(attributes);
  return {
    hp: a.vitality * 12,
    mp: a.intelligence * 10,
    attack: a.strength * 2,
    defense: a.vitality,
    speed: a.agility * 0.08
  };
}
