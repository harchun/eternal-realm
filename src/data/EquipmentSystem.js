import { addInventoryEntry, consumeInventoryItem } from "./InventoryStacks.js";
const SLOTS = ["weapon", "armor", "accessory"];
export function normalizeEquipment(value = {}, defs = {}) { return Object.fromEntries(SLOTS.map((slot) => { const id = value?.[slot]; return [slot, id && defs[id]?.slot === slot ? id : null]; })); }
export function normalizeEquipmentInstances(value = {}, equipment = {}, defs = {}) {
  const result = {};
  for (const slot of SLOTS) { const id = equipment?.[slot], saved = value?.[slot]; if (!id || !defs[id]) continue; result[slot] = { instanceId: typeof saved?.instanceId === "string" && saved.instanceId ? saved.instanceId : "legacy-" + slot + "-" + id, quality: ["common", "uncommon", "rare", "epic", "legendary"].includes(saved?.quality) ? saved.quality : "common" }; }
  return result;
}
export function calculateEquipmentBonuses(equipment = {}, defs = {}, instances = {}, qualityStats = (item) => item) {
  const totals = { attack: 0, defense: 0, hp: 0, mp: 0, speed: 0 };
  for (const [slot, id] of Object.entries(normalizeEquipment(equipment, defs))) { const base = defs[id]; if (!base) continue; const item = qualityStats(base, instances?.[slot]?.quality || "common"); for (const key of Object.keys(totals)) { const amount = Number(item[key]); if (Number.isFinite(amount)) totals[key] += amount; } }
  return totals;
}
export function equipInventoryStack(equipment, inventory, index, defs = {}, instances = {}) {
  const current = normalizeEquipment(equipment, defs), currentInstances = normalizeEquipmentInstances(instances, current, defs), stack = Array.isArray(inventory) ? inventory[index] : null, id = stack?.id, item = defs[id];
  if (!item || !SLOTS.includes(item.slot) || !(Number(stack.quantity) > 0)) return { equipped: false, equipment: current, equipmentInstances: currentInstances, inventory: Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry })) : [], equippedId: null, replacedId: null };
  const consumed = consumeInventoryItem(inventory, index, 1);
  if (consumed.consumed !== 1) return { equipped: false, equipment: current, equipmentInstances: currentInstances, inventory: consumed.inventory, equippedId: null, replacedId: null };
  const slot = item.slot, replacedId = current[slot], replacedInstance = currentInstances[slot], nextInstances = { ...currentInstances, [slot]: { instanceId: consumed.consumedStack.instanceId, quality: consumed.consumedStack.quality || "common" } };
  let nextInventory = consumed.inventory;
  if (replacedId) nextInventory = addInventoryEntry(nextInventory, { id: replacedId, quantity: 1, ...replacedInstance }, defs);
  return { equipped: true, equipment: { ...current, [slot]: id }, equipmentInstances: nextInstances, inventory: nextInventory, equippedId: id, equippedInstance: nextInstances[slot], replacedId };
}
export function unequipEquipmentSlot(equipment, inventory, slot, defs = {}, instances = {}) {
  const current = normalizeEquipment(equipment, defs), currentInstances = normalizeEquipmentInstances(instances, current, defs);
  if (!SLOTS.includes(slot) || !current[slot]) return { unequipped: false, equipment: current, equipmentInstances: currentInstances, inventory: Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry })) : [], unequippedId: null };
  const id = current[slot], instance = currentInstances[slot], nextInstances = { ...currentInstances }; delete nextInstances[slot];
  return { unequipped: true, equipment: { ...current, [slot]: null }, equipmentInstances: nextInstances, inventory: addInventoryEntry(inventory, { id, quantity: 1, ...instance }, defs), unequippedId: id, unequippedInstance: instance };
}
