import { getDb } from '#lib/server/db/index.ts';
import { buildKml } from '#lib/server/export/waypoints.ts';
import { listPlaces, parseFilters } from '#lib/server/places.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const kml = buildKml(listPlaces(getDb(), parseFilters(url.searchParams)));
	return new Response(kml, {
		headers: {
			'content-type': 'application/vnd.google-earth.kml+xml; charset=utf-8',
			'content-disposition': 'attachment; filename="family-adventure-tracker.kml"'
		}
	});
};
