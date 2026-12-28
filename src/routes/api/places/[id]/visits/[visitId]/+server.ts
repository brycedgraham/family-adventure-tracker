import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { visitUpdateSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ params, request }) => {
	const parsed = await parseBody(request, visitUpdateSchema);
	if ('error' in parsed) return parsed.error;
	const db = getDb();
	if (!db.prepare('SELECT 1 FROM visit_logs WHERE id = ? AND place_id = ?').get(params.visitId, params.id)) {
		return json({ error: 'Visit not found' }, { status: 404 });
	}
	const fields = Object.entries(parsed.data).filter(([, value]) => value !== undefined);
	if (fields.length) {
		db.prepare(`UPDATE visit_logs SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ? AND place_id = ?`).run(
			...fields.map(([, value]) => value ?? null),
			params.visitId,
			params.id
		);
	}
	return json({ visit: db.prepare('SELECT * FROM visit_logs WHERE id = ?').get(params.visitId) });
};

export const DELETE: RequestHandler = ({ params }) => {
	const info = getDb()
		.prepare('DELETE FROM visit_logs WHERE id = ? AND place_id = ?')
		.run(params.visitId, params.id);
	if (!info.changes) return json({ error: 'Visit not found' }, { status: 404 });
	return new Response(null, { status: 204 });
};
