import { describe, expect, it, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type Database from 'better-sqlite3';
import { createDb } from '#lib/server/db/index.ts';
import { insertPlace, listPlaces } from '#lib/server/places.ts';
import { parseFilters } from '#lib/filters.ts';

let dir: string | null = null;
afterEach(() => {
	if (dir) rmSync(dir, { recursive: true, force: true });
	dir = null;
});

function seed() {
	dir = mkdtempSync(join(tmpdir(), 'fat-filter-'));
	const db = createDb(join(dir, 'app.db'));
	const a = insertPlace(db, { name: 'Near Playground', drive_time_minutes: 10, kid_friendly_level: 4, difficulty_level: 1, rating: 5, winter_closure: false, activity_slugs: ['hiking', 'playground'] });
	const b = insertPlace(db, { name: 'Far Lake', drive_time_minutes: 60, kid_friendly_level: 2, difficulty_level: 4, rating: 3, winter_closure: true, activity_slugs: ['fishing'] });
	const c = insertPlace(db, { name: 'Mid Trail', drive_time_minutes: 30, kid_friendly_level: 3, difficulty_level: 2, rating: 4, activity_slugs: ['hiking'] });
	db.prepare('INSERT INTO visit_logs (id, place_id, visited_at) VALUES (?, ?, ?)').run('v-a', a.id, '2026-01-01');
	db.prepare('INSERT INTO visit_logs (id, place_id, visited_at) VALUES (?, ?, ?)').run('v-b', b.id, '2026-12-01');
	return { db, a, b, c };
}

const names = (db: Database.Database, query: string) =>
	listPlaces(db, parseFilters(new URLSearchParams(query))).map((p) => p.name);

describe('multi-facet filtering', () => {
	it('filters by max drive time and sorts by drive time', () => {
		const { db } = seed();
		expect(names(db, 'max_drive_time=30')).toEqual(['Near Playground', 'Mid Trail']);
	});
	it('matches activities with Any and All', () => {
		const { db } = seed();
		expect(names(db, 'activity=hiking&activity=playground&activity_match=any').sort()).toEqual(['Mid Trail', 'Near Playground']);
		expect(names(db, 'activity=hiking&activity=playground&activity_match=all')).toEqual(['Near Playground']);
	});
	it('filters kid-friendliness, difficulty, winter closures, and search', () => {
		const { db } = seed();
		expect(names(db, 'min_kid_friendly=4')).toEqual(['Near Playground']);
		expect(names(db, 'max_difficulty=2').sort()).toEqual(['Mid Trail', 'Near Playground']);
		expect(names(db, 'hide_winter_closures=1').sort()).toEqual(['Mid Trail', 'Near Playground']);
		expect(names(db, 'q=lake')).toEqual(['Far Lake']);
	});
	it('sorts by rating and least recently visited', () => {
		const { db } = seed();
		expect(names(db, 'sort=rating')).toEqual(['Near Playground', 'Mid Trail', 'Far Lake']);
		expect(names(db, 'sort=least_recently_visited')).toEqual(['Mid Trail', 'Near Playground', 'Far Lake']);
	});
});
