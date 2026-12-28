import { json } from '@sveltejs/kit';
import { getDb, dbPath } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { importPayload, type ImportMode } from '#lib/server/export/import.ts';
import { importPayloadSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, url }) => {
	const mode = url.searchParams.get('mode');
	if (!['dry-run', 'merge', 'replace'].includes(mode ?? '')) {
		return json({ error: 'Query parameter mode must be dry-run, merge, or replace' }, { status: 400 });
	}
	const parsed = await parseBody(request, importPayloadSchema);
	if ('error' in parsed) return parsed.error;
	try {
		return json(importPayload(getDb(), parsed.data, mode as ImportMode, dbPath()));
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : 'Import failed' }, { status: 400 });
	}
};
