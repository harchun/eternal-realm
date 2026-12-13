const JOBS = new Set(["knight", "archer", "mage", "prince"]);
const USERNAME_PATTERN = /^[a-z0-9_-]{3,24}$/;
const CHARACTER_NAME_PATTERN = /^[\p{L}\p{N}_]{2,12}$/u;
const MAX_SAVE_BYTES = 64 * 1024;

export function normalizeUsername(value) {
  if (typeof value !== "string") return null;
  const username = value.trim().toLowerCase();
  return USERNAME_PATTERN.test(username) ? username : null;
}

export function normalizeCharacterName(value) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return CHARACTER_NAME_PATTERN.test(name) ? name : null;
}

export function normalizeJob(value) {
  return typeof value === "string" && JOBS.has(value) ? value : null;
}

function sanitizeJson(value, depth = 0) {
  if (depth > 12) throw new TypeError("Save data nesting is too deep.");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.length > 4096) throw new TypeError("Save data string is too long.");
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Save data contains a non-finite number.");
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > 512) throw new TypeError("Save data array is too large.");
    return value.map((entry) => sanitizeJson(entry, depth + 1));
  }
  if (typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError("Save data contains an unsupported value.");
  }
  const entries = Object.entries(value);
  if (entries.length > 128) throw new TypeError("Save data object has too many fields.");
  const result = {};
  for (const [key, entry] of entries) {
    if (!key || key.length > 64 || ["__proto__", "prototype", "constructor"].includes(key)) {
      throw new TypeError("Save data contains an invalid key.");
    }
    result[key] = sanitizeJson(entry, depth + 1);
  }
  return result;
}

export function normalizeCharacterCreate(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const name = normalizeCharacterName(source.name);
  const job = normalizeJob(source.job);
  if (!name || !job) return { ok: false, reason: "invalid_character" };
  return { ok: true, value: { name, job } };
}

export function normalizeCharacterSave(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, reason: "invalid_save_data" };
  }
  try {
    const sanitized = sanitizeJson(value);
    const encoded = JSON.stringify(sanitized);
    if (Buffer.byteLength(encoded, "utf8") > MAX_SAVE_BYTES) return { ok: false, reason: "save_too_large" };
    return { ok: true, value: sanitized };
  } catch (error) {
    return { ok: false, reason: "invalid_save_data", detail: error.message };
  }
}
