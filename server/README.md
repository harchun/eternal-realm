# Eternal Realm Account Service

This is the server-side account, character metadata, and versioned cloud-save service for the game. It is separate from the GitHub Pages frontend and must be deployed to a Node.js host or Docker-capable server.

## Requirements

- Node.js 22 or newer, or Docker.
- A persistent writable data volume.
- A unique random `JWT_SECRET` with at least 32 bytes.
- HTTPS at the public reverse proxy.
- `ALLOWED_ORIGINS` set to the exact game origin. Do not use a wildcard in production.

## Docker deployment

From this directory, create a `.env` file based on `.env.example`. Replace `JWT_SECRET` with a generated secret and keep it private. Then run:

```sh
docker compose up -d --build
docker compose logs -f
```

The API listens on port 8080. Put it behind an HTTPS reverse proxy and expose only the proxy publicly. Keep the Docker volume `eternal_realm_data`; it contains the SQLite database. Back it up before upgrades.

## API v1

- `GET /health`
- `POST /api/v1/auth/register` — body: `{ "username", "displayName", "password" }`
- `POST /api/v1/auth/login` — body: `{ "username", "password" }`
- `GET /api/v1/me` — Bearer token required
- `POST /api/v1/auth/logout` — revokes all current account tokens
- `GET /api/v1/characters`
- `POST /api/v1/characters` — body: `{ "name", "job" }`
- `GET /api/v1/characters/:characterId`
- `GET /api/v1/characters/:characterId/state` — returns the saved game state and current version
- `PUT /api/v1/characters/:characterId/state` — body: `{ "version", "saveData" }`; saves only when the supplied version is current
- `PATCH /api/v1/characters/:characterId` — body: `{ "name" }`
- `DELETE /api/v1/characters/:characterId` — archives the character

Account username: 3–24 ASCII letters, digits or underscores (input is normalized to lowercase). Password: 12–128 UTF-8 bytes. Character name: 2–12 Unicode letters, digits or underscores. Each account may have up to four active characters.

Passwords are checked and hashed through the shared scrypt security module with a per-account random salt. Access tokens expire after 12 hours. Logging out increments the account token version and revokes all tokens issued before that point.

The server test suite covers account registration/login/logout, character ownership and limits, password hashing, save-data sanitation, cloud save/load, and concurrent-write conflicts. Character state is limited to 64 KB of JSON data and is updated using `state_version` optimistic locking. A stale write returns `409 version_conflict` with `currentVersion`; clients must fetch the newest state and resolve the conflict rather than blindly retrying an older snapshot.

## Security boundary

Cloud saves currently store a sanitized client-provided snapshot. The API validates ownership, JSON shape, payload size, and write version, but it does **not** yet authoritatively calculate level, experience, gold, inventory, equipment, HP/MP, or combat results. A modified client can still submit manipulated progression data. Do not use this save endpoint as an anti-cheat boundary or for competitive PvP until game progression and combat are moved to server-authoritative services. The browser-only game still uses localStorage: the frontend has not yet been switched to a deployed API. No public API host or production secret is configured by this repository.
