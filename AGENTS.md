# AGENTS.md — Family Adventure Tracker Engineering Contract

This document defines the permanent rules, architecture boundaries, tooling references, and workflow expectations for all coding agent tasks on **Family Adventure Tracker** (`git@github.com:brycedgraham/family-adventure-tracker.git`).

---

## 1. Project Overview & Goals
- **Purpose:** A fast, single-curator, self-hosted, mobile-first web application (PWA) for cataloging favorite local places and family/outdoor activities, with instant filtering and sorting by manual drive time, activity types, kid-friendliness, difficulty/accessibility, amenities, and seasonality (including winter closures).
- **Repository:** `git@github.com:brycedgraham/family-adventure-tracker.git` (default branch: `main`).
- **Deployment Target:** Single Docker container behind an existing `cloudflared` Cloudflare Tunnel and Cloudflare Access (Zero Trust).
- **Single-Curator Model:** Auth is handled externally by Cloudflare Access. Do **not** build user accounts, login screens, session tables, or password auth inside the app.

---

## 2. Tech Stack & Coding Standards
- **Framework:** SvelteKit (latest stable) with **Svelte 5** and TypeScript (strict mode).
  - **Use Svelte 5 Runes exclusively** (`$state`, `$derived`, `$effect`, `$props`, `$bindable`). Do **not** use legacy Svelte 4 patterns (`export let`, `$:` reactive statements, `createEventDispatcher`).
- **Styling & Icons:** Tailwind CSS + `@lucide/svelte`.
- **Adapter:** `@sveltejs/adapter-node` for self-hosted Docker deployment.
- **Database:** SQLite via `better-sqlite3` (with Drizzle ORM or clean SQL migration files).
  - Always initialize SQLite with:
    ```sql
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA synchronous = NORMAL;
    ```
- **Validation:** `zod` for all API request payloads and JSON import validation.
- **Media & EXIF:** `sharp` (resize to ~1600px display WebP and ~400px thumbnail WebP) + `exifr` (extract GPS latitude/longitude and capture timestamp).
- **Maps:** Leaflet or MapLibre GL JS with free OpenStreetMap / OpenTopoMap tiles (zero paid API keys).
- **Testing:** `vitest` for unit/API/DB tests and `svelte-check` for TypeScript/Svelte static verification.

---

## 3. Official Svelte 5 & SvelteKit Documentation (LLM-Ready)
Svelte 5 runes and SvelteKit 2 APIs differ significantly from older training data. When unsure about syntax, routing, load functions, form actions, or `adapter-node`, consult the official plaintext LLM docs:
- **Docs Index:** `https://svelte.dev/llms.txt`
- **Svelte 5 Docs:** `https://svelte.dev/docs/svelte/llms.txt` (compact: `https://svelte.dev/docs/svelte/llms-small.txt`)
- **SvelteKit Docs:** `https://svelte.dev/docs/kit/llms.txt` (compact: `https://svelte.dev/docs/kit/llms-small.txt`)
- **Full Combined Reference:** `https://svelte.dev/llms-full.txt`

Do not guess or fall back to Svelte 4 idioms when the official docs are available.

---

## 4. Permissions, Blockers & `sudo` Policy
- **NEVER run `sudo` or modify system-level packages/configs without explicit approval.**
- If you hit a blocker—such as missing system packages (e.g., `build-essential`, `python3`, `sqlite3`, `libvips` for native `better-sqlite3`/`sharp` builds), missing Docker permissions, SSH key/GitHub push issues, or missing Node/system tools—**stop and ask Bryce** (via email report or terminal prompt) detailing:
  1. What failed and the exact error message.
  2. The exact command or package install needed (including whether `sudo` is required).
  3. Any non-privileged workaround, if one exists.
- Prefer project-local or user-space tooling (`npm`, `nvm`, Docker containers) over global system installs whenever possible.

---

