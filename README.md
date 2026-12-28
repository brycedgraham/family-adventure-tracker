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
docker compose up --build
# http://localhost:3000 — persistent volumes: ./data/db, ./data/photos, ./data/backups
```

Place the container behind your existing `cloudflared` tunnel; protect it
with Cloudflare Access (Zero Trust).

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
