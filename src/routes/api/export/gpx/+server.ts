import { getDb } from '#lib/server/db/index.ts';
import { buildGpx } from '#lib/server/export/waypoints.ts';
import { listPlaces, parseFilters } from '#lib/server/places.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const gpx = buildGpx(listPlaces(getDb(), parseFilters(url.searchParams)));
	return new Response(gpx, {
		headers: {
			'content-type': 'application/gpx+xml; charset=utf-8',
			'content-disposition': 'attachment; filename="family-adventure-tracker.gpx"'
		}
	});
};