## 5. Architecture & Data Rules
1. **Distance Metric:** Use manual `drive_time_minutes` (and optional `drive_distance_miles`) as the primary distance filter and sort metric. Do **not** implement straight-line Haversine sorting. Keep `latitude` and `longitude` for map pins, EXIF auto-fill, and GPX/KML waypoint exports.
2. **Core Schema (6 Tables):** `places`, `activities`, `place_activities`, `place_photos`, `visit_logs`, and `app_settings`.
   - `kid_friendly_level`: `1` (Not Recommended) to `4` (Stroller / Toddler Accessible).
   - `difficulty_level`: `1` (Accessible / Paved) to `4` (Strenuous / Backcountry).
   - Amenity boolean flags: `has_restrooms`, `has_water_wading`, `has_shade`, `has_cell_service` (dog-friendly intentionally omitted).
   - Seasonality: `seasonality` JSON array + `winter_closure` boolean + `seasonal_notes` text.
3. **Photo Storage & Portability:**
   - Store database files in `./data/db` and processed WebP photos in `./data/photos` (bind-mounted in Docker).
   - Never store base64 image blobs in SQLite or JSON exports.
   - JSON exports (`schema_version: 1`) reference photo filenames only. JSON imports must validate with `zod`, support `dry-run` preview, run in a single SQLite transaction, create a pre-import DB snapshot, and treat missing photo files on disk as non-fatal warnings.
4. **Priority Intake Workflows:**
   - Server-side Google Maps share-link resolver (following `maps.app.goo.gl` redirects to extract coordinates and place name).
   - Photo upload with `exifr` GPS/date auto-fill and `sharp` WebP conversion.
   - Interactive map pin-drop fallback for unmarked trailheads.
5. **Offline & Field Exports:**
   - Filter-synced GPX 1.1 (`<wpt>`) and KML export endpoints embedding drive time, kid notes, seasonal notes, and difficulty.
   - PWA Service Worker caching the app shell, latest places + visit-log JSON payload, and cover thumbnails for read-only offline use.

---

## 6. Recommended Directory Structure
```text
src/
  lib/
    server/
      db/          # SQLite connection, WAL pragmas, migrations, query helpers
      media/       # sharp WebP pipeline + exifr GPS extraction
      maps/        # Google Maps share-link redirect resolver & coord parser
      export/      # JSON (v1), GPX 1.1, and KML generators + Zod import validator
    components/    # Reusable Svelte 5 UI components (PlaceCard, FilterDrawer, MapView, etc.)
    types/         # Shared TypeScript interfaces & Zod schemas
  routes/
    api/           # REST endpoints (/api/health, /api/places, /api/activities, /api/photos, /api/export/*, /api/import)
    places/        # Place detail, visit log, add/edit views
    settings/      # Activity tag manager, import/export UI
tests/             # Vitest unit & API integration tests
docs/              # Architecture plan (ARCHITECTURE.md) and task reports
data/              # Git-ignored runtime volumes (db/, photos/, backups/)
```

---

## 7. Git Workflow, Verification & Reporting Contract
- **Commit & Push Often:**
  - Remote origin: `git@github.com:brycedgraham/family-adventure-tracker.git` on branch `main`.
  - Make small, focused commits with clear messages after each logical milestone (e.g., repo scaffold, DB schema & migrations, CRUD API, Google Maps parser, EXIF/WebP pipeline, test suite) and **push to `origin main` frequently** rather than waiting until the end of the task.
  - Ensure `data/`, `.env`, `node_modules/`, `.svelte-kit/`, `build/`, and `*.db*` are in `.gitignore` and never committed.
- **Verification Before Marking Any Task Complete:**
  1. Run `npm run check` (`svelte-check`) and confirm **0 errors**.
  2. Run `npm run build` and confirm a clean production build.
  3. Run `npm test` (`vitest run`) and confirm **100% PASS**.
  4. Verify the server boots cleanly and `/api/health` returns `200 OK` with SQLite connectivity confirmed.
  5. Confirm `git status` is clean and all commits are pushed to `origin main`.
- **Task Completion Report:**
  - Email `physeo.cyber@gmail.com` with subject `[family-adventure-tracker] task-XX-report` containing:
    - Start and end timestamps
    - Node, npm, and Docker versions detected
    - Git commit hashes pushed to `origin main`
    - Summary of files created or modified
    - Exact `check`, `build`, and `test` results
    - Any blockers, `sudo`/package requests, or recommendations for the next task
