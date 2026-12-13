export const CHARACTER_CATALOG = {
  knight: {
    name: "騎士",
    model: "assets/characters/knight/knight.glb",
    fallbackHeight: 1.9,
    animationAliases: {
      idle: ["Idle"],
      walk: ["Walk", "Run"],
      attack: ["Attack"],
      hit: ["Hit"],
      death: ["Death"],
      special: ["Special"]
    }
  },
  archer: {
    name: "弓箭手",
    model: "assets/characters/archer/archer.glb",
    fallbackHeight: 1.9,
    animationAliases: {
      idle: ["Idle"],
      walk: ["Walk", "Run"],
      attack: ["Attack"],
      hit: ["Hit"],
      death: ["Death"],
      special: ["Special"]
    }
  },
  mage: {
    name: "法師",
    model: "assets/characters/mage/mage.glb",
    fallbackHeight: 1.9,
    animationAliases: {
      idle: ["Idle"],
      walk: ["Walk", "Run"],
      attack: ["Attack"],
      hit: ["Hit"],
      death: ["Death"],
      special: ["Special"]
    }
  },
  prince: {
    name: "王子",
    model: "assets/characters/prince/prince.glb",
    fallbackHeight: 1.9,
    animationAliases: {
      idle: ["Idle"],
      walk: ["Walk", "Run"],
      attack: ["Attack"],
      hit: ["Hit"],
      death: ["Death"],
      special: ["Special"]
    }
  }
};

export function getCharacterDefinition(job) {
  return CHARACTER_CATALOG[job] ?? CHARACTER_CATALOG.knight;
}
