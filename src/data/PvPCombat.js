export const PVP_RULES = Object.freeze({
  matchDurationMs: 180000,
  basicCooldownMs: 800,
  skillCooldownMs: 10000,
  skillCostMp: 20,
  skillPower: 1.65,
  defenseFactor: 0.45,
  maxHp: 100000,
  maxMp: 100000,
  maxAttack: 10000,
  maxDefense: 5000,
  maxRange: 20,
  maxSpeed: 12,
  worldBound: 50
});

const JOB_IDS = new Set(["knight", "archer", "mage", "prince"]);

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function validId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,48}$/.test(value);
}

export function normalizePvPCombatant(value) {
  const source = value && typeof value === "object" ? value : {};
  if (!validId(source.id) || !JOB_IDS.has(source.job)) return null;
  const maxHp = Math.floor(clamp(finite(source.maxHp, 100), 1, PVP_RULES.maxHp));
  const maxMp = Math.floor(clamp(finite(source.maxMp, 0), 0, PVP_RULES.maxMp));
  const position = source.position && typeof source.position === "object" ? source.position : {};
  return {
    id: source.id,
    job: source.job,
    level: Math.floor(clamp(finite(source.level, 1), 1, 99)),
    maxHp,
    hp: Math.floor(clamp(finite(source.hp, maxHp), 0, maxHp)),
    maxMp,
    mp: Math.floor(clamp(finite(source.mp, maxMp), 0, maxMp)),
    attack: clamp(finite(source.attack, 1), 1, PVP_RULES.maxAttack),
    defense: clamp(finite(source.defense, 0), 0, PVP_RULES.maxDefense),
    range: clamp(finite(source.range, 2.5), 1, PVP_RULES.maxRange),
    speed: clamp(finite(source.speed, 4), 0.5, PVP_RULES.maxSpeed),
    position: {
      x: clamp(finite(position.x, 0), -PVP_RULES.worldBound, PVP_RULES.worldBound),
      z: clamp(finite(position.z, 0), -PVP_RULES.worldBound, PVP_RULES.worldBound)
    },
    cooldownUntil: Math.max(0, finite(source.cooldownUntil, 0)),
    lastSequence: Math.max(0, Math.floor(finite(source.lastSequence, 0))),
    lastMoveAt: Math.max(0, finite(source.lastMoveAt, 0))
  };
}

export function createPvPMatch({ matchId, players, now = Date.now(), durationMs = PVP_RULES.matchDurationMs } = {}) {
  if (!validId(matchId)) return { ok: false, reason: "invalid_match_id", match: null };
  if (!Array.isArray(players) || players.length !== 2) return { ok: false, reason: "two_players_required", match: null };
  const normalized = players.map(normalizePvPCombatant);
  if (normalized.some((player) => !player)) return { ok: false, reason: "invalid_player", match: null };
  if (normalized[0].id === normalized[1].id) return { ok: false, reason: "duplicate_player", match: null };
  const timestamp = Math.max(0, finite(now, Date.now()));
  const duration = Math.floor(clamp(finite(durationMs, PVP_RULES.matchDurationMs), 10000, 600000));
  if (normalized.some((player) => player.hp <= 0)) return { ok: false, reason: "player_not_alive", match: null };
  normalized.forEach((player) => { player.lastMoveAt = timestamp; });
  return {
    ok: true,
    reason: "created",
    match: {
      id: matchId,
      status: "active",
      createdAt: timestamp,
      endsAt: timestamp + duration,
      winnerId: null,
      players: normalized
    }
  };
}

export function normalizePvPMatch(value) {
  const source = value && typeof value === "object" ? value : {};
  if (!validId(source.id) || !Array.isArray(source.players) || source.players.length !== 2) return null;
  const players = source.players.map(normalizePvPCombatant);
  if (players.some((player) => !player) || players[0].id === players[1].id) return null;
  const createdAt = Math.max(0, finite(source.createdAt, 0));
  const endsAt = Math.max(0, finite(source.endsAt, 0));
  if (endsAt <= createdAt) return null;
  const status = source.status;
  if (!["active", "finished", "draw"].includes(status)) return null;
  const winnerId = source.winnerId == null ? null : validId(source.winnerId) ? source.winnerId : null;
  if (source.winnerId != null && winnerId === null) return null;
  if (winnerId && !players.some((player) => player.id === winnerId)) return null;
  if (status === "active" && (players.some((player) => player.hp <= 0) || winnerId !== null)) return null;
  if (status === "finished" && winnerId === null) return null;
  if (status === "draw" && winnerId !== null) return null;
  return {
    id: source.id,
    status,
    createdAt,
    endsAt,
    winnerId,
    players
  };
}

