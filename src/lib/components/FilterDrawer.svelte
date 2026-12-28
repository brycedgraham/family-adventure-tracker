<script lang="ts">
	import { Droplets, Signal, SlidersHorizontal, Snowflake, Star, Toilet, Umbrella } from '@lucide/svelte';
	import ActivityIcon from './ActivityIcon.svelte';
	import type { Activity, CostLevel, PlaceFilters, Season } from '#lib/types/types.ts';

	interface Props {
		filters: PlaceFilters;
		activities: Activity[];
		onapply: (filters: PlaceFilters) => void;
	}
	let { filters, activities, onapply }: Props = $props();

	let maxDrive = $state<number | null>(filters.max_drive_time);
	let minKid = $state<number | null>(filters.min_kid_friendly);
	let maxDifficulty = $state<number | null>(filters.max_difficulty);
	let selectedActivities = $state<string[]>([...filters.activities]);
	let activityMatch = $state<'any' | 'all'>(filters.activity_match);
	let seasons = $state<Season[]>([...filters.seasons]);
	let costLevels = $state<CostLevel[]>([...filters.cost_levels]);
	let hasRestrooms = $state(filters.has_restrooms);
	let hasWaterWading = $state(filters.has_water_wading);
	let hasShade = $state(filters.has_shade);
	let hasCellService = $state(filters.has_cell_service);
	let hideWinterClosures = $state(filters.hide_winter_closures);
	let favoritesOnly = $state(filters.favorites_only);
	let query = $state(filters.q);
	let sort = $state<PlaceFilters['sort']>(filters.sort);

	function apply() {
		onapply({
			...filters,
			max_drive_time: maxDrive,
			min_kid_friendly: minKid,
			max_difficulty: maxDifficulty,
			activities: selectedActivities,
			activity_match: activityMatch,
			seasons,
			cost_levels: costLevels,
			has_restrooms: hasRestrooms,
			has_water_wading: hasWaterWading,
			has_shade: hasShade,
			has_cell_service: hasCellService,
			hide_winter_closures: hideWinterClosures,
			favorites_only: favoritesOnly,
			q: query,
			sort
		});
	}
</script>

<section class="space-y-4 rounded-xl border bg-white p-4" aria-label="Filters">
	<div class="flex items-center justify-between">
		<h2 class="inline-flex items-center gap-1 font-semibold"><SlidersHorizontal size={18} aria-hidden="true" /> Filters</h2>
		<button type="button" class="text-sm text-emerald-700 underline" onclick={() => onapply({ ...filters, max_drive_time: null, activities: [], activity_match: 'any', min_kid_friendly: null, max_difficulty: null, has_restrooms: false, has_water_wading: false, has_shade: false, has_cell_service: false, seasons: [], hide_winter_closures: false, cost_levels: [], q: '', favorites_only: false, sort: 'drive_time' })}>Clear</button>
	</div>
	<label class="block">Search
		<input class="mt-1 w-full rounded border px-3 py-2" bind:value={query} placeholder="Name, description, notes…" />
	</label>
	<label class="block">Max drive time (minutes)
		<input type="number" min="1" class="mt-1 w-full rounded border px-3 py-2" bind:value={maxDrive} />
	</label>
	<div>
		<p class="font-medium">Activities</p>
		<div class="flex flex-wrap gap-2">
			{#each activities as activity (activity.id)}
				<label class="flex items-center gap-1 rounded-full border px-2 py-1 text-sm">
					<input type="checkbox" bind:group={selectedActivities} value={activity.slug} /> <ActivityIcon {activity} size={14} /> {activity.name}
				</label>
			{/each}
		</div>
		<div class="mt-2 flex gap-4 text-sm">
			<label class="flex items-center gap-1"><input type="radio" bind:group={activityMatch} value="any" /> Any</label>
			<label class="flex items-center gap-1"><input type="radio" bind:group={activityMatch} value="all" /> All</label>
		</div>
	</div>
	<div class="grid gap-4 sm:grid-cols-2">
		<label class="block">Minimum kid-friendliness
			<select class="mt-1 w-full rounded border px-3 py-2" bind:value={minKid}>
				<option value={null}>Any</option>
				<option value={1}>1+</option>
				<option value={2}>2+</option>
				<option value={3}>3+</option>
				<option value={4}>4 only</option>
			</select>
		</label>
		<label class="block">Maximum difficulty
			<select class="mt-1 w-full rounded border px-3 py-2" bind:value={maxDifficulty}>
				<option value={null}>Any</option>
				<option value={1}>1 (accessible)</option>
				<option value={2}>2 or less</option>
				<option value={3}>3 or less</option>
				<option value={4}>4 (any)</option>
			</select>
		</label>
	</div>
	<div class="flex flex-wrap gap-4 text-sm">
		<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasRestrooms} /> <Toilet size={16} aria-hidden="true" /> Restrooms</label>
		<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasWaterWading} /> <Droplets size={16} aria-hidden="true" /> Water / wading</label>
		<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasShade} /> <Umbrella size={16} aria-hidden="true" /> Shade</label>
		<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasCellService} /> <Signal size={16} aria-hidden="true" /> Cell service</label>
	</div>
	<div>
		<p class="font-medium">Seasons</p>
		<div class="flex flex-wrap gap-3">
			{#each ['spring', 'summer', 'fall', 'winter'] as season (season)}
				<label class="flex items-center gap-1"><input type="checkbox" bind:group={seasons} value={season} /> {season}</label>
			{/each}
		</div>
	</div>
	<div>
		<p class="font-medium">Cost</p>
		<div class="flex flex-wrap gap-3">
			{#each ['free', 'low', 'moderate', 'high'] as cost (cost)}
				<label class="flex items-center gap-1"><input type="checkbox" bind:group={costLevels} value={cost} /> {cost}</label>
			{/each}
		</div>
	</div>
	<label class="flex items-center gap-2"><input type="checkbox" bind:checked={hideWinterClosures} /> <Snowflake size={16} aria-hidden="true" /> Hide winter closures</label>
	<label class="flex items-center gap-2"><input type="checkbox" bind:checked={favoritesOnly} /> <Star size={16} aria-hidden="true" /> Favorites only</label>
	<label class="block">Sort
		<select class="mt-1 w-full rounded border px-3 py-2" bind:value={sort}>
			<option value="drive_time">Drive time (shortest first)</option>
			<option value="rating">Rating</option>
			<option value="recently_added">Recently added</option>
			<option value="least_recently_visited">Least recently visited</option>
		</select>
	</label>
	<button class="w-full rounded bg-emerald-700 px-4 py-2 text-white" onclick={apply}>Apply filters</button>
</section>
