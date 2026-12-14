export const WAREHOUSE_MAX_SLOTS = 60;
export const MAX_CURRENCY = 999999999;

function safeInt(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : fallback;
}

function validItem(definitions, id) {
  return Boolean(definitions && Object.prototype.hasOwnProperty.call(definitions, id));
}

export function normalizeWarehouse(value, definitions, maxSlots = WAREHOUSE_MAX_SLOTS, maxStack = 99) {
  if (!Array.isArray(value)) return [];
  const slots = Math.max(1, safeInt(maxSlots, WAREHOUSE_MAX_SLOTS)), stackLimit = Math.max(1, safeInt(maxStack, 99)), result = [];
  for (const entry of value) {
    const id = typeof entry === "string" ? entry : entry?.id, quantity = safeInt(typeof entry === "string" ? 1 : entry?.quantity);
    if (!validItem(definitions, id) || quantity < 1) continue;
    if (definitions[id]?.slot) {
      result.push({ id, quantity: 1, instanceId: typeof entry?.instanceId === "string" && entry.instanceId ? entry.instanceId : "warehouse-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), quality: ["common", "uncommon", "rare", "epic", "legendary"].includes(entry?.quality) ? entry.quality : "common" });
      for (let i = 1; i < quantity && result.length < slots; i++) result.push({ id, quantity: 1, instanceId: "warehouse-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), quality: "common" });
    } else {
      let remaining = quantity;
      for (const stack of result) { if (stack.id !== id || definitions[stack.id]?.slot || stack.quantity >= stackLimit) continue; const moved = Math.min(stackLimit - stack.quantity, remaining); stack.quantity += moved; remaining -= moved; if (!remaining) break; }
      while (remaining > 0 && result.length < slots) { const moved = Math.min(stackLimit, remaining); result.push({ id, quantity: moved }); remaining -= moved; }
    }
    if (result.length >= slots) break;
  }
  return result;
}
export function transferItem(source, destination, index, quantity, definitions, options = {}) {
  const maxSlots = Math.max(1, safeInt(options.maxSlots, WAREHOUSE_MAX_SLOTS)), maxStack = Math.max(1, safeInt(options.maxStack, 99));
  const from = Array.isArray(source) ? source.map((item) => ({ ...item, quantity: safeInt(item.quantity) })) : [];
  const to = normalizeWarehouse(destination, definitions, maxSlots, maxStack), numericIndex = Number(index), at = Number.isFinite(numericIndex) ? Math.floor(numericIndex) : -1;
  const amount = Math.max(1, safeInt(quantity, 1)), stack = from[at];
  if (!stack || !validItem(definitions, stack.id) || stack.quantity < amount) return { ok: false, reason: "invalid_source", source: from, destination: to };
  if (definitions[stack.id]?.slot) {
    if (amount !== 1) return { ok: false, reason: "invalid_quantity", source: from, destination: to };
    if (to.length >= maxSlots) return { ok: false, reason: "warehouse_full", source: from, destination: to };
    to.push({ ...stack, quantity: 1 });
  } else {
    let remaining = amount;
    for (const target of to) { if (target.id !== stack.id || definitions[target.id]?.slot || target.quantity >= maxStack) continue; const moved = Math.min(maxStack - target.quantity, remaining); target.quantity += moved; remaining -= moved; if (!remaining) break; }
    while (remaining > 0 && to.length < maxSlots) { const moved = Math.min(maxStack, remaining); to.push({ id: stack.id, quantity: moved }); remaining -= moved; }
    if (remaining > 0) return { ok: false, reason: "warehouse_full", source: from, destination: to };
  }
  from[at].quantity -= amount; if (!from[at].quantity) from.splice(at, 1);
  return { ok: true, reason: "transferred", source: from, destination: to, itemId: stack.id, quantity: amount };
}

export function depositCurrency(wallet, vault, amount) {
  const balance = Math.min(MAX_CURRENCY, safeInt(wallet));
  const stored = Math.min(MAX_CURRENCY, safeInt(vault));
  const requested = Math.max(1, safeInt(amount, 1));
  const moved = Math.min(requested, balance, MAX_CURRENCY - stored);
  if (!moved) return { ok: false, reason: balance ? "vault_full" : "insufficient_funds", wallet: balance, vault: stored, amount: 0 };
  return { ok: true, reason: "deposited", wallet: balance - moved, vault: stored + moved, amount: moved };
}

export function withdrawCurrency(wallet, vault, amount) {
  const balance = Math.min(MAX_CURRENCY, safeInt(wallet));
  const stored = Math.min(MAX_CURRENCY, safeInt(vault));
  const requested = Math.max(1, safeInt(amount, 1));
  const moved = Math.min(requested, stored, MAX_CURRENCY - balance);
  if (!moved) return { ok: false, reason: stored ? "wallet_full" : "insufficient_vault", wallet: balance, vault: stored, amount: 0 };
  return { ok: true, reason: "withdrawn", wallet: balance + moved, vault: stored - moved, amount: moved };
}

export const MONSTER_DROP_TABLES = Object.freeze({
  slime: Object.freeze([{ id: "slimeCore", chance: 0.32, min: 1, max: 2, rarity: "common" }, { id: "rustySword", chance: 0.12, min: 1, max: 1, rarity: "uncommon" }]),
  wolf: Object.freeze([{ id: "wolfPelt", chance: 0.72, min: 1, max: 2, rarity: "common" }, { id: "leatherArmor", chance: 0.28, min: 1, max: 1, rarity: "uncommon" }]),
  orc: Object.freeze([{ id: "orcToken", chance: 0.65, min: 1, max: 2, rarity: "common" }, { id: "ironArmor", chance: 0.28, min: 1, max: 1, rarity: "uncommon" }]),
  boss: Object.freeze([{ id: "beastHeart", chance: 1, min: 1, max: 1, rarity: "legendary" }, { id: "courageRing", chance: 1, min: 1, max: 1, rarity: "epic" }])
});

export function rollMonsterDrops(monsterType, random = Math.random) {
  const table = MONSTER_DROP_TABLES[monsterType] || [];
  const drops = [];
  for (const entry of table) {
    if (Number(random()) < entry.chance) {
      const span = entry.max - entry.min + 1;
      const quantity = entry.min + Math.floor(Math.max(0, Math.min(0.999999, Number(random()))) * span);
      drops.push({ id: entry.id, quantity, rarity: entry.rarity || "common" });
    }
  }
  return drops;
}
