import { addInventoryItem, countInventoryItems, consumeInventoryItem } from "./InventoryStacks.js";

export const SHOP_STOCK = Object.freeze([
  Object.freeze({ id: "rustySword", price: 80 }),
  Object.freeze({ id: "hunterBow", price: 100 }),
  Object.freeze({ id: "noviceStaff", price: 110 }),
  Object.freeze({ id: "leatherArmor", price: 100 }),
  Object.freeze({ id: "ironArmor", price: 160 }),
  Object.freeze({ id: "courageRing", price: 220 })
]);

export const CRAFT_RECIPES = Object.freeze([
  Object.freeze({ id: "hunterBow", materials: Object.freeze({ slimeCore: 2, wolfPelt: 1 }), gold: 45 }),
  Object.freeze({ id: "noviceStaff", materials: Object.freeze({ slimeCore: 4, orcToken: 1 }), gold: 70 }),
  Object.freeze({ id: "leatherArmor", materials: Object.freeze({ wolfPelt: 3, slimeCore: 1 }), gold: 60 }),
  Object.freeze({ id: "ironArmor", materials: Object.freeze({ orcToken: 3, wolfPelt: 2 }), gold: 110 })
]);

function safeInt(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
}

function consumeById(inventory, id, quantity, definitions) {
  let remaining = quantity;
  let next = inventory.map((stack) => ({ ...stack }));
  for (let i = next.length - 1; i >= 0 && remaining > 0; i--) {
    if (next[i].id !== id) continue;
    const take = Math.min(next[i].quantity, remaining);
    const result = consumeInventoryItem(next, i, take);
    next = result.inventory;
    remaining -= take;
  }
  return remaining === 0 ? next : null;
}

export function buyShopItem({ gold, inventory, itemId, quantity = 1, definitions }) {
  const stock = SHOP_STOCK.find((entry) => entry.id === itemId);
  const amount = Math.max(1, Math.min(99, safeInt(quantity)));
  if (!stock || !definitions?.[itemId]) return { ok: false, reason: "not_for_sale" };
  const cost = stock.price * amount;
  const balance = safeInt(gold);
  if (balance < cost) return { ok: false, reason: "insufficient_gold", gold: balance };
  return {
    ok: true, reason: "purchased", gold: balance - cost,
    inventory: addInventoryItem(inventory, itemId, amount, definitions), itemId, quantity: amount, cost
  };
}

export function sellInventoryItem({ gold, inventory, index, quantity = 1, equipment = {}, definitions }) {
  const source = Array.isArray(inventory) ? inventory.map((stack) => ({ ...stack })) : [];
  const at = Math.floor(Number(index));
  const stack = source[at];
  const amount = Math.max(1, safeInt(quantity));
  if (!stack || !definitions?.[stack.id] || stack.quantity < amount) return { ok: false, reason: "invalid_item" };
  if (Object.values(equipment || {}).includes(stack.id)) return { ok: false, reason: "equipped" };
  const unitPrice = Math.max(1, Math.floor((safeInt(definitions[stack.id].price) || 2) / 2));
  const result = consumeInventoryItem(source, at, amount);
  if (!result.consumed) return { ok: false, reason: "invalid_item" };
  return { ok: true, reason: "sold", inventory: result.inventory, gold: safeInt(gold) + unitPrice * amount, itemId: stack.id, quantity: amount, earned: unitPrice * amount };
}

export function craftInventoryItem({ gold, inventory, recipeId, definitions }) {
  const recipe = CRAFT_RECIPES.find((entry) => entry.id === recipeId);
  if (!recipe || !definitions?.[recipeId]) return { ok: false, reason: "unknown_recipe" };
  const balance = safeInt(gold);
  if (balance < recipe.gold) return { ok: false, reason: "insufficient_gold", gold: balance };
  for (const [id, quantity] of Object.entries(recipe.materials)) {
    if (!definitions[id] || countInventoryItems(inventory, id) < quantity) {
      return { ok: false, reason: "missing_materials", missing: id };
    }
  }
  let next = Array.isArray(inventory) ? inventory.map((stack) => ({ ...stack })) : [];
  for (const [id, quantity] of Object.entries(recipe.materials)) {
    next = consumeById(next, id, quantity, definitions);
    if (!next) return { ok: false, reason: "missing_materials", missing: id };
  }
  next = addInventoryItem(next, recipeId, 1, definitions);
  return { ok: true, reason: "crafted", inventory: next, gold: balance - recipe.gold, itemId: recipeId, recipe };
}
