[DISPATCH] TASK-01: Family Adventure Tracker — Full MVP Implementation
(Phases 1 to 4)

1. CONTEXT, TOOLCHAIN APPROVAL & HOUSEKEEPING
You are the implementing engineer for Family Adventure Tracker, a fast,
single-curator, self-hosted, mobile-first SvelteKit + SQLite PWA for
cataloging favorite local places and family/outdoor activities.

Repository Remote: git@github.com:brycedgraham/family-adventure-tracker.git
(branch: main)

Pre-task setup and rules:
1. Read AGENTS.md at the repository root completely. You may delete the
duplicate tasks/AGENTS-2.md file if still present.
2. APPROVED USER-SPACE NODE INSTALL: You are approved to install Node.js
LTS (Node 24 LTS or latest stable LTS) and npm in user-space using nvm or
fnm (no sudo). Add it to your shell PATH and verify node and npm versions
before scaffolding.
3. PERMISSIONS & SUDO RULE: Never run sudo or modify system-level packages
without explicit approval. Prefer prebuilt Node-API binaries for
better-sqlite3 and sharp. If you hit a genuine blocker requiring sudo or
system packages (e.g., build-essential, python3, sqlite3, libvips, Docker
socket permissions, or GitHub SSH push failure), stop and email
physeo.cyber@gmail.com with the exact error and command needed.
4. OFFICIAL SVELTE 5 / SVELTEKIT DOCS: Use Svelte 5 runes exclusively
($state, $derived, $effect, $props, $bindable). Do not use legacy Svelte 4
syntax. Consult the official plaintext LLM docs whenever needed:
https://svelte.dev/llms.txt
https://svelte.dev/docs/svelte/llms.txt
https://svelte.dev/docs/kit/llms.txt
5. AUTONOMOUS EXECUTION & FREQUENT PUSHES: This dispatch covers the full
MVP (Phases 1 through 4) in one autonomous run to minimize email
back-and-forth. Work through each milestone below in order, run
checks/tests at each step, make small focused Git commits, and push to
origin main frequently after every milestone.
6. SINGLE-CURATOR MODEL: Auth is handled externally by Cloudflare Access.
Do not build user accounts, login pages, or session tables.
7. DISTANCE MODEL: Manual drive_time_minutes (plus optional
drive_distance_miles) is the primary distance metric. Do not implement
straight-line Haversine sorting. Store latitude and longitude for maps,
EXIF auto-fill, and GPX/KML waypoint exports.

2. MILESTONE 1: REPO SCAFFOLD, SQLITE SCHEMA & DOCKER
1. Create a proper .gitignore excluding node_modules/, build/,
.svelte-kit/, data/, .env, and *.db* files.
2. Scaffold a SvelteKit (latest stable, Svelte 5, TypeScript strict mode)
project with @sveltejs/adapter-node, Tailwind CSS, lucide-svelte, zod,
better-sqlite3, sharp, exifr, leaflet (or maplibre-gl), and vitest.
3. Configure SQLite in src/lib/server/db/ with:
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA synchronous = NORMAL;
4. Implement SQL migrations for all 6 tables:
places: id (TEXT PK UUID), name (TEXT NOT NULL), description, address,
latitude (REAL), longitude (REAL), drive_time_minutes (INTEGER),
drive_distance_miles (REAL), kid_friendly_level (INTEGER 1 to 4, default
3), kid_notes, difficulty_level (INTEGER 1 to 4, default 2), has_restrooms
(0/1), has_water_wading (0/1), has_shade (0/1), has_cell_service (0/1),
seasonality (TEXT JSON array defaulting to all four seasons),
winter_closure (0/1), seasonal_notes, cost_level (free/low/moderate/high),
rating (1 to 5), is_favorite (0/1), external_url, created_at, updated_at.
activities: id (INTEGER PK AUTOINCREMENT), slug (TEXT UNIQUE NOT NULL),
name (TEXT NOT NULL), icon, color. Seed default tags: Hiking, Fishing,
Camping, Wildlife & Photography, Playground, Swimming, Day Trip, Dining,
Winter Sports.
place_activities: place_id (FK ON DELETE CASCADE), activity_id (FK ON
DELETE CASCADE), composite PK.
place_photos: id (TEXT PK), place_id (FK ON DELETE CASCADE), filename (TEXT
UNIQUE NOT NULL), thumbnail_filename (TEXT NOT NULL), caption, is_cover
(0/1), taken_at, created_at.
visit_logs: id (TEXT PK), place_id (FK ON DELETE CASCADE), visited_at (TEXT
NOT NULL), conditions, notes, created_at.
app_settings: key (TEXT PK), value (TEXT NOT NULL).
Add indexes on drive_time_minutes, kid_friendly_level, difficulty_level,
winter_closure, rating, is_favorite, place_activities(activity_id),
place_photos(place_id), and visit_logs(place_id, visited_at).
5. Build GET /api/health verifying SQLite connectivity.
6. Create production Dockerfile and docker-compose.yml mounting persistent
host volumes ./data/db:/app/data/db and ./data/photos:/app/data/photos.
7. Write docs/ARCHITECTURE.md documenting the finalized v2 architecture,
schema, JSON contract, and phased roadmap.
8. Commit and push to origin main.

