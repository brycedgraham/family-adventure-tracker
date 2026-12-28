import { getDb } from '#lib/server/db/index.ts';
import { listPlaces, parseFilters } from '#lib/server/places.ts';
import type { Activity } from '#lib/types/types.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const db = getDb();
	const filters = parseFilters(url.searchParams);
	return {
		places: listPlaces(db, filters),
		activities: db.prepare('SELECT * FROM activities ORDER BY name').all() as Activity[],
		filters,
		query: url.search
	};
};
