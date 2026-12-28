import { json } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { getDb } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { getPlace } from '#lib/server/places.ts';
import { visitSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	if (!getPlace(getDb(), params.id)) return json({ error: 'Place not found' }, { status: 404 });
	const visits = getDb()
		.prepare('SELECT * FROM visit_logs WHERE place_id = ? ORDER BY visited_at DESC, created_at DESC')
		.all(params.id);
	return json({ visits });
};

export const POST: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	if (!getPlace(db, params.id)) return json({ error: 'Place not found' }, { status: 404 });
	const parsed = await parseBody(request, visitSchema);
	if ('error' in parsed) return parsed.error;
	const id = randomUUID();
	db.prepare('INSERT INTO visit_logs (id, place_id, visited_at, conditions, notes) VALUES (?, ?, ?, ?, ?)')
		.run(id, params.id, parsed.data.visited_at, parsed.data.conditions ?? null, parsed.data.notes ?? null);
	return json({ id, ...parsed.data }, { status: 201 });
};
