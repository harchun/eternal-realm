# Eternal Realm Account Service

This is the first server-side account and character metadata service for the game. It is separate from the GitHub Pages frontend and must be deployed to a Node.js host or Docker-capable server.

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
- `PATCH /api/v1/characters/:characterId` — body: `{ "name" }`
- `DELETE /api/v1/characters/:characterId` — archives the character

Account username: 3–24 ASCII lowercase letters, digits, underscores or hyphens (input is normalized to lowercase). Password: 12–128 UTF-8 bytes. Character name: 2–12 Unicode letters, digits or underscores. Each account may have up to four active characters.

Passwords are checked and hashed through the shared scrypt security module with a per-account random salt. Access tokens expire after 12 hours. Logging out increments the account token version and revokes all tokens issued before that point.

The server test suite covers the HTTP account/character flows, password hash verification, name/job allowlists and generic JSON save-payload sanitation. The generic save validator is not a save endpoint and does not make client-submitted progression trustworthy.

## Security boundary

This service stores account credentials and character identity metadata only. It does **not** yet accept client-submitted level, experience, gold, inventory, equipment, HP/MP, or combat results. Those values must move to server-authoritative game logic before cloud saves or competitive PvP are enabled. The browser-only game remains the current playable version until the client is explicitly integrated with a deployed API.
