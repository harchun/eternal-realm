import test from "node:test";
import assert from "node:assert/strict";
import { createAccountApi, AccountApiError } from "../src/network/AccountApi.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body
  };
}

test("browser account adapter authenticates, stores session token, and clears it on logout", async () => {
  const storage = memoryStorage();
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith("/api/v1/auth/login")) {
      return jsonResponse({ token: "signed-token", user: { id: "user-1" } });
    }
    if (url.endsWith("/api/v1/me")) {
      return jsonResponse({ user: { id: "user-1" } });
    }
    if (url.endsWith("/api/v1/characters")) {
      return jsonResponse({ characters: [] });
    }
    if (url.endsWith("/api/v1/auth/logout")) {
      return { ok: true, status: 204, json: async () => null };
    }
    return jsonResponse({ error: "not_found" }, 404);
  };

  const api = createAccountApi({ baseUrl: "https://api.example.test/", fetchImpl, storage });
  assert.equal(api.isConfigured, true);
  assert.equal(api.hasSession(), false);

  const login = await api.login({ username: "hero_1", password: "correct-horse-battery" });
  assert.equal(login.user.id, "user-1");
  assert.equal(storage.getItem("eternal_realm_api_token"), "signed-token");
  assert.equal(calls[0].options.credentials, "omit");
  assert.equal(calls[0].options.headers.Authorization, undefined);

  await api.me();
  assert.equal(calls[1].options.headers.Authorization, "Bearer signed-token");

  await api.listCharacters();
  assert.equal(calls[2].url, "https://api.example.test/api/v1/characters");

  await api.logout();
  assert.equal(api.hasSession(), false);
  assert.equal(storage.getItem("eternal_realm_api_token"), null);
  assert.equal(calls[3].options.headers.Authorization, "Bearer signed-token");
});

test("browser account adapter validates server responses and encodes character identifiers", async () => {
  const storage = memoryStorage();
  const calls = [];
  const api = createAccountApi({
    baseUrl: "https://api.example.test",
    storage,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return jsonResponse({ character: { id: "c-1" } });
    }
  });

  await assert.rejects(() => api.login({ username: "hero_1", password: "test" }), (error) => {
    assert.ok(error instanceof AccountApiError);
    assert.equal(error.code, "invalid_server_response");
    return true;
  });

  storage.setItem("eternal_realm_api_token", "signed-token");
  await api.renameCharacter("id/with slash", "新名字");
  assert.equal(calls[1].url, "https://api.example.test/api/v1/characters/id%2Fwith%20slash");
  assert.equal(calls[1].options.headers.Authorization, "Bearer signed-token");
});

test("browser account adapter reports unavailable or failed services and clears token after logout failure", async () => {
  const storage = memoryStorage();
  const unconfigured = createAccountApi({ storage, fetchImpl: async () => { throw new Error("should not run"); } });
  await assert.rejects(() => unconfigured.login({}), (error) => error.code === "api_not_configured");

  const offline = createAccountApi({
    baseUrl: "https://api.example.test",
    storage,
    fetchImpl: async () => { throw new Error("offline"); }
  });
  storage.setItem("eternal_realm_api_token", "old-token");
  await assert.rejects(() => offline.me(), (error) => error.code === "network_error");
  await assert.rejects(() => offline.logout(), (error) => error.code === "network_error");
  assert.equal(offline.hasSession(), false);
});


test("browser account adapter loads and saves versioned character state", async () => {
  const storage = memoryStorage();
  storage.setItem("eternal_realm_api_token", "signed-token");
  const calls = [];
  const saved = {
    job: "knight",
    lv: 7,
    gold: 125,
    inventory: [{ id: "slimeCore", quantity: 3 }]
  };
  const api = createAccountApi({
    baseUrl: "https://api.example.test",
    storage,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      if (options.method === "GET") {
        return jsonResponse({ state: { characterId: "character-1", version: 4, saveData: saved } });
      }
      return jsonResponse({ state: { characterId: "character-1", version: 5, saveData: saved } });
    }
  });

  const loaded = await api.getCharacterState("character/id");
  assert.equal(loaded.state.version, 4);
  assert.deepEqual(loaded.state.saveData, saved);
  assert.equal(calls[0].url, "https://api.example.test/api/v1/characters/character%2Fid/state");
  assert.equal(calls[0].options.headers.Authorization, "Bearer signed-token");

  const written = await api.saveCharacterState("character/id", 4, saved);
  assert.equal(written.state.version, 5);
  assert.equal(calls[1].options.method, "PUT");
  assert.deepEqual(JSON.parse(calls[1].options.body), { version: 4, saveData: saved });
});

test("browser account adapter exposes optimistic cloud-save conflicts", async () => {
  const storage = memoryStorage();
  storage.setItem("eternal_realm_api_token", "signed-token");
  const api = createAccountApi({
    baseUrl: "https://api.example.test",
    storage,
    fetchImpl: async () => jsonResponse({ error: "version_conflict", currentVersion: 9 }, 409)
  });
  await assert.rejects(() => api.saveCharacterState("character-1", 8, { gold: 1 }), (error) => {
    assert.ok(error instanceof AccountApiError);
    assert.equal(error.code, "version_conflict");
    assert.equal(error.status, 409);
    return true;
  });
});
