import { photosDir } from '#lib/server/db/index.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	const filename = params.filename;
	if (!/^[A-Za-z0-9._-]+$/.test(filename) || filename.includes('..')) {
		return new Response('Not found', { status: 404 });
	}
	try {
		const data = readFileSync(join(photosDir(), filename));
		return new Response(data, {
			headers: {
				'content-type': 'image/webp',
				'cache-control': 'public, max-age=31536000, immutable'
			}
		});
	} catch {
		return new Response('Not found', { status: 404 });
	}
};
