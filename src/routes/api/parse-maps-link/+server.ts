import { json } from '@sveltejs/kit';
import { parseBody } from '#lib/server/http.ts';
import { resolveMapsLink } from '#lib/server/maps/parse.ts';
import { parseMapsLinkSchema } from '#lib/types/schemas.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseBody(request, parseMapsLinkSchema);
	if ('error' in parsed) return parsed.error;
	try {
		return json(await resolveMapsLink(parsed.data.url));
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : 'Could not resolve link' }, { status: 422 });
	}
};
