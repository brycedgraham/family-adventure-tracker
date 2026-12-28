import { describe, expect, it, beforeAll, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDb } from '#lib/server/db/index.ts';
import { insertPlace } from '#lib/server/places.ts';
import { buildJsonExport } from '#lib/server/export/json.ts';
import { importPayload } from '#lib/server/export/import.ts';
import { buildGpx, buildKml, waypointDescription } from '#lib/server/export/waypoints.ts';
import type { ImportPayload } from '#lib/types/schemas.ts';

let dir: string | null = null;
beforeAll(() => {
	dir = mkdtempSync(join(tmpdir(), 'fat-export-'));
	process.env.FAT_PHOTOS_DIR = join(dir, 'photos');
	process.env.FAT_BACKUPS_DIR = join(dir, 'backups');
});
afterEach(() => {
	// Per-test DBs are created in subdirectories; remove them on next freshDb call.
});

function freshDb(label: string) {
	const path = join(dir!, `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
	return { db: createDb(path), path };
}

function seeded() {
	const { db, path } = freshDb('source');
	const { id } = insertPlace(db, {
		name: 'Export Lake',
		latitude: 47.1,
		longitude: -122.2,
		drive_time_minutes: 25,
		kid_friendly_level: 3,
		difficulty_level: 2,
		kid_notes: 'Easy beach',
		seasonal_notes: 'Floods in spring',
		activity_slugs: ['swimming']
	});
	db.prepare(
		`INSERT INTO place_photos (id, place_id, filename, thumbnail_filename) VALUES (?, ?, ?, ?)`
	).run('photo-1', id, 'export-lake.webp', 'export-lake-thumb.webp');
	db.prepare('INSERT INTO visit_logs (id, place_id, visited_at, conditions) VALUES (?, ?, ?, ?)').run(
		'visit-1',
		id,
		'2026-02-01',
		'Clear'
	);
	return { db, path, id };
}

describe('JSON export', () => {
	it('exports schema_version 1 with filenames only and nested visit logs', () => {
		const { db } = seeded();
		const payload = buildJsonExport(db);
		expect(payload.schema_version).toBe(1);
		expect(payload.places).toHaveLength(1);
		expect(payload.places[0].activity_slugs).toContain('swimming');
		expect(payload.places[0].photos[0].filename).toBe('export-lake.webp');
		expect(payload.places[0].visit_logs).toHaveLength(1);
		expect(JSON.stringify(payload)).not.toContain('data:image');
	});
});

describe('GPX / KML export', () => {
	it('emits waypoints with drive time, kid notes, seasonal notes, difficulty', () => {
		const { db } = seeded();
		const places = buildJsonExport(db).places as unknown as Parameters<typeof buildGpx>[0];
		const gpx = buildGpx(places);
		expect(gpx).toContain('<gpx version="1.1"');
		expect(gpx).toContain('lat="47.1"');
		expect(gpx).toContain('Drive time: 25 min');
		expect(gpx).toContain('Kid notes: Easy beach');
		expect(gpx).toContain('Seasonal notes: Floods in spring');
		expect(gpx).toContain('Difficulty: 2/4');
		const kml = buildKml(places);
		expect(kml).toContain('<Placemark>');
		expect(kml).toContain('<coordinates>-122.2,47.1,0</coordinates>');
		const description = waypointDescription(places[0]);
		expect(description).toContain('Drive time: 25 min');
	});
});

describe('JSON import', () => {
	it('dry-run counts additions without mutating, merge adds then reports unchanged', () => {
		const { db: sourceDb } = seeded();
		const payload = buildJsonExport(sourceDb) as ImportPayload;
		const { db: targetDb, path } = freshDb('target');
		const dry = importPayload(targetDb, payload, 'dry-run', path);
		expect(dry.added_places).toBe(1);
		expect(dry.warnings.some((w) => w.includes('export-lake.webp'))).toBe(true);
		expect(targetDb.prepare('SELECT COUNT(*) AS n FROM places').get()).toEqual({ n: 0 });
		const merged = importPayload(targetDb, payload, 'merge', path);
		expect(merged.added_places).toBe(1);
		expect(merged.snapshot_path).not.toBeNull();
		const again = importPayload(targetDb, payload, 'merge', path);
		expect(again.unchanged_places).toBe(1);
	});

	it('replace clears existing places before importing', () => {
		const { db: sourceDb } = seeded();
		const payload = buildJsonExport(sourceDb) as ImportPayload;
		const { db: targetDb, path } = freshDb('replace-target');
		insertPlace(targetDb, { name: 'Stale Place' });
		const result = importPayload(targetDb, payload, 'replace', path);
		expect(result.added_places).toBe(1);
		expect(targetDb.prepare('SELECT COUNT(*) AS n FROM places').get()).toEqual({ n: 1 });
	});
});
