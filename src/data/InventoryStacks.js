const DEFAULT_MAX_STACK = 99;
export const MAX_INVENTORY_SLOTS = 60;
const VALID_QUALITIES = new Set(["common", "uncommon", "rare", "epic", "legendary"]);
const valid = (defs, id) => Boolean(defs && Object.prototype.hasOwnProperty.call(defs, id));
const qty = (value, max = DEFAULT_MAX_STACK) => Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));
const gear = (defs, id) => Boolean(defs?.[id]?.slot);
const instanceId = () => "gear-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
function gearEntry(entry, id) {
  return { id, quantity: 1, instanceId: typeof entry?.instanceId === "string" && entry.instanceId ? entry.instanceId : instanceId(), quality: VALID_QUALITIES.has(entry?.quality) ? entry.quality : "common" };
}
function append(stacks, id, amount, max) {
  let remaining = amount;
  for (const stack of stacks) { if (stack.id !== id || stack.quantity >= max) continue; const moved = Math.min(max - stack.quantity, remaining); stack.quantity += moved; remaining -= moved; if (!remaining) break; }
  while (remaining > 0) { const moved = Math.min(max, remaining); stacks.push({ id, quantity: moved }); remaining -= moved; }
}
export function normalizeInventory(value, defs, maxStackSize = DEFAULT_MAX_STACK) {
  const max = Math.max(1, Math.floor(Number(maxStackSize) || DEFAULT_MAX_STACK)), result = [];
  if (!Array.isArray(value)) return result;
  for (const entry of value) {
    const id = typeof entry === "string" ? entry : entry?.id;
    if (!valid(defs, id)) continue;
    const amount = qty(typeof entry === "string" ? 1 : entry?.quantity, Number.MAX_SAFE_INTEGER);
    if (!amount) continue;
    if (gear(defs, id)) { result.push(gearEntry(typeof entry === "string" ? {} : entry, id)); for (let i = 1; i < amount; i++) result.push(gearEntry({}, id)); }
    else append(result, id, amount, max);
  }
  return result;
}
export function addInventoryEntry(inventory, entry, defs, maxStackSize = DEFAULT_MAX_STACK) {
  const result = normalizeInventory(inventory, defs, maxStackSize), id = entry?.id;
  if (!valid(defs, id)) return result;
  if (gear(defs, id)) result.push(gearEntry(entry, id));
  else append(result, id, qty(entry.quantity, Number.MAX_SAFE_INTEGER), Math.max(1, Math.floor(Number(maxStackSize) || DEFAULT_MAX_STACK)));
  return result;
}
export function addInventoryItem(inventory, id, quantity = 1, defs, maxStackSize = DEFAULT_MAX_STACK) {
  if (!valid(defs, id)) return Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry, quantity: qty(entry.quantity, maxStackSize) })) : [];
  const amount = qty(quantity, Number.MAX_SAFE_INTEGER), result = normalizeInventory(inventory, defs, maxStackSize);
  if (gear(defs, id)) for (let i = 0; i < amount; i++) result.push(gearEntry({}, id));
  else append(result, id, amount, Math.max(1, Math.floor(Number(maxStackSize) || DEFAULT_MAX_STACK)));
  return result;
}
export function tryAddInventoryItem(inventory, id, quantity = 1, defs, options = {}) {
  const maxSlots = Math.max(1, Math.floor(Number(options.maxSlots) || MAX_INVENTORY_SLOTS)), maxStack = Math.max(1, Math.floor(Number(options.maxStackSize) || DEFAULT_MAX_STACK));
  const current = normalizeInventory(inventory, defs, maxStack);
  if (!valid(defs, id)) return { ok: false, reason: "invalid_item", inventory: current, added: 0 };
  const amount = qty(quantity, Number.MAX_SAFE_INTEGER);
  if (!amount) return { ok: false, reason: "invalid_quantity", inventory: current, added: 0 };
  if (gear(defs, id)) {
    if (amount > Math.max(0, maxSlots - current.length)) return { ok: false, reason: "inventory_full", inventory: current, added: 0 };
    const instances = Array.isArray(options.instances) ? options.instances : [];
    for (let i = 0; i < amount; i++) {
      const fallback = i === 0 ? options.instance : { quality: options.instance?.quality };
      current.push(gearEntry(instances[i] || fallback || {}, id));
    }
    return { ok: true, reason: "added", inventory: current, added: amount };
  }
  const capacity = current.reduce((sum, stack) => sum + (stack.id === id ? Math.max(0, maxStack - stack.quantity) : 0), 0);
  if (Math.ceil(Math.max(0, amount - capacity) / maxStack) > Math.max(0, maxSlots - current.length)) return { ok: false, reason: "inventory_full", inventory: current, added: 0 };
  append(current, id, amount, maxStack);
  return { ok: true, reason: "added", inventory: current, added: amount };
}
export function consumeInventoryItem(inventory, index, quantity = 1, maxStackSize = DEFAULT_MAX_STACK) {
  const result = Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry, quantity: qty(entry.quantity, maxStackSize) })) : [];
  const at = Math.floor(Number(index)), amount = Math.max(1, Math.floor(Number(quantity) || 1)), stack = result[at];
  if (!stack?.id || stack.quantity < amount) return { inventory: result, id: null, consumed: 0, consumedStack: null };
  const consumedStack = { ...stack, quantity: amount }; stack.quantity -= amount; if (!stack.quantity) result.splice(at, 1);
  return { inventory: result, id: stack.id, consumed: amount, consumedStack };
}
export function countInventoryItems(inventory, id = null) {
  if (!Array.isArray(inventory)) return 0;
  return inventory.reduce((sum, entry) => !entry || (id !== null && entry.id !== id) ? sum : sum + qty(entry.quantity, Number.MAX_SAFE_INTEGER), 0);
}
