import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { insertPlace, listPlaces, parseFilters } from '#lib/server/places.ts';
import { placeCreateSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	return json({ places: listPlaces(getDb(), parseFilters(url.searchParams)) });
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseBody(request, placeCreateSchema);
	if ('error' in parsed) return parsed.error;
	const { id, unknownSlugs } = insertPlace(getDb(), parsed.data);
	if (unknownSlugs.length) {
		return json({ error: 'Unknown activity slugs', unknownSlugs }, { status: 400 });
	}
	return json({ id }, { status: 201 });
};