3. MILESTONE 2: CORE CRUD & PRIORITY INTAKE WORKFLOWS
1. Build Zod-validated REST API endpoints and mobile-first UI views for
creating, viewing, editing, and deleting Places and Activity tags
(including tag management in Settings).
2. Google Maps Share Link Parser: Build POST /api/parse-maps-link to
resolve shortened maps.app.goo.gl redirects server-side and parse standard
Google Maps URLs to extract latitude, longitude, and place name into the
Add/Edit Place form.
3. Photo Upload & EXIF Auto-Fill: Build photo upload handling (POST
/api/places/[id]/photos, photo serving route from ./data/photos, cover
photo selection, and deletion, plus an EXIF inspect helper for new unsaved
places). Use exifr to extract GPS coordinates and capture date (offering
one-tap coordinate auto-fill) and sharp to write resized WebP display
images (~1600px) and thumbnails (~400px) to ./data/photos. Store filenames
only in SQLite.
4. Map Pin-Drop Fallback: Include an interactive Leaflet/MapLibre pin-drop
picker inside the Add/Edit Place form for unmapped trailheads and
backcountry spots.
5. Commit and push to origin main.

4. MILESTONE 3: MULTI-FACET FILTERING, SORTING & VISIT LOG
1. Build a responsive Filter Drawer / Bar on the main Places view
supporting:
Max drive time slider (drive_time_minutes)
Multi-select activity pills with Any / All match toggle
Minimum kid-friendliness level (1 to 4)
Maximum difficulty/accessibility rating (1 to 4)
Amenity checkboxes (restrooms, water/wading, shade, cell service)
Season selector (spring, summer, fall, winter)
Hide Winter Closures quick toggle
Cost level filter and full-text search across name, description, notes, and
seasonal_notes
2. Implement sorting by: Drive Time (shortest first), Rating, Recently
Added, and Least Recently Visited (computed from visit_logs).
3. Persist all active filter and sort parameters in URL query parameters so
filtered views are bookmarkable.
4. Build the Visit Log & Conditions Journal on each place detail page
(create, edit, delete entries with visited_at date, conditions, and notes)
and display a Last Visited badge and latest condition snippet on place
cards.
5. Commit and push to origin main.

5. MILESTONE 4: JSON IMPORT/EXPORT, GPX/KML WAYPOINTS & BACKUPS
1. JSON Export: Implement GET /api/export/json returning a formatted,
versioned payload (schema_version: 1) containing settings, activities, and
places (referencing activities by slug, nested photos with filenames only
and no base64 blobs, and nested visit_logs).
2. JSON Import: Implement Zod-validated POST /api/import?mode=dry-run
(returning counts of additions, updates, unchanged items, and any non-fatal
missing-photo warnings) and transactional POST /api/import?mode=merge and
mode=replace. Automatically create a pre-import SQLite backup snapshot
before mutating data. Expose Import/Export controls cleanly in Settings.
3. GPX & KML Waypoint Export: Implement GET /api/export/gpx (GPX 1.1 wpt
format) and GET /api/export/kml accepting the exact same filter query
parameters as the Places UI. Embed drive time, kid notes, seasonal notes,
and difficulty inside each waypoint description. Add one-tap Export GPX and
Export KML buttons to the filtered UI.
4. Backup Script: Add scripts/backup.sh using SQLite online backup with
14-day retention and photo directory backup instructions, documented in
README.md.
5. Commit and push to origin main.

6. MILESTONE 5: INTERACTIVE MAP VIEW, PWA OFFLINE READ MODE & DOCKER
VERIFICATION
1. Filter-Synced Map View: Add a List / Map toggle on the main page powered
by Leaflet or MapLibre GL JS with OpenStreetMap and OpenTopoMap layer
switching (zero API keys). Sync map pins with active filters, render popup
cards with cover thumbnail, drive time, kid/difficulty badges, seasonal
warnings, and one-tap deep links to Google Maps and Apple Maps.
2. PWA & Offline Read Mode: Add manifest.webmanifest, SVG/PNG app icons,
and a Service Worker that caches the app shell, the latest places +
visit-logs JSON snapshot, and cover thumbnails for reliable read-only
browsing when out of cell reception. Display a subtle Offline Mode
(Read-Only) banner when navigator.onLine is false.
3. Docker Verification: Build the Docker image (docker compose build),
start the container, verify GET /api/health returns 200 OK inside Docker
with persistent volumes working, and stop the container cleanly afterward.
4. Commit and push to origin main.

7. AUTOMATED TESTS & FINAL ACCEPTANCE CRITERIA
Create comprehensive Vitest tests under tests/ covering:
1. SQLite migrations, WAL mode, foreign key cascade deletes, and default
activity seeding.
2. Places, Activities, and Visit Logs CRUD API routes + Zod validation.
3. Multi-facet filtering (drive time, Any/All activities, kid-friendly,
difficulty, amenities, winter closures) and sorting (including Least
Recently Visited).
4. Google Maps URL coordinate extraction across common formats.
5. Photo WebP processing (sharp) and EXIF helper (exifr).
6. JSON export/import (dry-run, merge, replace, missing-photo warning
handling) and GPX 1.1 / KML waypoint export output.

Before finishing:
1. Run npm run check (svelte-check) and confirm 0 errors.
2. Run npm run build and confirm a clean production build.
3. Run npm test (vitest run) and confirm 100% PASS.
4. Confirm Docker image builds cleanly and GET /api/health returns 200 OK.
5. Confirm git status is clean and all commits are pushed to origin main at
git@github.com:brycedgraham/family-adventure-tracker.git.
6. Email physeo.cyber@gmail.com with subject [family-adventure-tracker]
task-01-report including:
Start and end timestamps
Node, npm, and Docker versions detected
List of Git commit hashes pushed to origin main
Summary of deliverables implemented
Exact npm run check, npm run build, npm test, and Docker healthcheck results
Any caveats, Cloudflare Tunnel setup notes, or follow-up recommendations
