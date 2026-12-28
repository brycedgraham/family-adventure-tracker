import { describe, expect, it } from 'vitest';
import { importPayloadSchema } from '#lib/types/schemas.ts';

const variantPlace = {
	id: 'place-1',
	name: 'Cress Creek Nature Trail',
	amenities: { restrooms: true, water_wading: true, shade: false, cell_service: true },
	activities: ['walking', 'hiking'],
	is_favorite: 1,
	winter_closure: false,
	seasonality: ['spring', 'summer', 'fall']
};

const flatPlace = {
	id: 'place-2',
	name: 'Flat Format Place',
	has_restrooms: true,
	has_water_wading: false,
	has_shade: true,
	has_cell_service: false,
	activity_slugs: ['hiking'],
	is_favorite: false,
	winter_closure: true,
	seasonality: ['winter']
};

describe('importPayloadSchema', () => {
	it('normalizes the hand-authored variant (nested amenities, activities, 0/1 favorite, numeric setting)', () => {
		const parsed = importPayloadSchema.parse({
			schema_version: 1,
			settings: { default_sort: 'drive_time_asc', default_map_zoom: 10 },
			activities: [{ slug: 'walking', name: 'Walking', icon: 'footprints', color: '#22c55e' }],
			places: [variantPlace, { ...variantPlace, id: 'place-3', is_favorite: 0 }]
		});

		expect(parsed.settings).toEqual({ default_sort: 'drive_time_asc', default_map_zoom: '10' });
		const [first, second] = parsed.places;
		expect(first.has_restrooms).toBe(true);
		expect(first.has_water_wading).toBe(true);
		expect(first.has_shade).toBe(false);
		expect(first.has_cell_service).toBe(true);
		expect(first.activity_slugs).toEqual(['walking', 'hiking']);
		expect(first.is_favorite).toBe(true);
		expect(second.is_favorite).toBe(false);
		expect(first).not.toHaveProperty('amenities');
		expect(first).not.toHaveProperty('activities');
	});

	it('accepts the flat app export format unchanged', () => {
		const parsed = importPayloadSchema.parse({ schema_version: 1, places: [flatPlace] });
		expect(parsed.places[0].has_restrooms).toBe(true);
		expect(parsed.places[0].has_shade).toBe(true);
		expect(parsed.places[0].activity_slugs).toEqual(['hiking']);
		expect(parsed.places[0].is_favorite).toBe(false);
	});

	it('prefers explicit flat fields over the variant aliases', () => {
		const parsed = importPayloadSchema.parse({
			schema_version: 1,
			places: [
				{
					...variantPlace,
					has_restrooms: false,
					activity_slugs: ['biking']
				}
			]
		});
		expect(parsed.places[0].has_restrooms).toBe(false);
		expect(parsed.places[0].has_water_wading).toBe(true);
		expect(parsed.places[0].activity_slugs).toEqual(['biking']);
	});

	it('rejects is_favorite values other than boolean, 0, or 1', () => {
		expect(importPayloadSchema.safeParse({ schema_version: 1, places: [{ ...variantPlace, is_favorite: 2 }] }).success).toBe(
			false
		);
	});
});
