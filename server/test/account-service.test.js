import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../src/app.js";

test("account auth, character ownership, limits, and revocation", async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), "eternal-realm-test-"));
  const app = createApp({
    dbPath: path.join(directory, "test.sqlite"),
    jwtSecret: "test-secret-at-least-thirty-two-bytes-long",
    allowedOrigins: ["https://game.example.test"]
  });
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const request = async (route, options = {}) => {
    const response = await fetch(base + route, {
      ...options,
      headers: { "content-type": "application/json", ...(options.headers || {}) }
    });
    return { response, body: response.status === 204 ? null : await response.json() };
  };

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    app.locals.db.close();
    rmSync(directory, { recursive: true, force: true });
  });

  const health = await request("/health");
  assert.equal(health.response.status, 200);
  assert.equal(health.body.ok, true);

  const registration = await request("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "adventurer_1", displayName: "冒險者", password: "correct-horse-battery" })
  });
  assert.equal(registration.response.status, 201);
  const tokenA = registration.body.token;
  assert.ok(tokenA);
  assert.equal(registration.body.user.username, "adventurer_1");

  const duplicate = await request("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "ADVENTURER_1", password: "correct-horse-battery" })
  });
  assert.equal(duplicate.response.status, 409, JSON.stringify(duplicate.body));

  const badPassword = await request("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "shortpass", password: "123456" })
  });
  assert.equal(badPassword.response.status, 400);

  const me = await request("/api/v1/me", { headers: { authorization: "Bearer " + tokenA } });
  assert.equal(me.response.status, 200);
  assert.equal(me.body.user.displayName, "冒險者");

  const createCharacter = (name, job = "knight", token = tokenA) => request("/api/v1/characters", {
    method: "POST",
    headers: { authorization: "Bearer " + token },
    body: JSON.stringify({ name, job })
  });

  const created = await createCharacter("晨星", "knight");
  assert.equal(created.response.status, 201);
  const characterId = created.body.character.id;
  assert.equal(created.body.character.level, 1);
  assert.equal(created.body.character.job, "knight");

  const renamed = await request("/api/v1/characters/" + characterId, {
    method: "PATCH",
    headers: { authorization: "Bearer " + tokenA },
    body: JSON.stringify({ name: "晨星II" })
  });
  assert.equal(renamed.response.status, 200);
  assert.equal(renamed.body.character.name, "晨星II");
  assert.equal(renamed.body.character.version, 2);

  const stateBeforeSave = await request("/api/v1/characters/" + characterId + "/state", {
    headers: { authorization: "Bearer " + tokenA }
  });
  assert.equal(stateBeforeSave.response.status, 200);
  assert.equal(stateBeforeSave.body.state.version, 2);
  assert.deepEqual(stateBeforeSave.body.state.saveData, {});

  const characterSave = {
    job: "knight",
    lv: 7,
    gold: 125,
    exp: 420,
    inventory: [{ id: "slimeCore", quantity: 3 }],
    equipment: { weapon: "rustySword", armor: null, accessory: null }
  };
  const savedState = await request("/api/v1/characters/" + characterId + "/state", {
    method: "PUT",
    headers: { authorization: "Bearer " + tokenA },
    body: JSON.stringify({ version: 2, saveData: characterSave })
  });
  assert.equal(savedState.response.status, 200);
  assert.equal(savedState.body.state.version, 3);
  assert.deepEqual(savedState.body.state.saveData, characterSave);

  const loadedState = await request("/api/v1/characters/" + characterId + "/state", {
    headers: { authorization: "Bearer " + tokenA }
  });
  assert.equal(loadedState.response.status, 200);
  assert.equal(loadedState.body.state.version, 3);
  assert.deepEqual(loadedState.body.state.saveData, characterSave);

  const staleSave = await request("/api/v1/characters/" + characterId + "/state", {
    method: "PUT",
    headers: { authorization: "Bearer " + tokenA },
    body: JSON.stringify({ version: 2, saveData: { ...characterSave, gold: 9999 } })
  });
  assert.equal(staleSave.response.status, 409);
  assert.equal(staleSave.body.error, "version_conflict");
  assert.equal(staleSave.body.currentVersion, 3);

  const stillLatest = await request("/api/v1/characters/" + characterId + "/state", {
    headers: { authorization: "Bearer " + tokenA }
  });
  assert.equal(stillLatest.body.state.saveData.gold, 125, "stale saves must not overwrite newer data");

  const invalidSave = await request("/api/v1/characters/" + characterId + "/state", {
    method: "PUT",
    headers: { authorization: "Bearer " + tokenA },
    body: JSON.stringify({ version: 3, saveData: { invalid: "x".repeat(5000) } })
  });
  assert.equal(invalidSave.response.status, 400);
  assert.equal(invalidSave.body.error, "invalid_save_data");

  const invalidVersion = await request("/api/v1/characters/" + characterId + "/state", {
    method: "PUT",
    headers: { authorization: "Bearer " + tokenA },
    body: JSON.stringify({ version: 0, saveData: characterSave })
  });
  assert.equal(invalidVersion.response.status, 400);
  assert.equal(invalidVersion.body.error, "invalid_save_version");

  const otherAccount = await request("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "adventurer_2", password: "correct-horse-battery-2" })
  });
  assert.equal(otherAccount.response.status, 201);
  const tokenB = otherAccount.body.token;
  const forbiddenRead = await request("/api/v1/characters/" + characterId, {
    headers: { authorization: "Bearer " + tokenB }
  });
  assert.equal(forbiddenRead.response.status, 404);
  const forbiddenState = await request("/api/v1/characters/" + characterId + "/state", {
    headers: { authorization: "Bearer " + tokenB }
  });
  assert.equal(forbiddenState.response.status, 404);

  const jobs = ["archer", "mage", "prince"];
  for (let i = 0; i < jobs.length; i++) {
    const result = await createCharacter("Hero" + (i + 1), jobs[i]);
    assert.equal(result.response.status, 201);
  }
  const overLimit = await createCharacter("Hero5");
  assert.equal(overLimit.response.status, 409);

  const login = await request("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ username: "ADVENTURER_1", password: "correct-horse-battery" })
  });
  assert.equal(login.response.status, 200);
  assert.ok(login.body.token);

  const deleted = await request("/api/v1/characters/" + characterId, {
    method: "DELETE",
    headers: { authorization: "Bearer " + tokenA }
  });
  assert.equal(deleted.response.status, 204);
  const archived = await request("/api/v1/characters/" + characterId, {
    headers: { authorization: "Bearer " + tokenA }
  });
  assert.equal(archived.response.status, 404);

  const logout = await request("/api/v1/auth/logout", {
    method: "POST",
    headers: { authorization: "Bearer " + tokenA }
  });
  assert.equal(logout.response.status, 204);
  const revoked = await request("/api/v1/me", { headers: { authorization: "Bearer " + tokenA } });
  assert.equal(revoked.response.status, 401);
});
