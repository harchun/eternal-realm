export const PVP_PROTOCOL_VERSION = 1;
export const PVP_MESSAGE_TYPES = Object.freeze([
  "join", "ready", "move", "attack", "skill", "leave",
  "snapshot", "match_end", "error"
]);

const ID_PATTERN = /^[A-Za-z0-9_-]{1,48}$/;
const JOBS = new Set(["knight", "archer", "mage", "prince"]);
const END_REASONS = new Set(["knockout", "time", "forfeit", "disconnect", "server"]);
export const CLIENT_PVP_MESSAGE_TYPES = Object.freeze(["join", "ready", "move", "attack", "skill", "leave"]);
export const SERVER_PVP_MESSAGE_TYPES = Object.freeze(["snapshot", "match_end", "error"]);
const MAX_PACKET_LENGTH = 8192;
const WORLD_BOUND = 50;

function isId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

function numberInRange(value, minimum, maximum) {
  const number = Number(value);
  return Number.isFinite(number) && number >= minimum && number <= maximum;
}

function normalizePayload(type, payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  switch (type) {
    case "join": {
      const characterId = payload.characterId;
      const name = typeof payload.name === "string" ? payload.name.trim() : "";
      if (!isId(characterId) || !name || name.length > 12 || !JOBS.has(payload.job)) return null;
      return { characterId, name, job: payload.job };
    }
    case "ready":
      return typeof payload.ready === "boolean" ? { ready: payload.ready } : null;
    case "move":
      return numberInRange(payload.x, -WORLD_BOUND, WORLD_BOUND) &&
        numberInRange(payload.z, -WORLD_BOUND, WORLD_BOUND)
        ? { x: Number(payload.x), z: Number(payload.z) }
        : null;
    case "attack":
      return isId(payload.targetId) ? { targetId: payload.targetId } : null;
    case "skill":
      return isId(payload.targetId) && ["class", "basic"].includes(payload.skillType)
        ? { targetId: payload.targetId, skillType: payload.skillType }
        : null;
    case "leave":
      return { reason: typeof payload.reason === "string" ? payload.reason.slice(0, 64) : "voluntary" };
    case "snapshot": {
      if (!numberInRange(payload.serverTime, 0, Number.MAX_SAFE_INTEGER) ||
          !Array.isArray(payload.players) || payload.players.length !== 2) return null;
      const players = payload.players.map((player) => {
        if (!player || !isId(player.id) || !JOBS.has(player.job)) return null;
        if (!numberInRange(player.hp, 0, 100000) || !numberInRange(player.maxHp, 1, 100000) ||
            !numberInRange(player.mp, 0, 100000) || !numberInRange(player.maxMp, 0, 100000) ||
            !numberInRange(player.x, -WORLD_BOUND, WORLD_BOUND) ||
            !numberInRange(player.z, -WORLD_BOUND, WORLD_BOUND)) return null;
        if (player.hp > player.maxHp || player.mp > player.maxMp) return null;
        return {
          id: player.id, job: player.job,
          hp: Math.floor(Number(player.hp)), maxHp: Math.floor(Number(player.maxHp)),
          mp: Math.floor(Number(player.mp)), maxMp: Math.floor(Number(player.maxMp)),
          x: Number(player.x), z: Number(player.z)
        };
      });
      if (players.some((player) => !player) || players[0].id === players[1].id) return null;
      return { serverTime: Math.floor(Number(payload.serverTime)), players };
    }
    case "match_end":
      if (payload.winnerId !== null && !isId(payload.winnerId)) return null;
      return END_REASONS.has(payload.reason)
        ? { winnerId: payload.winnerId, reason: payload.reason }
        : null;
    case "error":
      return typeof payload.code === "string" && /^[a-z0-9_]{1,48}$/.test(payload.code)
        ? { code: payload.code }
        : null;
    default:
      return null;
  }
}

export function validatePvPMessage(value, direction = "both") {
  const message = value && typeof value === "object" ? value : null;
  if (!message) return { ok: false, reason: "invalid_message" };
  if (message.version !== PVP_PROTOCOL_VERSION) return { ok: false, reason: "unsupported_version" };
  if (!PVP_MESSAGE_TYPES.includes(message.type)) return { ok: false, reason: "unknown_type" };
  if (!["both", "client", "server"].includes(direction)) return { ok: false, reason: "invalid_direction" };
  if (direction === "client" && !CLIENT_PVP_MESSAGE_TYPES.includes(message.type)) return { ok: false, reason: "server_message_forbidden" };
  if (direction === "server" && !SERVER_PVP_MESSAGE_TYPES.includes(message.type)) return { ok: false, reason: "client_message_forbidden" };
  if (!isId(message.matchId) || !isId(message.senderId)) return { ok: false, reason: "invalid_identity" };
  const sequence = Number(message.sequence);
  if (!Number.isSafeInteger(sequence) || sequence < 1) return { ok: false, reason: "invalid_sequence" };
  const payload = normalizePayload(message.type, message.payload);
  if (!payload) return { ok: false, reason: "invalid_payload" };
  return {
    ok: true,
    message: {
      version: PVP_PROTOCOL_VERSION,
      type: message.type,
      matchId: message.matchId,
      senderId: message.senderId,
      sequence,
      payload
    }
  };
}

export function createPvPMessage(type, { matchId, senderId, sequence, payload } = {}, direction = "both") {
  return validatePvPMessage({
    version: PVP_PROTOCOL_VERSION,
    type,
    matchId,
    senderId,
    sequence,
    payload
  }, direction);
}

export function parsePvPMessage(raw, direction = "both") {
  if (typeof raw !== "string" || raw.length > MAX_PACKET_LENGTH) {
    return { ok: false, reason: "invalid_packet_size" };
  }
  let value;
  try {
    value = JSON.parse(raw);
  } catch (error) {
    return { ok: false, reason: "invalid_json" };
  }
  return validatePvPMessage(value, direction);
}

export function serializePvPMessage(message, direction = "both") {
  const validated = validatePvPMessage(message, direction);
  if (!validated.ok) return validated;
  const serialized = JSON.stringify(validated.message);
  if (serialized.length > MAX_PACKET_LENGTH) return { ok: false, reason: "invalid_packet_size" };
  return { ok: true, serialized };
}
