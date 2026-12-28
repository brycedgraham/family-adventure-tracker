# Family Adventure Tracker

Fast, single-curator, self-hosted, mobile-first PWA for cataloging favorite
local places and family/outdoor activities. Auth is handled externally by
Cloudflare Access — there is no login inside the app.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build && npm start
npm run check && npm test
curl http://localhost:3000/api/health   # {"status":"ok","db":"ok"}
```

Requires Node 24 LTS (user-space via nvm/fnm recommended).

## Docker

```bash
cp .env.example .env        # customize APP_PORT / ORIGIN if needed
docker compose up --build
# http://localhost:3100 (or http://localhost:${APP_PORT}) — persistent
# volumes: ./data/db, ./data/photos, ./data/backups
```

`APP_PORT` (default `3100`) is the host port; the container internal port
stays `3000`. Set `ORIGIN` in `.env` to the public Cloudflare Tunnel
hostname (e.g. `https://tracker.example.com`) so SvelteKit adapter-node
accepts requests behind the tunnel. Point `cloudflared` at
`http://localhost:${APP_PORT}` and protect the tunnel with Cloudflare
Access (Zero Trust).

## Backups

```bash
./scripts/backup.sh
```

Uses the SQLite online backup API plus a copy of the photos directory into
`./data/backups/`, retaining 14 days. A pre-import snapshot is also taken
automatically before any non-dry-run JSON import. Restore by copying the
`.db` snapshot over `./data/db/app.db` and photo files back into
`./data/photos/`.

## Data

SQLite at `./data/db/app.db` (WAL), WebP photos at `./data/photos`.
JSON export/import uses `schema_version: 1` and references photo filenames
only. See `docs/ARCHITECTURE.md`.
