import { json } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { getDb } from '#lib/server/db/index.ts';
import { processPhoto } from '#lib/server/media/process.ts';
import { getPlace } from '#lib/server/places.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	if (!getPlace(getDb(), params.id)) return json({ error: 'Place not found' }, { status: 404 });
	return json({ photos: getDb().prepare('SELECT * FROM place_photos WHERE place_id = ? ORDER BY created_at').all(params.id) });
};

export const POST: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	if (!getPlace(db, params.id)) return json({ error: 'Place not found' }, { status: 404 });
	const form = await request.formData().catch(() => null);
	const file = form?.get('file');
	if (!(file instanceof File)) return json({ error: 'A file is required' }, { status: 400 });
	const buffer = Buffer.from(await file.arrayBuffer());
	let processed;
	try {
		processed = await processPhoto(buffer);
	} catch {
		return json({ error: 'Could not process image' }, { status: 422 });
	}
	const caption = typeof form?.get('caption') === 'string' ? (form.get('caption') as string) : null;
	const isCover = form?.get('is_cover') === '1';
	if (isCover) db.prepare('UPDATE place_photos SET is_cover = 0 WHERE place_id = ?').run(params.id);
	const id = randomUUID();
	db.prepare(
		`INSERT INTO place_photos (id, place_id, filename, thumbnail_filename, caption, is_cover, taken_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?)`
	).run(id, params.id, processed.filename, processed.thumbnail_filename, caption, isCover ? 1 : 0, processed.taken_at);
	return json({ id, ...processed }, { status: 201 });
};
