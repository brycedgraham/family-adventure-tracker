import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { activitySchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	const activities = getDb()
		.prepare('SELECT * FROM activities ORDER BY name')
		.all();
	return json({ activities });
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseBody(request, activitySchema);
	if ('error' in parsed) return parsed.error;
	try {
		const info = getDb()
			.prepare('INSERT INTO activities (slug, name, icon, color) VALUES (?, ?, ?, ?)')
			.run(parsed.data.slug, parsed.data.name, parsed.data.icon ?? null, parsed.data.color ?? null);
		return json({ id: info.lastInsertRowid, ...parsed.data }, { status: 201 });
	} catch {
		return json({ error: 'Activity slug already exists' }, { status: 409 });
	}
};
