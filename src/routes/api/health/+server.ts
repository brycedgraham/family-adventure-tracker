import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	try {
		const row = getDb().prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
		if (!row || row.ok !== 1) return json({ status: 'error', db: 'unreachable' }, { status: 503 });
		return json({ status: 'ok', db: 'ok' });
	} catch {
		return json({ status: 'error', db: 'unreachable' }, { status: 503 });
	}
};
