import express from "express";
import helmet from "helmet";
import cors from "cors";
import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { openDatabase } from "./database.js";
import { createPasswordSalt, hashPassword, verifyPassword, validatePassword } from "./security.js";
import { normalizeUsername, normalizeCharacterName, normalizeCharacterCreate, normalizeCharacterSave } from "./validation.js";

const TOKEN_TTL_SECONDS = 12 * 60 * 60;

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    createdAt: row.created_at
  };
}

function signToken(user, secret, nowSeconds) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    sub: user.id,
    ver: user.token_version,
    iat: nowSeconds,
    exp: nowSeconds + TOKEN_TTL_SECONDS,
    jti: randomUUID()
  })).toString("base64url");
  const unsigned = header + "." + payload;
  const signature = createHmac("sha256", secret).update(unsigned).digest("base64url");
  return unsigned + "." + signature;
}

function readToken(token, secret, nowSeconds) {
  if (typeof token !== "string" || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const unsigned = parts[0] + "." + parts[1];
  const expected = createHmac("sha256", secret).update(unsigned).digest();
  let supplied;
  try {
    supplied = Buffer.from(parts[2], "base64url");
  } catch {
    return null;
  }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;
    if (typeof payload.sub !== "string" || !Number.isInteger(payload.ver)) return null;
    if (!Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp)) return null;
    if (payload.iat > nowSeconds + 60 || payload.exp <= nowSeconds || payload.exp - payload.iat > TOKEN_TTL_SECONDS) return null;
    return payload;
  } catch {
    return null;
  }
}

function makeRateLimiter({ windowMs, max, now }) {
  const buckets = new Map();
  return (req, res, next) => {
    const time = now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    let bucket = buckets.get(key);
    if (!bucket || time - bucket.startedAt >= windowMs) {
      bucket = { startedAt: time, count: 0 };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (buckets.size > 5000) {
      for (const [ip, value] of buckets) {
        if (time - value.startedAt >= windowMs) buckets.delete(ip);
      }
    }
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - bucket.count)));
    if (bucket.count > max) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((windowMs - (time - bucket.startedAt)) / 1000))));
      return res.status(429).json({ error: "rate_limited" });
    }
    next();
  };
}

function validateAccountInput(body) {
  const username = normalizeUsername(body?.username);
  const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : (username || "");
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username) return { error: "invalid_username" };
  if (displayName.length < 1 || displayName.length > 32 || /[\\u0000-\\u001f\\u007f]/.test(displayName)) {
    return { error: "invalid_display_name" };
  }
  if (!validatePassword(password)) return { error: "invalid_password" };
  return { value: { username, displayName, password } };
}

function validateCharacterInput(body) {
  const result = normalizeCharacterCreate(body);
  if (!result.ok) return { error: "invalid_character_name_or_job" };
  return { value: result.value };
}

