import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const PASSWORD_MIN = 10;
const PASSWORD_MAX = 128;
const TOKEN_TTL_MAX = 86400;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validatePassword(value) {
  if (typeof value !== "string") return false;
  const length = Array.from(value).length;
  return length >= PASSWORD_MIN && length <= PASSWORD_MAX && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function hashPassword(password) {
  if (!validatePassword(password)) throw new TypeError("Password must contain 10–128 characters.");
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return "scrypt$1$" + salt.toString("base64url") + "$" + Buffer.from(derived).toString("base64url");
}

export async function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") return false;
  const [algorithm, version, saltText, hashText, extra] = storedHash.split("$");
  if (algorithm !== "scrypt" || version !== "1" || !saltText || !hashText || extra !== undefined) return false;
  let salt;
  let expected;
  try {
    salt = Buffer.from(saltText, "base64url");
    expected = Buffer.from(hashText, "base64url");
  } catch (error) {
    return false;
  }
  if (salt.length !== 16 || expected.length !== 64) return false;
  try {
    const actual = Buffer.from(await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }));
    return timingSafeEqual(actual, expected);
  } catch (error) {
    return false;
  }
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signingKey(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret) < 32) {
    throw new TypeError("JWT_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

export function createSessionToken({ accountId, sessionId }, secret, now = Date.now(), ttlSeconds = 43200) {
  signingKey(secret);
  if (!UUID_PATTERN.test(String(accountId)) || !UUID_PATTERN.test(String(sessionId))) {
    throw new TypeError("A valid account and session UUID are required.");
  }
  const issuedAt = Math.floor(Number(now) / 1000);
  const ttl = Math.floor(Number(ttlSeconds));
  if (!Number.isSafeInteger(issuedAt) || !Number.isSafeInteger(ttl) || ttl < 60 || ttl > TOKEN_TTL_MAX) {
    throw new TypeError("Invalid session token time settings.");
  }
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({ sub: accountId, sid: sessionId, iat: issuedAt, exp: issuedAt + ttl });
  const unsigned = header + "." + payload;
  const signature = createHmac("sha256", secret).update(unsigned).digest("base64url");
  return unsigned + "." + signature;
}

export function verifySessionToken(token, secret, now = Date.now()) {
  try {
    signingKey(secret);
    if (typeof token !== "string" || token.length > 4096) return { ok: false, reason: "invalid_token" };
    const parts = token.split(".");
    if (parts.length !== 3) return { ok: false, reason: "invalid_token" };
    const [headerText, payloadText, signatureText] = parts;
    const header = JSON.parse(Buffer.from(headerText, "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(payloadText, "base64url").toString("utf8"));
    if (header.alg !== "HS256" || header.typ !== "JWT") return { ok: false, reason: "invalid_header" };
    const unsigned = headerText + "." + payloadText;
    const expected = createHmac("sha256", secret).update(unsigned).digest();
    const actual = Buffer.from(signatureText, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return { ok: false, reason: "invalid_signature" };
    if (!UUID_PATTERN.test(String(payload.sub)) || !UUID_PATTERN.test(String(payload.sid))) return { ok: false, reason: "invalid_claims" };
    const nowSeconds = Math.floor(Number(now) / 1000);
    if (!Number.isSafeInteger(nowSeconds) || !Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp)) return { ok: false, reason: "invalid_claims" };
    if (payload.iat > nowSeconds + 60 || payload.exp <= nowSeconds || payload.exp <= payload.iat || payload.exp - payload.iat > TOKEN_TTL_MAX) {
      return { ok: false, reason: "expired" };
    }
    return { ok: true, claims: { sub: payload.sub, sid: payload.sid, iat: payload.iat, exp: payload.exp } };
  } catch (error) {
    return { ok: false, reason: "invalid_token" };
  }
}
