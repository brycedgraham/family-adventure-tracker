import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import type Database from 'better-sqlite3';
import type { ImportPayload } from '#lib/types/schemas.ts';
import { insertPlaceWithId } from '../places';
import { photosDir, backupsDir } from '../db';

export type ImportMode = 'dry-run' | 'merge' | 'replace';

export interface ImportResult {
	mode: ImportMode;
	added_places: number;
	updated_places: number;
	unchanged_places: number;
	added_activities: number;
	updated_activities: number;
	unchanged_activities: number;
	warnings: string[];
	snapshot_path: string | null;
}

export function importPayload(
	db: Database.Database,
	payload: ImportPayload,
	mode: ImportMode,
	sourceDbPath?: string
): ImportResult {
	const warnings: string[] = [];
	for (const place of payload.places) {
		for (const photo of place.photos) {
			for (const filename of [photo.filename, photo.thumbnail_filename]) {
				if (!existsSync(join(photosDir(), basename(filename)))) {
					warnings.push(`Missing photo file: ${filename} for place ${place.id}`);
				}
			}
		}
	}

	let snapshotPath: string | null = null;
	if (mode !== 'dry-run' && sourceDbPath) {
		db.pragma('wal_checkpoint(TRUNCATE)');
		mkdirSync(backupsDir(), { recursive: true });
		snapshotPath = join(backupsDir(), `pre-import-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
		copyFileSync(sourceDbPath, snapshotPath);
	}

	const result: ImportResult = {
		mode,
		added_places: 0,
		updated_places: 0,
		unchanged_places: 0,
		added_activities: 0,
		updated_activities: 0,
		unchanged_activities: 0,
		warnings,
		snapshot_path: snapshotPath
	};

	const apply = () => {
		if (mode === 'replace') {
			db.prepare('DELETE FROM places').run();
			db.prepare('DELETE FROM activities').run();
			for (const activity of payload.activities) {
				db.prepare('INSERT INTO activities (slug, name, icon, color) VALUES (?, ?, ?, ?)').run(
					activity.slug,
					activity.name,
					activity.icon ?? null,
					activity.color ?? null
				);
				result.added_activities++;
			}
			for (const place of payload.places) {
				insertPlaceWithId(db, place, place.id, place.created_at ?? undefined, place.updated_at ?? undefined);
				insertPhotosAndVisits(db, place.id, place);
				result.added_places++;
			}
		} else {
			for (const activity of payload.activities) {
				const existing = db.prepare('SELECT * FROM activities WHERE slug = ?').get(activity.slug) as
					| Record<string, unknown>
					| undefined;
				if (!existing) {
					db.prepare('INSERT INTO activities (slug, name, icon, color) VALUES (?, ?, ?, ?)').run(
						activity.slug,
						activity.name,
						activity.icon ?? null,
						activity.color ?? null
					);
					result.added_activities++;
				} else if (
					existing.name !== activity.name ||
					(existing.icon as string | null) !== (activity.icon ?? null) ||
					(existing.color as string | null) !== (activity.color ?? null)
				) {
					db.prepare('UPDATE activities SET name = ?, icon = ?, color = ? WHERE slug = ?').run(
						activity.name,
						activity.icon ?? null,
						activity.color ?? null,
						activity.slug
					);
					result.updated_activities++;
				} else {
					result.unchanged_activities++;
				}
			}
			for (const place of payload.places) {
				const existing = db.prepare('SELECT * FROM places WHERE id = ?').get(place.id) as
					| Record<string, unknown>
					| undefined;
				if (!existing) {
					insertPlaceWithId(db, place, place.id, place.created_at ?? undefined, place.updated_at ?? undefined);
					insertPhotosAndVisits(db, place.id, place);
					result.added_places++;
				} else {
					const differs =
						existing.name !== place.name ||
						(existing.description as string | null) !== (place.description ?? null) ||
						(existing.address as string | null) !== (place.address ?? null) ||
						(existing.latitude as number | null) !== (place.latitude ?? null) ||
						(existing.longitude as number | null) !== (place.longitude ?? null) ||
						(existing.drive_time_minutes as number | null) !== (place.drive_time_minutes ?? null) ||
						(existing.kid_friendly_level as number) !== place.kid_friendly_level ||
						(existing.difficulty_level as number) !== place.difficulty_level;
					if (differs) {
						db.prepare('DELETE FROM places WHERE id = ?').run(place.id);
						insertPlaceWithId(db, place, place.id, place.created_at ?? undefined, place.updated_at ?? undefined);
						insertPhotosAndVisits(db, place.id, place);
						result.updated_places++;
					} else {
						result.unchanged_places++;
					}
				}
			}
		}
		const upsertSetting = db.prepare(
			'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
		);
		for (const [key, value] of Object.entries(payload.settings)) upsertSetting.run(key, value);
	};

	db.exec('BEGIN');
	try {
		apply();
		if (mode === 'dry-run') {
			db.exec('ROLLBACK');
			result.snapshot_path = null;
		} else {
			db.exec('COMMIT');
		}
	} catch (error) {
		try {
			db.exec('ROLLBACK');
		} catch {
			// Transaction already ended.
		}
		throw error;
	}
	return result;
}

function insertPhotosAndVisits(db: Database.Database, placeId: string, place: ImportPayload['places'][number]) {
	for (const photo of place.photos) {
		db.prepare(
			`INSERT OR IGNORE INTO place_photos (id, place_id, filename, thumbnail_filename, caption, is_cover, taken_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?)`
		).run(photo.id, placeId, photo.filename, photo.thumbnail_filename, photo.caption ?? null, photo.is_cover ? 1 : 0, photo.taken_at ?? null);
	}
	for (const visit of place.visit_logs) {
		db.prepare(
			`INSERT OR IGNORE INTO visit_logs (id, place_id, visited_at, conditions, notes) VALUES (?, ?, ?, ?, ?)`
		).run(visit.id, placeId, visit.visited_at, visit.conditions ?? null, visit.notes ?? null);
	}
}
