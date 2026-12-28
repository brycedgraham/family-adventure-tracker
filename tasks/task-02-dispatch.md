[DISPATCH] TASK-02: Polish Pass — @lucide/svelte Icons, Svelte 5 Warning
Cleanup & Configurable Docker Port

1. CONTEXT & PRE-TASK HOUSEKEEPING
You are continuing work on Family Adventure Tracker
(git@github.com:brycedgraham/family-adventure-tracker.git,
branch main), building on top of TASK-01 commit 9bcb10e.

Before making changes:
1. Read AGENTS.md and check git status and git log -1.
2. Remember the frequent commit rule: make a separate, focused commit and
push to origin main after EACH deliverable below (3 commits total, not one
bundled commit at the end).
3. Keep the no-sudo policy in effect.
4. Consult the official Svelte 5 / SvelteKit LLM docs if needed:
https://svelte.dev/docs/svelte/llms.txt
https://svelte.dev/docs/kit/llms.txt

2. DELIVERABLE 1: MIGRATE TO @lucide/svelte & REPLACE EMOJI UI MARKERS
1. Remove the deprecated lucide-svelte package and install @lucide/svelte.
2. Update AGENTS.md so the tech stack section references @lucide/svelte
instead of lucide-svelte.
3. Create a clean icon mapping helper/component that maps activity icon
names (including all 9 seeded activities: Hiking, Fishing, Camping,
Wildlife & Photography, Playground, Swimming, Day Trip, Dining, Winter
Sports, plus a clean fallback icon) to @lucide/svelte components.
4. Replace emoji markers across the UI (place cards, activity badges,
amenity flags, difficulty/kid-friendliness indicators, filter drawer, map
popups, navigation, settings, and offline banner) with consistent
@lucide/svelte icons.
5. Keep the Activity tag manager icon selector working cleanly with the
supported @lucide/svelte icon names.
6. Run npm run check and npm test, then commit and push to origin main.

3. DELIVERABLE 2: RESOLVE ALL 37 state_referenced_locally WARNINGS
1. Audit all 37 state_referenced_locally warnings currently reported by npm
run check.
2. Fix them using idiomatic Svelte 5 runes ($derived for values derived
from props or load data, proper reactive syncing where edits follow prop
changes, or clean untrack/factory patterns only where one-time form
initialization is genuinely intended). Do not blindly suppress warnings
with ignore comments unless there is a true false positive, and explain any
remaining suppression if used.
3. Verify npm run check exits 0 with 0 errors AND 0 warnings.
4. Run npm test to verify no behavioral regressions, then commit and push
to origin main.

4. DELIVERABLE 3: CONFIGURABLE DOCKER HOST PORT VIA .env
1. Update docker-compose.yml so the host port mapping is configurable via
.env using ${APP_PORT:-3100}:3000 (defaulting to 3100 to avoid conflicting
with the existing service on host port 3000, while keeping the container
internal port at 3000).
2. Add support in docker-compose.yml for passing through ORIGIN (e.g.
${ORIGIN:-http://localhost:3100}) for SvelteKit adapter-node CSRF/origin
handling behind Cloudflare Tunnel.
3. Create a .env.example file at the repo root documenting APP_PORT=3100
and ORIGIN (with a brief comment explaining how to set ORIGIN to the
Cloudflare Tunnel hostname). Confirm .env remains git-ignored.
4. Update README.md with concise instructions on copying .env.example to
.env, customizing APP_PORT and ORIGIN, and pointing cloudflared to
http://localhost:${APP_PORT}.
5. Run docker compose build, start the container, verify GET
http://localhost:3100/api/health (or the configured APP_PORT) returns 200
OK with SQLite connectivity confirmed, and stop the container cleanly
afterward.
6. Commit and push to origin main.

5. FINAL ACCEPTANCE CRITERIA & REPORT
Before finishing:
1. Run npm run check and confirm 0 errors and 0 warnings.
2. Run npm run build and confirm a clean production build.
3. Run npm test and confirm 100% PASS (add or update tests for the icon
resolver and any adjusted components).
4. Confirm Docker build and /api/health check passed on the configured port.
5. Confirm git status is clean and all commits are pushed to origin main.
6. Email physeo.cyber@gmail.com with subject [family-adventure-tracker]
task-02-report including:
Start and end timestamps
List of Git commit hashes pushed to origin main
Summary of changes per deliverable
Exact npm run check (error and warning counts), npm run build, npm test,
and Docker healthcheck results
Any caveats or recommendations for next steps
