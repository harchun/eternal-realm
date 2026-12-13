const DEFAULT_TOKEN_KEY = "eternal_realm_api_token";

export class AccountApiError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = "AccountApiError";
    this.code = code;
    this.status = status;
  }
}

export function createAccountApi({
  baseUrl = globalThis.ETERNAL_REALM_API_BASE_URL || "",
  fetchImpl = globalThis.fetch,
  storage,
  tokenKey = DEFAULT_TOKEN_KEY
} = {}) {
  const origin = String(baseUrl || "").trim().replace(/\/+$/, "");
  let tokenStorage = storage;
  if (tokenStorage === undefined) {
    try {
      tokenStorage = globalThis.sessionStorage;
    } catch {
      tokenStorage = null;
    }
  }
  let memoryToken = "";

  function readToken() {
    try {
      return tokenStorage?.getItem(tokenKey) || memoryToken;
    } catch {
      return memoryToken;
    }
  }

  function writeToken(token) {
    memoryToken = token;
    try {
      tokenStorage?.setItem(tokenKey, token);
    } catch {
      // Keep the token in memory when browser storage is unavailable.
    }
  }

  function clearToken() {
    memoryToken = "";
    try {
      tokenStorage?.removeItem(tokenKey);
    } catch {
      // The in-memory token is still cleared.
    }
  }

  async function request(path, { method = "GET", body, authenticated = true } = {}) {
    if (!origin) throw new AccountApiError("api_not_configured");
    if (typeof fetchImpl !== "function") throw new AccountApiError("fetch_unavailable");
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (authenticated) {
      const token = readToken();
      if (token) headers.Authorization = "Bearer " + token;
    }

    let response;
    try {
      response = await fetchImpl(origin + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
        credentials: "omit"
      });
    } catch {
      throw new AccountApiError("network_error");
    }

    if (response.status === 204) {
      if (!response.ok) throw new AccountApiError("http_error", response.status);
      return null;
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      if (response.ok) throw new AccountApiError("invalid_server_response", response.status);
    }
    if (!response.ok) {
      throw new AccountApiError(
        typeof payload?.error === "string" ? payload.error : "http_error",
        response.status
      );
    }
    return payload;
  }

  function acceptSession(result) {
    if (!result || typeof result.token !== "string" || !result.user?.id) {
      throw new AccountApiError("invalid_server_response");
    }
    writeToken(result.token);
    return result;
  }

  return Object.freeze({
    isConfigured: Boolean(origin),
    hasSession: () => Boolean(readToken()),
    register: async (input) => acceptSession(await request("/api/v1/auth/register", {
      method: "POST", body: input, authenticated: false
    })),
    login: async (input) => acceptSession(await request("/api/v1/auth/login", {
      method: "POST", body: input, authenticated: false
    })),
    me: () => request("/api/v1/me"),
    logout: async () => {
      try {
        return await request("/api/v1/auth/logout", { method: "POST" });
      } finally {
        clearToken();
      }
    },
    listCharacters: () => request("/api/v1/characters"),
    createCharacter: (input) => request("/api/v1/characters", { method: "POST", body: input }),
    renameCharacter: (characterId, name) => request(
      "/api/v1/characters/" + encodeURIComponent(characterId),
      { method: "PATCH", body: { name } }
    ),
    archiveCharacter: (characterId) => request(
      "/api/v1/characters/" + encodeURIComponent(characterId),
      { method: "DELETE" }
    ),
    getCharacterState: (characterId) => request(
      "/api/v1/characters/" + encodeURIComponent(characterId) + "/state"
    ),
    saveCharacterState: (characterId, version, saveData) => request(
      "/api/v1/characters/" + encodeURIComponent(characterId) + "/state",
      { method: "PUT", body: { version, saveData } }
    )
  });
}
