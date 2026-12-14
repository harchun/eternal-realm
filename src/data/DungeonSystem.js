export const DUNGEONS = Object.freeze({
  dawn_ruins: Object.freeze({
    id: "dawn_ruins",
    name: "古魯丁地監",
    minLevel: 3,
    recommendedLevel: 4,
    waves: Object.freeze([
      Object.freeze(["slime", "slime", "slime"]),
      Object.freeze(["wolf", "wolf"]),
      Object.freeze(["orc", "orc"])
    ]),
    rewardGold: 220,
    rewardExp: 260
  })
});

function safeInt(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : fallback;
}

function safeCoordinate(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(-23, Math.min(34, number)) : fallback;
}

export function createDungeonState() {
  return {
    active: false,
    dungeonId: null,
    waveIndex: 0,
    waveKills: 0,
    returnPosition: { x: 0, z: 0 },
    cleared: false
  };
}

export function normalizeDungeonState(value) {
  const source = value && typeof value === "object" ? value : {};
  const definition = DUNGEONS[source.dungeonId];
  if (!definition) return createDungeonState();
  const waveIndex = Math.min(definition.waves.length - 1, safeInt(source.waveIndex));
  const waveKills = Math.min(definition.waves[waveIndex].length, safeInt(source.waveKills));
  const active = source.active === true && waveKills < definition.waves[waveIndex].length;
  return {
    active,
    dungeonId: definition.id,
    waveIndex,
    waveKills,
    returnPosition: {
      x: safeCoordinate(source.returnPosition?.x),
      z: safeCoordinate(source.returnPosition?.z)
    },
    cleared: source.cleared === true
  };
}

export function startDungeon(value, dungeonId, level, returnPosition = {}) {
  const current = normalizeDungeonState(value);
  const definition = DUNGEONS[dungeonId];
  if (current.active) return { ok: false, reason: "already_inside", state: current };
  if (!definition) return { ok: false, reason: "unknown_dungeon", state: current };
  if (safeInt(level) < definition.minLevel) return { ok: false, reason: "level_too_low", state: current, requiredLevel: definition.minLevel };
  return {
    ok: true,
    reason: "entered",
    state: {
      active: true,
      dungeonId,
      waveIndex: 0,
      waveKills: 0,
      returnPosition: {
        x: safeCoordinate(returnPosition.x),
        z: safeCoordinate(returnPosition.z)
      },
      cleared: false
    }
  };
}

export function getDungeonStatus(value) {
  const state = normalizeDungeonState(value);
  const definition = DUNGEONS[state.dungeonId];
  if (!state.active || !definition) return { active: false, cleared: state.cleared, wave: 0, totalWaves: 0, remaining: 0, name: definition?.name || "" };
  const wave = definition.waves[state.waveIndex];
  return {
    active: true,
    cleared: false,
    id: definition.id,
    name: definition.name,
    wave: state.waveIndex + 1,
    totalWaves: definition.waves.length,
    remaining: Math.max(0, wave.length - state.waveKills),
    totalInWave: wave.length,
    rewardGold: definition.rewardGold,
    rewardExp: definition.rewardExp
  };
}

export function getDungeonSpawnTypes(value) {
  const state = normalizeDungeonState(value);
  const definition = DUNGEONS[state.dungeonId];
  if (!state.active || !definition) return [];
  const wave = definition.waves[state.waveIndex];
  return wave.slice(state.waveKills);
}

export function recordDungeonKill(value) {
  const state = normalizeDungeonState(value);
  const definition = DUNGEONS[state.dungeonId];
  if (!state.active || !definition) return { ok: false, state, waveCompleted: false, dungeonCleared: false, reward: null };
  state.waveKills += 1;
  const waveCompleted = state.waveKills >= definition.waves[state.waveIndex].length;
  if (!waveCompleted) return { ok: true, state, waveCompleted: false, dungeonCleared: false, reward: null };
  if (state.waveIndex + 1 < definition.waves.length) {
    state.waveIndex += 1;
    state.waveKills = 0;
    return { ok: true, state, waveCompleted: true, dungeonCleared: false, reward: null };
  }
  state.active = false;
  state.cleared = true;
  return {
    ok: true,
    state,
    waveCompleted: true,
    dungeonCleared: true,
    reward: { gold: definition.rewardGold, exp: definition.rewardExp, title: definition.name }
  };
}

export function leaveDungeon(value) {
  const state = normalizeDungeonState(value);
  if (!state.active) return { ok: false, state, returnPosition: state.returnPosition };
  return {
    ok: true,
    state: createDungeonState(),
    returnPosition: state.returnPosition
  };
}
