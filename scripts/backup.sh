#!/usr/bin/env bash
# Backup the SQLite database (online backup API) and the photos directory.
# Retains 14 days of backups under ./data/backups.
# Photo directory backup instructions: scripts/backup.mjs copies ./data/photos
# to ./data/backups/photos-<timestamp> alongside the database backup.
# Run: ./scripts/backup.sh  (requires dependencies installed: npm ci)
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/backup.mjs "$@"
