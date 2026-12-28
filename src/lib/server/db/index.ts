import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const DEFAULT_ACTIVITIES: Array<{ slug: string; name: string; icon: string }> = [
	{ slug: 'hiking', name: 'Hiking', icon: 'mountain' },
	{ slug: 'fishing', name: 'Fishing', icon: 'fish' },
	{ slug: 'camping', name: 'Camping', icon: 'tent' },
	{ slug: 'wildlife-photography', name: 'Wildlife & Photography', icon: 'camera' },
	{ slug: 'playground', name: 'Playground', icon: 'ferris-wheel' },
	{ slug: 'swimming', name: 'Swimming', icon: 'waves-horizontal' },
	{ slug: 'day-trip', name: 'Day Trip', icon: 'car' },
	{ slug: 'dining', name: 'Dining', icon: 'utensils-crossed' },
	{ slug: 'winter-sports', name: 'Winter Sports', icon: 'snowflake' }
];

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT,
  latitude REAL,
  longitude REAL,
  drive_time_minutes INTEGER,
  drive_distance_miles REAL,
  kid_friendly_level INTEGER NOT NULL DEFAULT 3 CHECK (kid_friendly_level BETWEEN 1 AND 4),
  kid_notes TEXT,
  difficulty_level INTEGER NOT NULL DEFAULT 2 CHECK (difficulty_level BETWEEN 1 AND 4),
  has_restrooms INTEGER NOT NULL DEFAULT 0,
  has_water_wading INTEGER NOT NULL DEFAULT 0,
  has_shade INTEGER NOT NULL DEFAULT 0,
  has_cell_service INTEGER NOT NULL DEFAULT 0,
  seasonality TEXT NOT NULL DEFAULT '["spring","summer","fall","winter"]',
  winter_closure INTEGER NOT NULL DEFAULT 0,
  seasonal_notes TEXT,
  cost_level TEXT CHECK (cost_level IN ('free','low','moderate','high')),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  is_favorite INTEGER NOT NULL DEFAULT 0,
  external_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  icon TEXT,
  color TEXT
);
CREATE TABLE IF NOT EXISTS place_activities (
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  PRIMARY KEY (place_id, activity_id)
);
CREATE TABLE IF NOT EXISTS place_photos (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  filename TEXT UNIQUE NOT NULL,
  thumbnail_filename TEXT NOT NULL,
  caption TEXT,
  is_cover INTEGER NOT NULL DEFAULT 0,
  taken_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS visit_logs (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  visited_at TEXT NOT NULL,
  conditions TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_places_drive_time ON places(drive_time_minutes);
CREATE INDEX IF NOT EXISTS idx_places_kid ON places(kid_friendly_level);
CREATE INDEX IF NOT EXISTS idx_places_difficulty ON places(difficulty_level);
CREATE INDEX IF NOT EXISTS idx_places_winter_closure ON places(winter_closure);
CREATE INDEX IF NOT EXISTS idx_places_rating ON places(rating);
CREATE INDEX IF NOT EXISTS idx_places_favorite ON places(is_favorite);
CREATE INDEX IF NOT EXISTS idx_place_activities_activity ON place_activities(activity_id);
CREATE INDEX IF NOT EXISTS idx_place_photos_place ON place_photos(place_id);
CREATE INDEX IF NOT EXISTS idx_visit_logs_place ON visit_logs(place_id, visited_at);
`;

export function dbPath(): string {
	return resolve(process.env.FAT_DB_PATH ?? process.env.DB_PATH ?? './data/db/app.db');
}

export function photosDir(): string {
	return resolve(process.env.FAT_PHOTOS_DIR ?? process.env.PHOTOS_DIR ?? './data/photos');
}

export function backupsDir(): string {
	return resolve(process.env.FAT_BACKUPS_DIR ?? process.env.BACKUPS_DIR ?? './data/backups');
}

export function applyMigrations(db: Database.Database): void {
	db.pragma('journal_mode = WAL');
	db.pragma('foreign_keys = ON');
	db.pragma('synchronous = NORMAL');
	db.exec(SCHEMA_SQL);
}

export function seedActivities(db: Database.Database): void {
	const insert = db.prepare('INSERT OR IGNORE INTO activities (slug, name, icon) VALUES (?, ?, ?)');
	const backfillIcon = db.prepare('UPDATE activities SET icon = ? WHERE slug = ? AND icon IS NULL');
	const seed = db.transaction(() => {
		for (const activity of DEFAULT_ACTIVITIES) {
			insert.run(activity.slug, activity.name, activity.icon);
			backfillIcon.run(activity.icon, activity.slug);
		}
	});
	seed();
}

export function createDb(path: string): Database.Database {
	mkdirSync(dirname(path), { recursive: true });
	const db = new Database(path);
	applyMigrations(db);
	seedActivities(db);
	return db;
}

let cached: { path: string; db: Database.Database } | null = null;

export function getDb(): Database.Database {
	const path = dbPath();
	if (cached && cached.path === path) return cached.db;
	if (cached) cached.db.close();
	const db = createDb(path);
	cached = { path, db };
	return db;
}

export function closeDb(): void {
	if (cached) {
		cached.db.close();
		cached = null;
	}
}
