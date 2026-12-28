import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { getPlace } from '#lib/server/places.ts';
import type { VisitLog } from '#lib/types/types.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const db = getDb();
	const place = getPlace(db, params.id);
	if (!place) error(404, 'Place not found');
	const visits = db
		.prepare('SELECT * FROM visit_logs WHERE place_id = ? ORDER BY visited_at DESC, created_at DESC')
		.all(params.id) as VisitLog[];
	return { place, visits };
};
