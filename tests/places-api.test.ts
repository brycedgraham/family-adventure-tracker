import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { closeDb } from '#lib/server/db/index.ts';
import { POST as createPlace, GET as listPlaces } from '../src/routes/api/places/+server.ts';
import { PATCH as updatePlace, DELETE as deletePlace, GET as getPlace } from '../src/routes/api/places/[id]/+server.ts';
import { POST as createVisit, GET as listVisits } from '../src/routes/api/places/[id]/visits/+server.ts';
import { POST as createActivity, GET as listActivities } from '../src/routes/api/activities/+server.ts';

let dir: string;
let placeId: string;

function jsonRequest(method: string, body: unknown): Request {
	return new Request('http://localhost/api/places', {
		method,
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
}

beforeAll(() => {
	dir = mkdtempSync(join(tmpdir(), 'fat-api-'));
	process.env.FAT_DB_PATH = join(dir, 'app.db');
	process.env.FAT_PHOTOS_DIR = join(dir, 'photos');
});

afterAll(() => {
	closeDb();
	rmSync(dir, { recursive: true, force: true });
});

describe('places API', () => {
	it('creates a place and lists it', async () => {
		const response = await createPlace({ request: jsonRequest('POST', { name: 'Test Park', drive_time_minutes: 15, activity_slugs: ['hiking'] }) } as never);
		expect(response.status).toBe(201);
		const body = (await response.json()) as { id: string };
		placeId = body.id;
		const listed = await listPlaces({ url: new URL('http://localhost/api/places') } as never);
		const listedBody = (await listed.json()) as { places: Array<{ id: string; name: string }> };
		expect(listedBody.places.map((p) => p.id)).toContain(placeId);
	});

	it('rejects invalid payloads with 400', async () => {
		const response = await createPlace({ request: jsonRequest('POST', { name: 'Bad', kid_friendly_level: 9 }) } as never);
		expect(response.status).toBe(400);
	});

	it('updates and deletes a place', async () => {
		const updated = await updatePlace({ params: { id: placeId }, request: jsonRequest('PATCH', { name: 'Renamed Park' }) } as never);
		expect(updated.status).toBe(200);
		const fetched = await getPlace({ params: { id: placeId } } as never);
		expect(((await fetched.json()) as { place: { name: string } }).place.name).toBe('Renamed Park');
		expect((await deletePlace({ params: { id: placeId } } as never)).status).toBe(204);
		expect((await getPlace({ params: { id: placeId } } as never)).status).toBe(404);
	});
});

describe('visit logs and activities API', () => {
	it('creates and lists visit logs', async () => {
		const created = await createPlace({ request: jsonRequest('POST', { name: 'Visit Park' }) } as never);
		const { id } = (await created.json()) as { id: string };
		const visit = await createVisit({
			params: { id },
			request: jsonRequest('POST', { visited_at: '2026-01-10', conditions: 'Snowy', notes: 'Great' })
		} as never);
		expect(visit.status).toBe(201);
		const listed = await listVisits({ params: { id } } as never);
		expect(((await listed.json()) as { visits: unknown[] }).visits).toHaveLength(1);
	});

	it('rejects duplicate activity slugs with 409', async () => {
		const payload = { slug: 'picnic', name: 'Picnic' };
		expect((await createActivity({ request: jsonRequest('POST', payload) } as never)).status).toBe(201);
		expect((await createActivity({ request: jsonRequest('POST', payload) } as never)).status).toBe(409);
		expect(((await (await listActivities({} as never)).json()) as { activities: unknown[] }).activities.length).toBeGreaterThan(0);
	});
});
