export const CHARACTER_CATALOG = {
  knight: { name: "騎士", model: "assets/characters/knight/knight.glb", modelUrl: "https://gobkit.com/freebies/human003/KnightCaptain.glb", fallbackHeight: 1.9, animationAliases: { idle: ["Idle", "idle"], walk: ["Walk", "walk", "Run"], attack: ["Attack", "attack"] } },
  archer: { name: "弓箭手", model: "assets/characters/archer/archer.glb", fallbackHeight: 1.9, animationAliases: { idle: ["Idle", "idle"], walk: ["Walk", "walk", "Run"], attack: ["Attack", "attack"] } },
  mage: { name: "法師", model: "assets/characters/mage/mage.glb", fallbackHeight: 1.9, animationAliases: { idle: ["Idle", "idle"], walk: ["Walk", "walk", "Run"], attack: ["Attack", "attack"] } },
  prince: { name: "王子", model: "assets/characters/prince/prince.glb", fallbackHeight: 1.9, animationAliases: { idle: ["Idle", "idle"], walk: ["Walk", "walk", "Run"], attack: ["Attack", "attack"] } }
};

export function getCharacterDefinition(job) {
  return CHARACTER_CATALOG[job] ?? CHARACTER_CATALOG.knight;
}
