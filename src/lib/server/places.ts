import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { Place, PlaceFilters, PlacePhoto, Season } from '#lib/types/types.ts';
import { DEFAULT_FILTERS, parseFilters, filtersToSearchParams } from '#lib/filters.ts';
export { DEFAULT_FILTERS, parseFilters, filtersToSearchParams };
import type { PlaceCreateInput, PlaceInsertInput } from '#lib/types/schemas.ts';

type Row = Record<string, unknown>;

function asBool(v: unknown): boolean {
	return v === 1 || v === true;
}

function asNumber(v: unknown): number | null {
	return typeof v === 'number' ? v : v == null ? null : Number(v);
}

function parseSeasonality(raw: unknown): Season[] {
	if (typeof raw !== 'string') return ['spring', 'summer', 'fall', 'winter'];
	try {
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed)) {
			return parsed.filter((s): s is Season =>
				['spring', 'summer', 'fall', 'winter'].includes(s)
			);
		}
	} catch {
		// fall through to default
	}
	return ['spring', 'summer', 'fall', 'winter'];
}

export function hydratePlace(db: Database.Database, row: Row): Place {
	const id = String(row.id);
	const activities = db
		.prepare(
			`SELECT a.id, a.slug, a.name, a.icon, a.color
			 FROM place_activities pa JOIN activities a ON a.id = pa.activity_id
			 WHERE pa.place_id = ? ORDER BY a.name`
		)
		.all(id) as Array<Record<string, unknown>>;
	const photoRows = db
		.prepare('SELECT * FROM place_photos WHERE place_id = ? ORDER BY created_at')
		.all(id) as Array<Record<string, unknown>>;
	const lastVisit = db
		.prepare('SELECT visited_at, conditions FROM visit_logs WHERE place_id = ? ORDER BY visited_at DESC, created_at DESC LIMIT 1')
		.get(id) as { visited_at: string; conditions: string | null } | undefined;
	return {
		id,
		name: String(row.name),
		description: (row.description as string | null) ?? null,
		address: (row.address as string | null) ?? null,
		latitude: asNumber(row.latitude),
		longitude: asNumber(row.longitude),
		drive_time_minutes: asNumber(row.drive_time_minutes),
		drive_distance_miles: asNumber(row.drive_distance_miles),
		kid_friendly_level: Number(row.kid_friendly_level ?? 3),
		kid_notes: (row.kid_notes as string | null) ?? null,
		difficulty_level: Number(row.difficulty_level ?? 2),
		has_restrooms: asBool(row.has_restrooms),
		has_water_wading: asBool(row.has_water_wading),
		has_shade: asBool(row.has_shade),
		has_cell_service: asBool(row.has_cell_service),
		seasonality: parseSeasonality(row.seasonality),
		winter_closure: asBool(row.winter_closure),
		seasonal_notes: (row.seasonal_notes as string | null) ?? null,
		cost_level: (row.cost_level as Place['cost_level']) ?? null,
		rating: asNumber(row.rating),
		is_favorite: asBool(row.is_favorite),
		external_url: (row.external_url as string | null) ?? null,
		created_at: String(row.created_at ?? ''),
		updated_at: String(row.updated_at ?? ''),
		activities: activities.map((a) => ({
			id: Number(a.id),
			slug: String(a.slug),
			name: String(a.name),
			icon: (a.icon as string | null) ?? null,
			color: (a.color as string | null) ?? null
		})),
		photos: photoRows.map((p) => ({
			id: String(p.id),
			place_id: String(p.place_id),
			filename: String(p.filename),
			thumbnail_filename: String(p.thumbnail_filename),
			caption: (p.caption as string | null) ?? null,
			is_cover: asBool(p.is_cover),
			taken_at: (p.taken_at as string | null) ?? null,
			created_at: String(p.created_at ?? '')
		})) satisfies PlacePhoto[],
		last_visited_at: lastVisit?.visited_at ?? null,
		last_visit_conditions: lastVisit?.conditions ?? null
	};
}

export function getPlace(db: Database.Database, id: string): Place | null {
	const row = db.prepare('SELECT * FROM places WHERE id = ?').get(id) as Row | undefined;
	return row ? hydratePlace(db, row) : null;
}

function boolInt(v: boolean | undefined): number {
	return v ? 1 : 0;
}

function emptyToNull(v: string | null | undefined): string | null {
	return v ? v : null;
}

