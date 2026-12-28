import { json } from '@sveltejs/kit';
import { inspectExif } from '#lib/server/media/process.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const form = await request.formData().catch(() => null);
	const file = form?.get('file');
	if (!(file instanceof File)) return json({ error: 'A file is required' }, { status: 400 });
	const buffer = Buffer.from(await file.arrayBuffer());
	return json(await inspectExif(buffer));
};
