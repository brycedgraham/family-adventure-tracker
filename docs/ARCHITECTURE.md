# Family Adventure Tracker — Architecture (v2)

Single-curator, self-hosted, mobile-first PWA. Auth is external
(Cloudflare Access / Tunnel); the app has no login, accounts, or sessions.

## Stack

- SvelteKit 3 + Svelte 5 runes + TypeScript strict, `@sveltejs/adapter-node`
- Tailwind CSS 4, `@lucide/svelte`
- SQLite via `better-sqlite3`, initialized with:
  `PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;`
- `zod` for every API payload and JSON import; `sharp` + `exifr` for photos;
  Leaflet with OpenStreetMap / OpenTopoMap tiles (no API keys); `vitest`.

## Distance model

Manual `drive_time_minutes` (plus optional `drive_distance_miles`) is the
primary filter/sort metric. No Haversine sorting. `latitude`/`longitude`
serve map pins, EXIF auto-fill, and GPX/KML exports.

## Schema (6 tables)

`places`, `activities`, `place_activities`, `place_photos`, `visit_logs`,
`app_settings`. `kid_friendly_level` 1–4 (default 3), `difficulty_level`
1–4 (default 2). Amenity booleans stored as 0/1:
`has_restrooms`, `has_water_wading`, `has_shade`, `has_cell_service`.
`seasonality` is a JSON array; `winter_closure` + `seasonal_notes` carry
seasonal state. Default activities are seeded on first DB creation:
Hiking, Fishing, Camping, Wildlife & Photography, Playground, Swimming,
Day Trip, Dining, Winter Sports. Indexes cover drive time, kid level,
difficulty, winter closure, rating, favorite, and all foreign keys.

## Server layout

- `src/lib/server/db/` — connection, pragmas, schema, seed.
- `src/lib/server/places.ts` — hydrate/filter/sort/CRUD helpers;
  filter parsing lives in shared `src/lib/filters.ts` (URL query params).
- `src/lib/server/maps/parse.ts` — Google Maps URL parser + server-side
  redirect resolver for `maps.app.goo.gl`.
- `src/lib/server/media/process.ts` — `sharp` WebP (1600px + 400px thumb)
  and `exifr` GPS/date extraction.
- `src/lib/server/export/` — JSON v1, GPX 1.1, KML, transactional import.

## API

`GET /api/health`, `GET|POST /api/places`, `GET|PATCH|DELETE
/api/places/[id]`, `GET|POST /api/places/[id]/photos`,
`PATCH|DELETE /api/places/[id]/photos/[photoId]`,
`GET|POST /api/places/[id]/visits`, `PATCH|DELETE
/api/places/[id]/visits/[visitId]`, `GET|POST /api/activities`,
`PATCH|DELETE /api/activities/[id]`, `POST /api/parse-maps-link`,
`POST /api/photos/inspect`, `GET /api/export/json|gpx|kml`,
`POST /api/import?mode=dry-run|merge|replace`, `GET|PUT /api/settings`,
`GET /photos/[filename]`.

## JSON contract (`schema_version: 1`)

Settings record, activities by slug, places with nested photos
(**filenames only, never base64**) and nested visit logs. Import validates
with Zod, runs in one transaction, snapshots the DB before mutating
(`./data/backups/pre-import-*.db`), and reports missing photo files as
non-fatal warnings. `dry-run` rolls back.

## Exports & offline

GPX/KML reuse the Places UI filter query params and embed drive time,
kid notes, seasonal notes, and difficulty in waypoint descriptions.
The service worker (`static/sw.js`) precaches the shell, caches
`/api/places` network-first and `/photos/*` cache-first for read-only
offline browsing; the layout shows an Offline Mode banner.

## Storage & deployment

`./data/db` (SQLite) and `./data/photos` (WebP) are bind-mounted Docker
volumes. One container behind `cloudflared` + Cloudflare Access.
Backups: `./scripts/backup.sh` (SQLite online backup + photo copy,
14-day retention).
