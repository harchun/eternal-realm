const DEFAULT_MAX_STACK = 99;

function isValidItem(itemDefinitions, id) {
  return Boolean(itemDefinitions && Object.prototype.hasOwnProperty.call(itemDefinitions, id));
}

function safeQuantity(value, maximum = DEFAULT_MAX_STACK) {
  const quantity = Math.floor(Number(value) || 0);
  return Math.max(0, Math.min(maximum, quantity));
}

function appendStack(stacks, id, quantity, maximum) {
  let remaining = quantity;
  for (const stack of stacks) {
    if (stack.id !== id || stack.quantity >= maximum) continue;
    const added = Math.min(maximum - stack.quantity, remaining);
    stack.quantity += added;
    remaining -= added;
    if (remaining <= 0) break;
  }
  while (remaining > 0) {
    const added = Math.min(maximum, remaining);
    stacks.push({ id, quantity: added });
    remaining -= added;
  }
}

export function normalizeInventory(value, itemDefinitions, maxStackSize = DEFAULT_MAX_STACK) {
  const maximum = Math.max(1, Math.floor(Number(maxStackSize) || DEFAULT_MAX_STACK));
  if (!Array.isArray(value)) return [];
  const result = [];
  for (const entry of value) {
    const id = typeof entry === "string" ? entry : entry?.id;
    if (!isValidItem(itemDefinitions, id)) continue;
    const quantity = safeQuantity(typeof entry === "string" ? 1 : entry?.quantity, Number.MAX_SAFE_INTEGER);
    if (quantity > 0) appendStack(result, id, quantity, maximum);
  }
  return result;
}

export function addInventoryItem(inventory, id, quantity = 1, itemDefinitions, maxStackSize = DEFAULT_MAX_STACK) {
  const maximum = Math.max(1, Math.floor(Number(maxStackSize) || DEFAULT_MAX_STACK));
  if (!isValidItem(itemDefinitions, id)) return Array.isArray(inventory) ? inventory.map((stack) => ({ id: stack.id, quantity: safeQuantity(stack.quantity, maximum) })) : [];
  const result = normalizeInventory(inventory, itemDefinitions, maximum);
  const amount = safeQuantity(quantity, Number.MAX_SAFE_INTEGER);
  if (amount > 0) appendStack(result, id, amount, maximum);
  return result;
}

export const MAX_INVENTORY_SLOTS = 60;

export function tryAddInventoryItem(inventory, id, quantity = 1, itemDefinitions, options = {}) {
  const maxSlots = Math.max(1, Math.floor(Number(options.maxSlots) || MAX_INVENTORY_SLOTS));
  const maxStack = Math.max(1, Math.floor(Number(options.maxStackSize) || DEFAULT_MAX_STACK));
  const current = normalizeInventory(inventory, itemDefinitions, maxStack);
  if (!isValidItem(itemDefinitions, id)) return { ok: false, reason: "invalid_item", inventory: current, added: 0 };
  const amount = safeQuantity(quantity, Number.MAX_SAFE_INTEGER);
  if (!amount) return { ok: false, reason: "invalid_quantity", inventory: current, added: 0 };
  const stackCapacity = current.reduce((total, stack) => stack.id === id ? total + Math.max(0, maxStack - stack.quantity) : total, 0);
  const remaining = Math.max(0, amount - stackCapacity);
  const slotsNeeded = Math.ceil(remaining / maxStack);
  if (slotsNeeded > Math.max(0, maxSlots - current.length)) {
    return { ok: false, reason: "inventory_full", inventory: current, added: 0 };
  }
  return { ok: true, reason: "added", inventory: addInventoryItem(current, id, amount, itemDefinitions, maxStack), added: amount };
}

export function consumeInventoryItem(inventory, index, quantity = 1, maxStackSize = DEFAULT_MAX_STACK) {
  const result = Array.isArray(inventory)
    ? inventory.map((stack) => ({ id: stack.id, quantity: safeQuantity(stack.quantity, maxStackSize) }))
    : [];
  const entryIndex = Math.floor(Number(index));
  const requested = Math.max(1, Math.floor(Number(quantity) || 1));
  const stack = result[entryIndex];
  if (!stack || !stack.id || stack.quantity < requested) {
    return { inventory: result, id: null, consumed: 0 };
  }
  stack.quantity -= requested;
  const id = stack.id;
  if (stack.quantity === 0) result.splice(entryIndex, 1);
  return { inventory: result, id, consumed: requested };
}

export function countInventoryItems(inventory, id = null) {
  if (!Array.isArray(inventory)) return 0;
  return inventory.reduce((total, stack) => {
    if (!stack || (id !== null && stack.id !== id)) return total;
    return total + safeQuantity(stack.quantity, Number.MAX_SAFE_INTEGER);
  }, 0);
}
