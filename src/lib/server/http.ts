import { json } from '@sveltejs/kit';
import type { ZodType } from 'zod';

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<{ data: T } | { error: Response }> {
	let raw: unknown;
	try {
		raw = await request.json();
	} catch {
		return { error: json({ error: 'Invalid JSON body' }, { status: 400 }) };
	}
	const result = schema.safeParse(raw);
	if (!result.success) {
		return {
			error: json({ error: 'Validation failed', issues: result.error.issues }, { status: 400 })
		};
	}
	return { data: result.data };
}