export function insertPlaceWithId(
	db: Database.Database,
	input: PlaceInsertInput,
	id: string,
	createdAt?: string,
	updatedAt?: string
): { id: string; unknownSlugs: string[] } {
	const known = new Map(
		(db.prepare('SELECT id, slug FROM activities').all() as Array<{ id: number; slug: string }>).map(
			(a) => [a.slug, a.id] as const
		)
	);
	const unknownSlugs = (input.activity_slugs ?? []).filter((slug) => !known.has(slug));
	const now = createdAt ?? new Date().toISOString();
	db.prepare(
		`INSERT INTO places
		 (id, name, description, address, latitude, longitude, drive_time_minutes, drive_distance_miles,
		  kid_friendly_level, kid_notes, difficulty_level, has_restrooms, has_water_wading, has_shade,
		  has_cell_service, seasonality, winter_closure, seasonal_notes, cost_level, rating, is_favorite,
		  external_url, created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	).run(
		id,
		input.name,
		emptyToNull(input.description),
		emptyToNull(input.address),
		input.latitude ?? null,
		input.longitude ?? null,
		input.drive_time_minutes ?? null,
		input.drive_distance_miles ?? null,
		input.kid_friendly_level ?? 3,
		emptyToNull(input.kid_notes),
		input.difficulty_level ?? 2,
		boolInt(input.has_restrooms ?? false),
		boolInt(input.has_water_wading ?? false),
		boolInt(input.has_shade ?? false),
		boolInt(input.has_cell_service ?? false),
		JSON.stringify(input.seasonality ?? ['spring', 'summer', 'fall', 'winter']),
		boolInt(input.winter_closure ?? false),
		emptyToNull(input.seasonal_notes),
		input.cost_level ?? null,
		input.rating ?? null,
		boolInt(input.is_favorite ?? false),
		input.external_url ? input.external_url : null,
		now,
		updatedAt ?? now
	);
	const link = db.prepare('INSERT INTO place_activities (place_id, activity_id) VALUES (?, ?)');
	for (const slug of new Set(input.activity_slugs ?? [])) {
		const activityId = known.get(slug);
		if (activityId != null) link.run(id, activityId);
	}
	return { id, unknownSlugs };
}

export function insertPlace(db: Database.Database, input: PlaceInsertInput): { id: string; unknownSlugs: string[] } {
	return insertPlaceWithId(db, input, randomUUID());
}

export function updatePlace(
	db: Database.Database,
	id: string,
	patch: Partial<PlaceCreateInput>
): { found: boolean; unknownSlugs: string[] } {
	const existing = db.prepare('SELECT * FROM places WHERE id = ?').get(id) as Row | undefined;
	if (!existing) return { found: false, unknownSlugs: [] };
	const merged: PlaceCreateInput = {
		name: patch.name ?? String(existing.name),
		description: patch.description !== undefined ? patch.description : ((existing.description as string | null) ?? undefined),
		address: patch.address !== undefined ? patch.address : ((existing.address as string | null) ?? undefined),
		latitude: patch.latitude !== undefined ? patch.latitude : (asNumber(existing.latitude) ?? undefined),
		longitude: patch.longitude !== undefined ? patch.longitude : (asNumber(existing.longitude) ?? undefined),
		drive_time_minutes: patch.drive_time_minutes !== undefined ? patch.drive_time_minutes : (asNumber(existing.drive_time_minutes) ?? undefined),
		drive_distance_miles: patch.drive_distance_miles !== undefined ? patch.drive_distance_miles : (asNumber(existing.drive_distance_miles) ?? undefined),
		kid_friendly_level: patch.kid_friendly_level ?? Number(existing.kid_friendly_level ?? 3),
		kid_notes: patch.kid_notes !== undefined ? patch.kid_notes : ((existing.kid_notes as string | null) ?? undefined),
		difficulty_level: patch.difficulty_level ?? Number(existing.difficulty_level ?? 2),
		has_restrooms: patch.has_restrooms ?? asBool(existing.has_restrooms),
		has_water_wading: patch.has_water_wading ?? asBool(existing.has_water_wading),
		has_shade: patch.has_shade ?? asBool(existing.has_shade),
		has_cell_service: patch.has_cell_service ?? asBool(existing.has_cell_service),
		seasonality: patch.seasonality ?? parseSeasonality(existing.seasonality),
		winter_closure: patch.winter_closure ?? asBool(existing.winter_closure),
		seasonal_notes: patch.seasonal_notes !== undefined ? patch.seasonal_notes : ((existing.seasonal_notes as string | null) ?? undefined),
		cost_level: patch.cost_level !== undefined ? patch.cost_level : ((existing.cost_level as PlaceCreateInput['cost_level']) ?? undefined),
		rating: patch.rating !== undefined ? patch.rating : (asNumber(existing.rating) ?? undefined),
		is_favorite: patch.is_favorite ?? asBool(existing.is_favorite),
		external_url: patch.external_url !== undefined ? patch.external_url : ((existing.external_url as string | null) ?? undefined),
		activity_slugs: patch.activity_slugs ?? []
	};
	const known = new Map(
		(db.prepare('SELECT id, slug FROM activities').all() as Array<{ id: number; slug: string }>).map(
			(a) => [a.slug, a.id] as const
		)
	);
	const unknownSlugs = patch.activity_slugs?.filter((slug) => !known.has(slug)) ?? [];
	db.prepare(
		`UPDATE places SET name = ?, description = ?, address = ?, latitude = ?, longitude = ?,
		 drive_time_minutes = ?, drive_distance_miles = ?, kid_friendly_level = ?, kid_notes = ?,
		 difficulty_level = ?, has_restrooms = ?, has_water_wading = ?, has_shade = ?,
		 has_cell_service = ?, seasonality = ?, winter_closure = ?, seasonal_notes = ?,
		 cost_level = ?, rating = ?, is_favorite = ?, external_url = ?, updated_at = ?
		 WHERE id = ?`
	).run(
		merged.name,
		emptyToNull(merged.description),
		emptyToNull(merged.address),
		merged.latitude ?? null,
		merged.longitude ?? null,
		merged.drive_time_minutes ?? null,
		merged.drive_distance_miles ?? null,
		merged.kid_friendly_level,
		emptyToNull(merged.kid_notes),
		merged.difficulty_level,
		boolInt(merged.has_restrooms),
		boolInt(merged.has_water_wading),
		boolInt(merged.has_shade),
		boolInt(merged.has_cell_service),
		JSON.stringify(merged.seasonality),
		boolInt(merged.winter_closure),
		emptyToNull(merged.seasonal_notes),
		merged.cost_level ?? null,
		merged.rating ?? null,
		boolInt(merged.is_favorite),
		merged.external_url ? merged.external_url : null,
		new Date().toISOString(),
		id
	);
	if (patch.activity_slugs) {
		db.prepare('DELETE FROM place_activities WHERE place_id = ?').run(id);
		const link = db.prepare('INSERT INTO place_activities (place_id, activity_id) VALUES (?, ?)');
		for (const slug of new Set(patch.activity_slugs)) {
			const activityId = known.get(slug);
			if (activityId != null) link.run(id, activityId);
		}
	}
	return { found: true, unknownSlugs };
}

export function deletePlace(db: Database.Database, id: string): boolean {
	const info = db.prepare('DELETE FROM places WHERE id = ?').run(id);
	return info.changes > 0;
}

export function listPlaces(db: Database.Database, filters: PlaceFilters = DEFAULT_FILTERS): Place[] {
	const where: string[] = [];
	const params: unknown[] = [];
	if (filters.max_drive_time != null && Number.isFinite(filters.max_drive_time)) {
		where.push('p.drive_time_minutes IS NOT NULL AND p.drive_time_minutes <= ?');
		params.push(filters.max_drive_time);
	}
	if (filters.min_kid_friendly != null) {
		where.push('p.kid_friendly_level >= ?');
		params.push(filters.min_kid_friendly);
	}
	if (filters.max_difficulty != null) {
		where.push('p.difficulty_level <= ?');
		params.push(filters.max_difficulty);
	}
	if (filters.has_restrooms) where.push('p.has_restrooms = 1');
	if (filters.has_water_wading) where.push('p.has_water_wading = 1');
	if (filters.has_shade) where.push('p.has_shade = 1');
	if (filters.has_cell_service) where.push('p.has_cell_service = 1');
	if (filters.seasons.length) {
		where.push(`(${filters.seasons.map(() => "instr(p.seasonality, ?) > 0").join(' OR ')})`);
		for (const s of filters.seasons) params.push(`"${s}"`);
	}
	if (filters.hide_winter_closures) where.push('p.winter_closure = 0');
	if (filters.cost_levels.length) {
		where.push(`p.cost_level IN (${filters.cost_levels.map(() => '?').join(', ')})`);
		params.push(...filters.cost_levels);
	}
	if (filters.favorites_only) where.push('p.is_favorite = 1');
	if (filters.q.trim()) {
		const like = `%${filters.q.trim()}%`;
		where.push('(p.name LIKE ? OR p.description LIKE ? OR p.kid_notes LIKE ? OR p.seasonal_notes LIKE ?)');
		params.push(like, like, like, like);
	}
	if (filters.activities.length) {
		const placeholders = filters.activities.map(() => '?').join(', ');
		if (filters.activity_match === 'all') {
			where.push(
				`(SELECT COUNT(*) FROM place_activities pa JOIN activities a ON a.id = pa.activity_id WHERE pa.place_id = p.id AND a.slug IN (${placeholders})) = ?`
			);
			params.push(...filters.activities, filters.activities.length);
		} else {
			where.push(
				`EXISTS (SELECT 1 FROM place_activities pa JOIN activities a ON a.id = pa.activity_id WHERE pa.place_id = p.id AND a.slug IN (${placeholders}))`
			);
			params.push(...filters.activities);
		}
	}
	const orderBy =
		filters.sort === 'rating'
			? 'p.rating IS NULL, p.rating DESC, p.created_at DESC'
			: filters.sort === 'recently_added'
				? 'p.created_at DESC, p.id DESC'
				: filters.sort === 'least_recently_visited'
					? "COALESCE((SELECT MAX(v.visited_at) FROM visit_logs v WHERE v.place_id = p.id), '') ASC, p.created_at DESC"
					: 'p.drive_time_minutes IS NULL, p.drive_time_minutes ASC, p.created_at DESC';
	const rows = db
		.prepare(`SELECT * FROM places p ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${orderBy}`)
		.all(...params) as Array<Row>;
	return rows.map((row) => hydratePlace(db, row));
}
