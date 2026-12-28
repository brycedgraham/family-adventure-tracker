import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { buildJsonExport } from '#lib/server/export/json.ts';
import { listPlaces, parseFilters } from '#lib/server/places.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const places = listPlaces(getDb(), parseFilters(url.searchParams));
	return json(buildJsonExport(getDb(), places), {
		headers: { 'content-disposition': 'attachment; filename="family-adventure-tracker.json"' }
	});
};
