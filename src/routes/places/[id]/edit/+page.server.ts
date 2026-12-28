import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { getPlace } from '#lib/server/places.ts';
import type { Activity } from '#lib/types/types.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const db = getDb();
	const place = getPlace(db, params.id);
	if (!place) error(404, 'Place not found');
	return { place, activities: db.prepare('SELECT * FROM activities ORDER BY name').all() as Activity[] };
};