export function createApp({
  dbPath = process.env.DATABASE_PATH || "./data/game.sqlite",
  jwtSecret = process.env.JWT_SECRET,
  allowedOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean),
  now = () => Date.now()
} = {}) {
  if (typeof jwtSecret !== "string" || Buffer.byteLength(jwtSecret) < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes");
  }

  const db = openDatabase(dbPath);
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("origin_not_allowed"));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
    maxAge: 600
  }));
  app.use(express.json({ limit: "80kb", strict: true }));

  const registerLimit = makeRateLimiter({ windowMs: 15 * 60 * 1000, max: 5, now });
  const loginLimit = makeRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, now });

  function authenticate(req, res, next) {
    const authorization = req.get("authorization") || "";
    const match = /^Bearer ([A-Za-z0-9_.-]+)$/.exec(authorization);
    if (!match) return res.status(401).json({ error: "authentication_required" });
    const claims = readToken(match[1], jwtSecret, Math.floor(now() / 1000));
    if (!claims) return res.status(401).json({ error: "invalid_or_expired_token" });
    const user = db.prepare("SELECT id, username, display_name, token_version, created_at FROM users WHERE id = ?").get(claims.sub);
    if (!user || user.token_version !== claims.ver) return res.status(401).json({ error: "invalid_or_revoked_token" });
    req.user = user;
    next();
  }

  app.get("/health", (req, res) => res.json({ ok: true, service: "eternal-realm-account-service", version: 1 }));

  app.post("/api/v1/auth/register", registerLimit, async (req, res, next) => {
    try {
      const parsed = validateAccountInput(req.body);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      const { username, displayName, password } = parsed.value;
      const id = randomUUID();
      const salt = createPasswordSalt();
      const passwordHash = await hashPassword(password, salt);
      const createdAt = new Date(now()).toISOString();
      try {
        db.prepare(`
          INSERT INTO users (id, username, display_name, password_hash, password_salt, token_version, created_at)
          VALUES (?, ?, ?, ?, ?, 0, ?)
        `).run(id, username, displayName, passwordHash, salt, createdAt);
      } catch (error) {
        if (String(error?.code || "").startsWith("SQLITE_CONSTRAINT")) {
          return res.status(409).json({ error: "username_unavailable" });
        }
        throw error;
      }
      const user = db.prepare("SELECT id, username, display_name, token_version, created_at FROM users WHERE id = ?").get(id);
      const token = signToken(user, jwtSecret, Math.floor(now() / 1000));
      return res.status(201).json({ user: publicUser(user), token, tokenType: "Bearer", expiresIn: TOKEN_TTL_SECONDS });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/auth/login", loginLimit, async (req, res, next) => {
    try {
      const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      if (!normalizeUsername(username) || Buffer.byteLength(password) > PASSWORD_MAX_BYTES) {
        return res.status(401).json({ error: "invalid_credentials" });
      }
      const user = db.prepare("SELECT id, username, display_name, password_hash, password_salt, token_version, created_at FROM users WHERE username = ?").get(username);
      if (!user) return res.status(401).json({ error: "invalid_credentials" });
      if (!await verifyPassword(password, user.password_salt, user.password_hash)) return res.status(401).json({ error: "invalid_credentials" });
      const token = signToken(user, jwtSecret, Math.floor(now() / 1000));
      return res.json({ user: publicUser(user), token, tokenType: "Bearer", expiresIn: TOKEN_TTL_SECONDS });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/v1/me", authenticate, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  app.post("/api/v1/auth/logout", authenticate, (req, res) => {
    db.prepare("UPDATE users SET token_version = token_version + 1 WHERE id = ?").run(req.user.id);
    res.status(204).end();
  });

  app.get("/api/v1/characters", authenticate, (req, res) => {
    const rows = db.prepare(`
      SELECT id, name, job, level, state_version, created_at, updated_at
      FROM characters WHERE owner_id = ? AND archived_at IS NULL
      ORDER BY created_at ASC
    `).all(req.user.id);
    res.json({ characters: rows.map((row) => ({
      id: row.id, name: row.name, job: row.job, level: row.level,
      version: row.state_version, createdAt: row.created_at, updatedAt: row.updated_at
    })) });
  });

  app.post("/api/v1/characters", authenticate, (req, res) => {
    const parsed = validateCharacterInput(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const count = db.prepare("SELECT COUNT(*) AS count FROM characters WHERE owner_id = ? AND archived_at IS NULL").get(req.user.id).count;
    if (count >= 4) return res.status(409).json({ error: "character_limit_reached" });
    const id = randomUUID();
    const timestamp = new Date(now()).toISOString();
    try {
      db.prepare(`
        INSERT INTO characters (id, owner_id, name, job, level, state_version, created_at, updated_at)
        VALUES (?, ?, ?, ?, 1, 1, ?, ?)
      `).run(id, req.user.id, parsed.value.name, parsed.value.job, timestamp, timestamp);
    } catch (error) {
      if (String(error?.code || "").startsWith("SQLITE_CONSTRAINT")) {
        return res.status(409).json({ error: "character_name_unavailable" });
      }
      throw error;
    }
    const character = db.prepare(`
      SELECT id, name, job, level, state_version, created_at, updated_at
      FROM characters WHERE id = ? AND owner_id = ?
    `).get(id, req.user.id);
    res.status(201).json({ character: {
      id: character.id, name: character.name, job: character.job, level: character.level,
      version: character.state_version, createdAt: character.created_at, updatedAt: character.updated_at
    } });
  });

  app.get("/api/v1/characters/:characterId/state", authenticate, (req, res) => {
    const row = db.prepare(`
      SELECT id, state_version, save_data
      FROM characters
      WHERE id = ? AND owner_id = ? AND archived_at IS NULL
    `).get(req.params.characterId, req.user.id);
    if (!row) return res.status(404).json({ error: "character_not_found" });
    let saveData;
    try {
      saveData = JSON.parse(row.save_data || "{}");
    } catch {
      return res.status(500).json({ error: "save_data_corrupt" });
    }
    return res.json({
      state: {
        characterId: row.id,
        version: row.state_version,
        saveData
      }
    });
  });

  app.put("/api/v1/characters/:characterId/state", authenticate, (req, res) => {
    const expectedVersion = req.body?.version;
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) {
      return res.status(400).json({ error: "invalid_save_version" });
    }
    const parsed = normalizeCharacterSave(req.body?.saveData);
    if (!parsed.ok) return res.status(400).json({ error: parsed.reason });
    const saveData = parsed.value;
    const savedLevel = saveData.lv;
    if (savedLevel !== undefined && (!Number.isInteger(savedLevel) || savedLevel < 1 || savedLevel > 99)) {
      return res.status(400).json({ error: "invalid_saved_level" });
    }
    const timestamp = new Date(now()).toISOString();
    const serialized = JSON.stringify(saveData);
    const result = db.prepare(`
      UPDATE characters
      SET save_data = ?,
          level = CASE WHEN ? IS NULL THEN level ELSE ? END,
          state_version = state_version + 1,
          updated_at = ?
      WHERE id = ? AND owner_id = ? AND archived_at IS NULL AND state_version = ?
    `).run(
      serialized,
      savedLevel === undefined ? null : savedLevel,
      savedLevel === undefined ? null : savedLevel,
      timestamp,
      req.params.characterId,
      req.user.id,
      expectedVersion
    );
    if (!result.changes) {
      const current = db.prepare(`
        SELECT state_version FROM characters
        WHERE id = ? AND owner_id = ? AND archived_at IS NULL
      `).get(req.params.characterId, req.user.id);
      if (!current) return res.status(404).json({ error: "character_not_found" });
      return res.status(409).json({
        error: "version_conflict",
        currentVersion: current.state_version
      });
    }
    return res.json({
      state: {
        characterId: req.params.characterId,
        version: expectedVersion + 1,
        saveData
      }
    });
  });

  app.get("/api/v1/characters/:characterId", authenticate, (req, res) => {
    const row = db.prepare(`
      SELECT id, name, job, level, state_version, created_at, updated_at
      FROM characters WHERE id = ? AND owner_id = ? AND archived_at IS NULL
    `).get(req.params.characterId, req.user.id);
    if (!row) return res.status(404).json({ error: "character_not_found" });
    res.json({ character: {
      id: row.id, name: row.name, job: row.job, level: row.level,
      version: row.state_version, createdAt: row.created_at, updatedAt: row.updated_at
    } });
  });

  app.patch("/api/v1/characters/:characterId", authenticate, (req, res) => {
    const name = normalizeCharacterName(req.body?.name);
    if (!name) return res.status(400).json({ error: "invalid_character_name" });
    const timestamp = new Date(now()).toISOString();
    try {
      const result = db.prepare(`
        UPDATE characters
        SET name = ?, state_version = state_version + 1, updated_at = ?
        WHERE id = ? AND owner_id = ? AND archived_at IS NULL
      `).run(name, timestamp, req.params.characterId, req.user.id);
      if (!result.changes) return res.status(404).json({ error: "character_not_found" });
    } catch (error) {
      if (String(error?.code || "").startsWith("SQLITE_CONSTRAINT")) {
        return res.status(409).json({ error: "character_name_unavailable" });
      }
      throw error;
    }
    const row = db.prepare(`
      SELECT id, name, job, level, state_version, created_at, updated_at
      FROM characters WHERE id = ? AND owner_id = ? AND archived_at IS NULL
    `).get(req.params.characterId, req.user.id);
    res.json({ character: {
      id: row.id, name: row.name, job: row.job, level: row.level,
      version: row.state_version, createdAt: row.created_at, updatedAt: row.updated_at
    } });
  });

  app.delete("/api/v1/characters/:characterId", authenticate, (req, res) => {
    const timestamp = new Date(now()).toISOString();
    const result = db.prepare(`
      UPDATE characters SET archived_at = ?, updated_at = ?, state_version = state_version + 1
      WHERE id = ? AND owner_id = ? AND archived_at IS NULL
    `).run(timestamp, timestamp, req.params.characterId, req.user.id);
    if (!result.changes) return res.status(404).json({ error: "character_not_found" });
    res.status(204).end();
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error?.type === "entity.parse.failed") return res.status(400).json({ error: "invalid_json" });
    if (error?.message === "origin_not_allowed") return res.status(403).json({ error: "origin_not_allowed" });
    return res.status(500).json({ error: "internal_error" });
  });

  app.locals.db = db;
  return app;
}
