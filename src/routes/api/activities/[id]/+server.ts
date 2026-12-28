import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { activityUpdateSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ params, request }) => {
	const parsed = await parseBody(request, activityUpdateSchema);
	if ('error' in parsed) return parsed.error;
	const db = getDb();
	const existing = db.prepare('SELECT * FROM activities WHERE id = ?').get(params.id);
	if (!existing) return json({ error: 'Activity not found' }, { status: 404 });
	const fields = Object.entries(parsed.data).filter(([, value]) => value !== undefined);
	if (fields.length) {
		db.prepare(`UPDATE activities SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`).run(
			...fields.map(([, value]) => value ?? null),
			params.id
		);
	}
	return json({ activity: db.prepare('SELECT * FROM activities WHERE id = ?').get(params.id) });
};

export const DELETE: RequestHandler = ({ params }) => {
	const info = getDb().prepare('DELETE FROM activities WHERE id = ?').run(params.id);
	if (!info.changes) return json({ error: 'Activity not found' }, { status: 404 });
	return new Response(null, { status: 204 });
};
