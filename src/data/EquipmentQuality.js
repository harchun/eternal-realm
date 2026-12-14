export const EQUIPMENT_QUALITY = Object.freeze({
 common: Object.freeze({ label: "普通", multiplier: 1, color: "#c9c9c9" }),
 uncommon: Object.freeze({ label: "優良", multiplier: 1.08, color: "#65c77a" }),
 rare: Object.freeze({ label: "稀有", multiplier: 1.16, color: "#62a8ff" }),
 epic: Object.freeze({ label: "史詩", multiplier: 1.28, color: "#c18aff" }),
 legendary: Object.freeze({ label: "傳說", multiplier: 1.45, color: "#ffbd54" })
});
export function createEquipmentInstance(id, quality = "common", instanceId = "") {
 const tier = Object.hasOwn(EQUIPMENT_QUALITY, quality) ? quality : "common";
 return { id, quantity: 1, instanceId: instanceId || "gear-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10), quality: tier };
}
export function calculateQualityStats(item, quality = "common") {
 const multiplier = (EQUIPMENT_QUALITY[quality] || EQUIPMENT_QUALITY.common).multiplier, result = { ...item };
 for (const key of ["attack", "defense", "hp", "mp"]) { const base = Number(item?.[key]) || 0; if (base) result[key] = Math.max(1, Math.round(base * multiplier)); }
 return result;
}
