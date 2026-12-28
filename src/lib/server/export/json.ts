import type Database from 'better-sqlite3';
import { listPlaces, DEFAULT_FILTERS } from '../places';
import type { Place } from '#lib/types/types.ts';

export function buildJsonExport(db: Database.Database, places?: Place[]) {
	const settingsRows = db.prepare('SELECT key, value FROM app_settings ORDER BY key').all() as Array<{ key: string; value: string }>;
	const activities = db.prepare('SELECT slug, name, icon, color FROM activities ORDER BY name').all();
	const list = places ?? listPlaces(db, DEFAULT_FILTERS);
	return {
		schema_version: 1 as const,
		exported_at: new Date().toISOString(),
		settings: Object.fromEntries(settingsRows.map((row) => [row.key, row.value])),
		activities,
		places: list.map((place) => ({
			id: place.id,
			name: place.name,
			description: place.description,
			address: place.address,
			latitude: place.latitude,
			longitude: place.longitude,
			drive_time_minutes: place.drive_time_minutes,
			drive_distance_miles: place.drive_distance_miles,
			kid_friendly_level: place.kid_friendly_level,
			kid_notes: place.kid_notes,
			difficulty_level: place.difficulty_level,
			has_restrooms: place.has_restrooms,
			has_water_wading: place.has_water_wading,
			has_shade: place.has_shade,
			has_cell_service: place.has_cell_service,
			seasonality: place.seasonality,
			winter_closure: place.winter_closure,
			seasonal_notes: place.seasonal_notes,
			cost_level: place.cost_level,
			rating: place.rating,
			is_favorite: place.is_favorite,
			external_url: place.external_url,
			created_at: place.created_at,
			updated_at: place.updated_at,
			activity_slugs: place.activities.map((a) => a.slug),
			photos: place.photos.map((photo) => ({
				id: photo.id,
				filename: photo.filename,
				thumbnail_filename: photo.thumbnail_filename,
				caption: photo.caption,
				is_cover: photo.is_cover,
				taken_at: photo.taken_at
			})),
			visit_logs: (
				db
					.prepare('SELECT id, visited_at, conditions, notes FROM visit_logs WHERE place_id = ? ORDER BY visited_at')
					.all(place.id) as Array<Record<string, unknown>>
			).map((visit) => ({
				id: String(visit.id),
				visited_at: String(visit.visited_at),
				conditions: (visit.conditions as string | null) ?? null,
				notes: (visit.notes as string | null) ?? null
			}))
		}))
	};
}
