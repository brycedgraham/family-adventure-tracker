import {
	Baby,
	Binoculars,
	Bike,
	Camera,
	Car,
	Compass,
	Droplets,
	FerrisWheel,
	Fish,
	Footprints,
	Gauge,
	LifeBuoy,
	MapPin,
	Mountain,
	MountainSnow,
	Navigation,
	Route,
	Settings,
	Signal,
	Snowflake,
	Sparkles,
	Star,
	Sun,
	Tent,
	Toilet,
	TreePine,
	Umbrella,
	Backpack,
	Target,
	Trees,
	UtensilsCrossed,
	WavesHorizontal,
	type LucideIcon
} from '@lucide/svelte';
import type { Activity } from '#lib/types/types.ts';

/**
 * Canonical @lucide/svelte icons offered in the activity-tag manager.
 * Keys are the kebab-case names stored in `activities.icon`.
 */
export const SUPPORTED_ICONS: Record<string, LucideIcon> = {
	mountain: Mountain,
	fish: Fish,
	tent: Tent,
	camera: Camera,
	'ferris-wheel': FerrisWheel,
	'waves-horizontal': WavesHorizontal,
	car: Car,
	'utensils-crossed': UtensilsCrossed,
	snowflake: Snowflake,
	compass: Compass,
	star: Star,
	'map-pin': MapPin,
	baby: Baby,
	gauge: Gauge,
	signal: Signal,
	umbrella: Umbrella,
	droplets: Droplets,
	sun: Sun,
	'tree-pine': TreePine,
	footprints: Footprints,
	binoculars: Binoculars,
	'life-buoy': LifeBuoy,
	'mountain-snow': MountainSnow,
	toilet: Toilet,
	sparkles: Sparkles,
	bike: Bike,
	route: Route,
	navigation: Navigation,
	settings: Settings,
	trees: Trees,
	target: Target,
	backpack: Backpack,
	// Aliases for names stored in imported data.
	waves: WavesHorizontal,
	utensils: UtensilsCrossed
};

export const ICON_OPTIONS: Array<{ value: string; label: string }> = Object.keys(SUPPORTED_ICONS).map(
	(value) => ({ value, label: value })
);

export const FALLBACK_ICON: LucideIcon = Compass;

function normalize(key: string): string {
	return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const SUPPORTED_BY_KEY = new Map<string, LucideIcon>(
	Object.entries(SUPPORTED_ICONS).map(([name, icon]) => [normalize(name), icon])
);

/** Activity slug / display name / stored icon value → normalized key → icon. */
const ACTIVITY_ICON_BY_KEY: Record<string, LucideIcon> = {
	hiking: Mountain,
	mountain: Mountain,
	footprints: Footprints,
	fishing: Fish,
	fish: Fish,
	fishingrod: Fish,
	camping: Tent,
	tent: Tent,
	tenttree: Tent,
	wildlifephotography: Camera,
	wildlife: Binoculars,
	photography: Camera,
	camera: Camera,
	binoculars: Binoculars,
	playground: FerrisWheel,
	ferriswheel: FerrisWheel,
	ferris: FerrisWheel,
	swimming: WavesHorizontal,
	waveshorizontal: WavesHorizontal,
	waves: WavesHorizontal,
	life: LifeBuoy,
	buoy: LifeBuoy,
	daytrip: Car,
	day: Car,
	trip: Car,
	car: Car,
	carfront: Car,
	route: Route,
	navigation: Navigation,
	dining: UtensilsCrossed,
	utensils: UtensilsCrossed,
	utensilscrossed: UtensilsCrossed,
	restaurant: UtensilsCrossed,
	wintersports: Snowflake,
	winter: Snowflake,
	sports: Snowflake,
	snowflake: Snowflake,
	mountainsnow: MountainSnow,
	walking: Footprints,
	snowshoeing: MountainSnow,
	hunting: Target,
	backpacking: Backpack,
	biking: Bike,
	kayaking: WavesHorizontal
};

/** Resolve any supported icon name (kebab, PascalCase, or slug) to a component. */
export function resolveIcon(name: string | null | undefined): LucideIcon | null {
	if (!name) return null;
	return SUPPORTED_BY_KEY.get(normalize(name)) ?? null;
}

/** Resolve an activity (or bare slug/name/icon string) to its icon; unknown values fall back. */
export function resolveActivityIcon(
	activity: Pick<Activity, 'slug' | 'name' | 'icon'> | string | null | undefined
): LucideIcon {
	if (typeof activity === 'string') {
		return resolveIcon(activity) ?? ACTIVITY_ICON_BY_KEY[normalize(activity)] ?? FALLBACK_ICON;
	}
	if (!activity) return FALLBACK_ICON;
	for (const candidate of [activity.icon, activity.slug, activity.name]) {
		if (!candidate) continue;
		const icon = resolveIcon(candidate) ?? ACTIVITY_ICON_BY_KEY[normalize(candidate)];
		if (icon) return icon;
	}
	return FALLBACK_ICON;
}
