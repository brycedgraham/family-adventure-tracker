<script lang="ts">
	import { goto } from '$app/navigation';
	import { Download, LayoutList, Map, Plus, SlidersHorizontal } from '@lucide/svelte';
	import FilterDrawer from '#lib/components/FilterDrawer.svelte';
	import MapView from '#lib/components/MapView.svelte';
	import PlaceCard from '#lib/components/PlaceCard.svelte';
	import { filtersToSearchParams } from '#lib/filters.ts';
	import type { PlaceFilters } from '#lib/types/types.ts';

	let { data } = $props();
	let view = $state<'list' | 'map'>('list');
	let showFilters = $state(false);

	function applyFilters(filters: PlaceFilters) {
		const params = filtersToSearchParams(filters);
		const next = params.toString();
		const current = window.location.search.replace(/^\?/, '');
		if (next !== current) void goto(next ? `/?${next}` : '/');
	}
</script>

<div class="space-y-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="text-2xl font-bold">Places</h1>
		<div class="flex gap-2">
			<button class="inline-flex items-center gap-1 rounded px-3 py-2 {view === 'list' ? 'bg-emerald-700 text-white' : 'bg-white'}" onclick={() => (view = 'list')}><LayoutList size={16} aria-hidden="true" /> List</button>
			<button class="inline-flex items-center gap-1 rounded px-3 py-2 {view === 'map' ? 'bg-emerald-700 text-white' : 'bg-white'}" onclick={() => (view = 'map')}><Map size={16} aria-hidden="true" /> Map</button>
			<button class="inline-flex items-center gap-1 rounded bg-white px-3 py-2" onclick={() => (showFilters = !showFilters)}><SlidersHorizontal size={16} aria-hidden="true" /> Filters</button>
			<a class="inline-flex items-center gap-1 rounded bg-emerald-700 px-3 py-2 text-white" href="/api/export/gpx{data.query}"><Download size={16} aria-hidden="true" /> Export GPX</a>
			<a class="inline-flex items-center gap-1 rounded bg-emerald-700 px-3 py-2 text-white" href="/api/export/kml{data.query}"><Download size={16} aria-hidden="true" /> Export KML</a>
			<a class="inline-flex items-center gap-1 rounded bg-emerald-700 px-3 py-2 text-white" href="/places/new"><Plus size={16} aria-hidden="true" /> Add place</a>
		</div>
	</div>
	{#if showFilters}
		<FilterDrawer filters={data.filters} activities={data.activities} onapply={applyFilters} />
	{/if}
	{#if data.places.length === 0}
		<p class="rounded-xl border bg-white p-6 text-center">No places match. Add a place or clear filters.</p>
	{:else if view === 'map'}
		<MapView places={data.places} />
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.places as place (place.id)}
				<PlaceCard {place} />
			{/each}
		</div>
	{/if}
</div>
