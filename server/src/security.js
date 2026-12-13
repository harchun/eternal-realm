import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const PASSWORD_MIN_BYTES = 12;
const PASSWORD_MAX_BYTES = 128;
const SALT_BYTES = 16;
const HASH_BYTES = 64;

export function validatePassword(value) {
  if (typeof value !== "string") return false;
  const size = Buffer.byteLength(value, "utf8");
  return size >= PASSWORD_MIN_BYTES &&
    size <= PASSWORD_MAX_BYTES &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

export function createPasswordSalt() {
  return randomBytes(SALT_BYTES).toString("hex");
}

export async function hashPassword(password, saltHex) {
  if (!validatePassword(password)) throw new TypeError("Password must be 12–128 UTF-8 bytes.");
  if (typeof saltHex !== "string" || !/^[0-9a-f]{32}$/i.test(saltHex)) {
    throw new TypeError("Invalid password salt.");
  }
  const derived = await scrypt(password, Buffer.from(saltHex, "hex"), HASH_BYTES, {
    N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024
  });
  return Buffer.from(derived).toString("hex");
}

export async function verifyPassword(password, saltHex, storedHash) {
  if (typeof storedHash !== "string" || !/^[0-9a-f]{128}$/i.test(storedHash)) return false;
  try {
    const candidate = Buffer.from(await hashPassword(password, saltHex), "hex");
    const expected = Buffer.from(storedHash, "hex");
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}
