import { addInventoryItem, consumeInventoryItem } from "./InventoryStacks.js";

const EQUIPMENT_SLOTS = ["weapon", "armor", "accessory"];

export function normalizeEquipment(value = {}, itemDefinitions = {}) {
  const normalized = {};
  for (const slot of EQUIPMENT_SLOTS) {
    const id = value?.[slot];
    normalized[slot] = id && itemDefinitions[id]?.slot === slot ? id : null;
  }
  return normalized;
}

export function calculateEquipmentBonuses(equipment = {}, itemDefinitions = {}) {
  const totals = { attack: 0, defense: 0, hp: 0, mp: 0, speed: 0 };
  const safeEquipment = normalizeEquipment(equipment, itemDefinitions);
  for (const id of Object.values(safeEquipment)) {
    const item = itemDefinitions[id];
    if (!item) continue;
    for (const key of Object.keys(totals)) {
      const amount = Number(item[key]);
      if (Number.isFinite(amount)) totals[key] += amount;
    }
  }
  return totals;
}

export function equipInventoryStack(equipment, inventory, index, itemDefinitions = {}) {
  const current = normalizeEquipment(equipment, itemDefinitions);
  const stack = Array.isArray(inventory) ? inventory[index] : null;
  const id = stack?.id;
  const item = itemDefinitions[id];
  if (!item || !EQUIPMENT_SLOTS.includes(item.slot) || !(Number(stack.quantity) > 0)) {
    return { equipped: false, equipment: current, inventory: Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry })) : [], equippedId: null, replacedId: null };
  }

  const consumed = consumeInventoryItem(inventory, index, 1);
  if (consumed.consumed !== 1) {
    return { equipped: false, equipment: current, inventory: consumed.inventory, equippedId: null, replacedId: null };
  }

  const replacedId = current[item.slot];
  const nextEquipment = { ...current, [item.slot]: id };
  let nextInventory = consumed.inventory;
  if (replacedId) nextInventory = addInventoryItem(nextInventory, replacedId, 1, itemDefinitions);

  return {
    equipped: true,
    equipment: nextEquipment,
    inventory: nextInventory,
    equippedId: id,
    replacedId
  };
}

export function unequipEquipmentSlot(equipment, inventory, slot, itemDefinitions = {}) {
  const current = normalizeEquipment(equipment, itemDefinitions);
  if (!EQUIPMENT_SLOTS.includes(slot) || !current[slot]) {
    return { unequipped: false, equipment: current, inventory: Array.isArray(inventory) ? inventory.map((entry) => ({ ...entry })) : [], unequippedId: null };
  }
  const id = current[slot];
  return {
    unequipped: true,
    equipment: { ...current, [slot]: null },
    inventory: addInventoryItem(inventory, id, 1, itemDefinitions),
    unequippedId: id
  };
}
