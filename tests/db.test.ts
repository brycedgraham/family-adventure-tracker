import { describe, expect, it, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDb } from '#lib/server/db/index.ts';
import { insertPlace } from '#lib/server/places.ts';

let dir: string | null = null;
afterEach(() => {
	if (dir) rmSync(dir, { recursive: true, force: true });
	dir = null;
});

function freshDb() {
	dir = mkdtempSync(join(tmpdir(), 'fat-db-'));
	return createDb(join(dir, 'app.db'));
}

describe('SQLite migrations and seeding', () => {
	it('enables WAL, foreign keys, and seeds default activities', () => {
		const db = freshDb();
		expect(db.pragma('journal_mode', { simple: true })).toBe('wal');
		expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
		const activities = db.prepare('SELECT slug FROM activities ORDER BY slug').all() as Array<{ slug: string }>;
		expect(activities.map((a) => a.slug)).toEqual([
			'camping',
			'dining',
			'fishing',
			'hiking',
			'playground',
			'swimming',
			'wildlife-photography',
			'winter-sports',
			'day-trip'
		].sort());
	});

	it('creates all six tables and indexes', () => {
		const db = freshDb();
		const tables = db
			.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
			.all()
			.map((row) => (row as { name: string }).name);
		for (const table of ['activities', 'app_settings', 'place_activities', 'place_photos', 'places', 'visit_logs']) {
			expect(tables).toContain(table);
		}
		const indexes = db
			.prepare("SELECT name FROM sqlite_master WHERE type = 'index'")
			.all()
			.map((row) => (row as { name: string }).name);
		expect(indexes).toContain('idx_places_drive_time');
		expect(indexes).toContain('idx_visit_logs_place');
	});

	it('cascades place deletion to place_activities', () => {
		const db = freshDb();
		const { id } = insertPlace(db, { name: 'Cascade Lake', activity_slugs: ['hiking'] });
		expect(db.prepare('SELECT COUNT(*) AS n FROM place_activities WHERE place_id = ?').get(id)).toEqual({ n: 1 });
		db.prepare('DELETE FROM places WHERE id = ?').run(id);
		expect(db.prepare('SELECT COUNT(*) AS n FROM place_activities WHERE place_id = ?').get(id)).toEqual({ n: 0 });
	});
});
