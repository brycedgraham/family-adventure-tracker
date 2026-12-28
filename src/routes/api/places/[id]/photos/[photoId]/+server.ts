import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = ({ params }) => {
	const db = getDb();
	if (!db.prepare('SELECT 1 FROM place_photos WHERE id = ? AND place_id = ?').get(params.photoId, params.id)) {
		return json({ error: 'Photo not found' }, { status: 404 });
	}
	db.prepare('UPDATE place_photos SET is_cover = 0 WHERE place_id = ?').run(params.id);
	db.prepare('UPDATE place_photos SET is_cover = 1 WHERE id = ?').run(params.photoId);
	return json({ ok: true, is_cover: true });
};

export const DELETE: RequestHandler = ({ params }) => {
	const info = getDb()
		.prepare('DELETE FROM place_photos WHERE id = ? AND place_id = ?')
		.run(params.photoId, params.id);
	if (!info.changes) return json({ error: 'Photo not found' }, { status: 404 });
	return new Response(null, { status: 204 });
};
