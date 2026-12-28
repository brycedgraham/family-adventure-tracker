import { getDb } from '#lib/server/db/index.ts';
import type { Activity } from '#lib/types/types.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	activities: getDb().prepare('SELECT * FROM activities ORDER BY name').all() as Activity[]
});