function finishExpiredMatch(match, now) {
  if (match.status !== "active" || now < match.endsAt) return null;
  const [first, second] = match.players;
  const firstRatio = first.hp / first.maxHp;
  const secondRatio = second.hp / second.maxHp;
  if (Math.abs(firstRatio - secondRatio) < 1e-9) {
    match.status = "draw";
    match.winnerId = null;
  } else {
    match.status = "finished";
    match.winnerId = firstRatio > secondRatio ? first.id : second.id;
  }
  return { ok: true, reason: "time_expired", match, winnerId: match.winnerId };
}

export function movePvPCombatant(value, playerId, destination, now = Date.now()) {
  const match = normalizePvPMatch(value);
  if (!match) return { ok: false, reason: "invalid_match", match: null };
  const timestamp = Math.max(0, finite(now, 0));
  if (timestamp < match.createdAt) return { ok: false, reason: "stale_timestamp", match };
  const expired = finishExpiredMatch(match, timestamp);
  if (expired) return expired;
  if (match.status !== "active") return { ok: false, reason: "match_finished", match };
  const player = match.players.find((entry) => entry.id === playerId);
  if (!player) return { ok: false, reason: "unknown_player", match };
  const target = destination && typeof destination === "object" ? destination : {};
  const x = clamp(finite(target.x, NaN), -PVP_RULES.worldBound, PVP_RULES.worldBound);
  const z = clamp(finite(target.z, NaN), -PVP_RULES.worldBound, PVP_RULES.worldBound);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return { ok: false, reason: "invalid_destination", match };
  if (timestamp < player.lastMoveAt) return { ok: false, reason: "stale_timestamp", match };
  const elapsedSeconds = Math.max(0, (timestamp - player.lastMoveAt) / 1000);
  const distance = Math.hypot(x - player.position.x, z - player.position.z);
  const allowedDistance = player.speed * elapsedSeconds + 1e-6;
  if (player.hp <= 0) return { ok: false, reason: "player_dead", match };
  if (distance > allowedDistance) return { ok: false, reason: "movement_too_fast", match };
  player.position = { x, z };
  player.lastMoveAt = timestamp;
  return { ok: true, reason: "moved", match, position: { ...player.position } };
}

export function resolvePvPAction(value, { actorId, targetId, kind = "basic", sequence, now = Date.now() } = {}) {
  const match = normalizePvPMatch(value);
  if (!match) return { ok: false, reason: "invalid_match", match: null };
  const timestamp = Math.max(0, finite(now, 0));
  if (timestamp < match.createdAt) return { ok: false, reason: "stale_timestamp", match };
  const expired = finishExpiredMatch(match, timestamp);
  if (expired) return expired;
  if (match.status !== "active") return { ok: false, reason: "match_finished", match };
  const actor = match.players.find((player) => player.id === actorId);
  const target = match.players.find((player) => player.id === targetId);
  if (!actor || !target || actor === target) return { ok: false, reason: "invalid_target", match };
  if (actor.hp <= 0 || target.hp <= 0) return { ok: false, reason: "player_dead", match };
  const actionSequence = Math.floor(finite(sequence, -1));
  if (actionSequence <= actor.lastSequence) return { ok: false, reason: "replayed_action", match };
  if (timestamp < actor.cooldownUntil) return { ok: false, reason: "cooldown", match };
  if (kind !== "basic" && kind !== "skill") return { ok: false, reason: "invalid_action", match };
  const distance = Math.hypot(actor.position.x - target.position.x, actor.position.z - target.position.z);
  if (distance > actor.range) return { ok: false, reason: "out_of_range", match };
  const skill = kind === "skill";
  if (skill && actor.mp < PVP_RULES.skillCostMp) return { ok: false, reason: "insufficient_mp", match };
  const power = skill ? PVP_RULES.skillPower : 1;
  const damage = Math.floor(clamp(actor.attack * power - target.defense * PVP_RULES.defenseFactor, 1, 20000));
  actor.lastSequence = actionSequence;
  actor.cooldownUntil = timestamp + (skill ? PVP_RULES.skillCooldownMs : PVP_RULES.basicCooldownMs);
  if (skill) actor.mp -= PVP_RULES.skillCostMp;
  target.hp = Math.max(0, target.hp - damage);
  if (target.hp <= 0) {
    match.status = "finished";
    match.winnerId = actor.id;
  }
  return {
    ok: true,
    reason: "hit",
    match,
    event: {
      actorId: actor.id,
      targetId: target.id,
      kind,
      sequence: actionSequence,
      damage,
      targetHp: target.hp,
      winnerId: match.winnerId
    }
  };
}
