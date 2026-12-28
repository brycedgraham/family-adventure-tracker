import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { z } from 'zod';
import { parseBody } from '#lib/server/http.ts';
import type { RequestHandler } from './$types';

const settingsSchema = z.record(z.string(), z.string());

export const GET: RequestHandler = () => {
	const rows = getDb().prepare('SELECT key, value FROM app_settings ORDER BY key').all() as Array<{ key: string; value: string }>;
	return json({ settings: Object.fromEntries(rows.map((row) => [row.key, row.value])) });
};

export const PUT: RequestHandler = async ({ request }) => {
	const parsed = await parseBody(request, settingsSchema);
	if ('error' in parsed) return parsed.error;
	const upsert = getDb().prepare(
		'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
	);
	for (const [key, value] of Object.entries(parsed.data)) upsert.run(key, value);
	return json({ ok: true });
};
