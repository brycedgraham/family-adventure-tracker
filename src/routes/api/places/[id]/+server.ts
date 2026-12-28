import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { parseBody } from '#lib/server/http.ts';
import { deletePlace, getPlace, updatePlace } from '#lib/server/places.ts';
import { placeUpdateSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	const place = getPlace(getDb(), params.id);
	if (!place) return json({ error: 'Place not found' }, { status: 404 });
	return json({ place });
};

export const PATCH: RequestHandler = async ({ params, request }) => {
	const parsed = await parseBody(request, placeUpdateSchema);
	if ('error' in parsed) return parsed.error;
	const result = updatePlace(getDb(), params.id, parsed.data);
	if (!result.found) return json({ error: 'Place not found' }, { status: 404 });
	if (result.unknownSlugs.length) {
		return json({ error: 'Unknown activity slugs', unknownSlugs: result.unknownSlugs }, { status: 400 });
	}
	return json({ place: getPlace(getDb(), params.id) });
};

export const DELETE: RequestHandler = ({ params }) => {
	if (!deletePlace(getDb(), params.id)) return json({ error: 'Place not found' }, { status: 404 });
	return new Response(null, { status: 204 });
};
