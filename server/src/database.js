import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export function openDatabase(filename = process.env.DATABASE_PATH || "./data/game.sqlite") {
  if (filename !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
  const db = new Database(filename);
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  if (filename !== ":memory:") db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      token_version INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      job TEXT NOT NULL CHECK (job IN ('knight', 'archer', 'mage', 'prince')),
      level INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 99),
      state_version INTEGER NOT NULL DEFAULT 1,
      save_data TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      archived_at TEXT
    );

    CREATE UNIQUE INDEX IF NOT EXISTS characters_owner_name_active
      ON characters(owner_id, name COLLATE NOCASE)
      WHERE archived_at IS NULL;

    CREATE INDEX IF NOT EXISTS characters_owner_active
      ON characters(owner_id, archived_at, created_at);
  `);

  const characterColumns = db.pragma("table_info(characters)");
  if (!characterColumns.some((column) => column.name === "save_data")) {
    db.exec("ALTER TABLE characters ADD COLUMN save_data TEXT NOT NULL DEFAULT '{}'");
  }

  return db;
}
