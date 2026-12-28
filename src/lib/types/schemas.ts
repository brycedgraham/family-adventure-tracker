import { z } from 'zod';

export const seasonSchema = z.enum(['spring', 'summer', 'fall', 'winter']);
export const costLevelSchema = z.enum(['free', 'low', 'moderate', 'high']);

const nullableString = z.string().trim().min(1).nullable().optional();
const nullableNumber = z.number().nullable().optional();

export const placeCreateSchema = z.object({
	name: z.string().trim().min(1),
	description: nullableString,
	address: nullableString,
	latitude: z.number().min(-90).max(90).nullable().optional(),
	longitude: z.number().min(-180).max(180).nullable().optional(),
	drive_time_minutes: z.number().int().min(0).nullable().optional(),
	drive_distance_miles: z.number().min(0).nullable().optional(),
	kid_friendly_level: z.number().int().min(1).max(4).default(3),
	kid_notes: nullableString,
	difficulty_level: z.number().int().min(1).max(4).default(2),
	has_restrooms: z.boolean().default(false),
	has_water_wading: z.boolean().default(false),
	has_shade: z.boolean().default(false),
	has_cell_service: z.boolean().default(false),
	seasonality: z.array(seasonSchema).default(['spring', 'summer', 'fall', 'winter']),
	winter_closure: z.boolean().default(false),
	seasonal_notes: nullableString,
	cost_level: costLevelSchema.nullable().optional(),
	rating: z.number().int().min(1).max(5).nullable().optional(),
	is_favorite: z.boolean().default(false),
	external_url: z.union([z.string().trim().url(), z.literal('')]).nullable().optional(),
	activity_slugs: z.array(z.string().trim().min(1)).default([])
});

export const placeUpdateSchema = placeCreateSchema.partial();

export const activitySchema = z.object({
	slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
	name: z.string().trim().min(1),
	icon: nullableString,
	color: nullableString
});

export const activityUpdateSchema = activitySchema.partial();

export const visitSchema = z.object({
	visited_at: z.string().trim().min(1),
	conditions: nullableString,
	notes: nullableString
});

export const visitUpdateSchema = visitSchema.partial();

export const parseMapsLinkSchema = z.object({
	url: z.string().trim().url()
});

export const exportPlaceSchema = z.object({
	id: z.string(),
	name: z.string(),
	description: z.string().nullable().optional(),
	address: z.string().nullable().optional(),
	latitude: z.number().nullable().optional(),
	longitude: z.number().nullable().optional(),
	drive_time_minutes: z.number().int().nullable().optional(),
	drive_distance_miles: z.number().nullable().optional(),
	kid_friendly_level: z.number().int().min(1).max(4).default(3),
	kid_notes: z.string().nullable().optional(),
	difficulty_level: z.number().int().min(1).max(4).default(2),
	has_restrooms: z.boolean().default(false),
	has_water_wading: z.boolean().default(false),
	has_shade: z.boolean().default(false),
	has_cell_service: z.boolean().default(false),
	seasonality: z.array(seasonSchema).default(['spring', 'summer', 'fall', 'winter']),
	winter_closure: z.boolean().default(false),
	seasonal_notes: z.string().nullable().optional(),
	cost_level: costLevelSchema.nullable().optional(),
	rating: z.number().int().min(1).max(5).nullable().optional(),
	is_favorite: z.boolean().default(false),
	external_url: z.string().nullable().optional(),
	created_at: z.string().nullable().optional(),
	updated_at: z.string().nullable().optional(),
	activity_slugs: z.array(z.string()).default([]),
	photos: z
		.array(
			z.object({
				id: z.string(),
				filename: z.string(),
				thumbnail_filename: z.string(),
				caption: z.string().nullable().optional(),
				is_cover: z.boolean().default(false),
				taken_at: z.string().nullable().optional()
			})
		)
		.default([]),
	visit_logs: z
		.array(
			z.object({
				id: z.string(),
				visited_at: z.string(),
				conditions: z.string().nullable().optional(),
				notes: z.string().nullable().optional()
			})
		)
		.default([])
});

/**
 * Import-tolerant place schema: accepts the flat app export format plus the
 * hand-authored variant used by seed files — a nested `amenities` object,
 * `activities` instead of `activity_slugs`, and `is_favorite` as 0/1.
 * Output is always the flat `exportPlaceSchema` shape.
 */
export const importPlaceSchema = exportPlaceSchema
	.extend({
		// Flat fields are optional here (no defaults) so the transform can tell
		// an explicit value apart from the variant aliases.
		has_restrooms: z.boolean().optional(),
		has_water_wading: z.boolean().optional(),
		has_shade: z.boolean().optional(),
		has_cell_service: z.boolean().optional(),
		activity_slugs: z.array(z.string()).optional(),
		is_favorite: z.union([z.boolean(), z.literal(0), z.literal(1)]).optional(),
		amenities: z
			.object({
				restrooms: z.boolean().optional(),
				water_wading: z.boolean().optional(),
				shade: z.boolean().optional(),
				cell_service: z.boolean().optional()
			})
			.optional(),
		activities: z.array(z.string()).optional()
	})
	.transform((place) => {
		const { amenities, activities, ...rest } = place;
		return {
			...rest,
			has_restrooms: rest.has_restrooms ?? amenities?.restrooms ?? false,
			has_water_wading: rest.has_water_wading ?? amenities?.water_wading ?? false,
			has_shade: rest.has_shade ?? amenities?.shade ?? false,
			has_cell_service: rest.has_cell_service ?? amenities?.cell_service ?? false,
			activity_slugs: rest.activity_slugs ?? activities ?? [],
			is_favorite: place.is_favorite === 1 || place.is_favorite === true
		};
	});

export const importPayloadSchema = z.object({
	schema_version: z.literal(1),
	exported_at: z.string().optional(),
	// App settings are stored as strings; accept numbers (e.g. default_map_zoom: 10).
	settings: z
		.record(z.string(), z.union([z.string(), z.number()]))
		.default({})
		.transform((entries) =>
			Object.fromEntries(Object.entries(entries).map(([key, value]) => [key, String(value)]))
		),
	activities: z
		.array(
			z.object({
				slug: z.string(),
				name: z.string(),
				icon: z.string().nullable().optional(),
				color: z.string().nullable().optional()
			})
		)
		.default([]),
	places: z.array(importPlaceSchema).default([])
});

export type PlaceCreateInput = z.infer<typeof placeCreateSchema>;
// Direct (non-HTTP) inserts may omit Zod-defaulted fields; insertPlaceWithId applies the same defaults.
export type PlaceInsertInput = { name: string } & Partial<Omit<PlaceCreateInput, 'name'>>;
export type PlaceUpdateInput = z.infer<typeof placeUpdateSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
export type VisitInput = z.infer<typeof visitSchema>;
export type ImportPayload = z.infer<typeof importPayloadSchema>;
