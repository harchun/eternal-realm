import test from "node:test";
import assert from "node:assert/strict";
import {
  createPasswordSalt, hashPassword, verifyPassword, validatePassword
} from "../src/security.js";
import {
  normalizeUsername, normalizeCharacterName, normalizeJob,
  normalizeCharacterCreate, normalizeCharacterSave
} from "../src/validation.js";

test("password validation and scrypt hash verification", async () => {
  const password = "correct-horse-battery";
  assert.equal(validatePassword(password), true);
  assert.equal(validatePassword("short"), false);
  assert.equal(validatePassword("line\nbreak-is-not-allowed"), false);
  assert.equal(validatePassword("x".repeat(129)), false);

  const salt = createPasswordSalt();
  assert.match(salt, /^[0-9a-f]{32}$/);
  const hash = await hashPassword(password, salt);
  assert.match(hash, /^[0-9a-f]{128}$/);
  assert.equal(await verifyPassword(password, salt, hash), true);
  assert.equal(await verifyPassword("incorrect-password", salt, hash), false);
  assert.equal(await verifyPassword(password, "invalid-salt", hash), false);
});

test("account and character input normalization uses explicit allowlists", () => {
  assert.equal(normalizeUsername(" Player_01 "), "player_01");
  assert.equal(normalizeUsername("Player-01"), "player-01");
  assert.equal(normalizeUsername("x"), null);
  assert.equal(normalizeUsername("bad user"), null);

  assert.equal(normalizeCharacterName("  星辰_01 "), "星辰_01");
  assert.equal(normalizeCharacterName("<script>"), null);
  assert.equal(normalizeJob("mage"), "mage");
  assert.equal(normalizeJob("admin"), null);
  assert.deepEqual(normalizeCharacterCreate({ name: "新旅人", job: "archer" }), {
    ok: true, value: { name: "新旅人", job: "archer" }
  });
  assert.equal(normalizeCharacterCreate({ name: "新旅人", job: "admin" }).ok, false);
});

test("character save JSON sanitizer rejects oversized, unsafe, and non-JSON values", () => {
  const safe = normalizeCharacterSave({ level: 1, inventory: [{ id: "slimeCore", quantity: 2 }], flags: [true, null] });
  assert.equal(safe.ok, true);
  assert.deepEqual(safe.value.inventory, [{ id: "slimeCore", quantity: 2 }]);

  assert.equal(normalizeCharacterSave(null).reason, "invalid_save_data");
  assert.equal(normalizeCharacterSave({ note: "x".repeat(5000) }).reason, "invalid_save_data");
  assert.equal(normalizeCharacterSave({ values: Array(513).fill(1) }).reason, "invalid_save_data");
  assert.equal(normalizeCharacterSave({ nested: { value: Number.NaN } }).reason, "invalid_save_data");

  const dangerous = JSON.parse('{"__proto__":{"polluted":true}}');
  assert.equal(normalizeCharacterSave(dangerous).reason, "invalid_save_data");
  assert.equal({}.polluted, undefined);

  let deep = {};
  let cursor = deep;
  for (let i = 0; i < 14; i++) {
    cursor.next = {};
    cursor = cursor.next;
  }
  assert.equal(normalizeCharacterSave(deep).reason, "invalid_save_data");

  const huge = { text: Array(20).fill("a".repeat(4000)) };
  assert.equal(normalizeCharacterSave(huge).reason, "save_too_large");
});
