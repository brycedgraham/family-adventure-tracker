<script lang="ts">
	import { Baby, Car, Gauge, Mountain, Snowflake, Star } from '@lucide/svelte';
	import ActivityIcon from './ActivityIcon.svelte';
	import type { Place } from '#lib/types/types.ts';

	interface Props {
		place: Place;
	}
	let { place }: Props = $props();

	const cover = $derived(place.photos.find((photo) => photo.is_cover) ?? place.photos[0]);
</script>

<article class="overflow-hidden rounded-xl border bg-white shadow-sm">
	{#if cover}
		<a href={`/places/${place.id}`} aria-label={`View ${place.name}`}>
			<img src={`/photos/${cover.thumbnail_filename}`} alt={place.name} class="h-44 w-full object-cover" loading="lazy" />
		</a>
	{:else}
		<a href={`/places/${place.id}`} aria-label={`View ${place.name}`} class="flex h-44 items-center justify-center bg-emerald-100 text-emerald-700">
			<Mountain size={56} aria-hidden="true" />
		</a>
	{/if}
	<div class="space-y-2 p-4">
		<div class="flex items-start justify-between gap-2">
			<a href={`/places/${place.id}`} class="text-lg font-semibold hover:underline">{place.name}</a>
			{#if place.is_favorite}<span aria-label="Favorite" class="text-amber-500"><Star size={18} fill="currentColor" aria-hidden="true" /></span>{/if}
		</div>
		<p class="flex flex-wrap items-center gap-2 text-sm text-slate-600">
			{#if place.drive_time_minutes != null}<span class="inline-flex items-center gap-1"><Car size={16} aria-hidden="true" /> {place.drive_time_minutes} min</span>{/if}
			<span class="inline-flex items-center gap-1"><Baby size={16} aria-hidden="true" /> Kid {place.kid_friendly_level}/4</span>
			<span class="inline-flex items-center gap-1"><Gauge size={16} aria-hidden="true" /> Difficulty {place.difficulty_level}/4</span>
			{#if place.rating != null}<span class="inline-flex items-center gap-1"><Star size={16} aria-hidden="true" /> {place.rating}/5</span>{/if}
		</p>
		{#if place.winter_closure}<p class="inline-flex items-center gap-1 text-sm font-medium text-amber-700"><Snowflake size={16} aria-hidden="true" /> Winter closure</p>{/if}
		{#if place.activities.length}
			<p class="flex flex-wrap gap-1">
				{#each place.activities as activity (activity.slug)}
					<span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800"><ActivityIcon {activity} size={14} />{activity.name}</span>
				{/each}
			</p>
		{/if}
		{#if place.last_visited_at}
			<p class="text-sm text-slate-500">
				Last visited {place.last_visited_at}{#if place.last_visit_conditions} — {place.last_visit_conditions}{/if}
			</p>
		{/if}
		{#if place.kid_notes}<p class="text-sm">{place.kid_notes}</p>{/if}
	</div>
</article>
