<script lang="ts">
	import { untrack } from 'svelte';
	import { Droplets, MapPin, Navigation, Signal, Snowflake, Star, Toilet, Umbrella } from '@lucide/svelte';
	import ActivityIcon from './ActivityIcon.svelte';
	import PinDropPicker from './PinDropPicker.svelte';
	import type { Activity, Place, Season } from '#lib/types/types.ts';

	interface Props {
		initial: Place | null;
		activities: Activity[];
		onsubmit: (payload: Record<string, unknown>) => Promise<void>;
	}
	let { initial, activities, onsubmit }: Props = $props();

	// One-time form initialization: the form is created per place (new/edit
	// routes mount a fresh component), so snapshot `initial` once and seed
	// every field from that snapshot instead of re-reading the prop.
	const initialPlace = untrack(() => initial);

	let name = $state(initialPlace?.name ?? '');
	let description = $state(initialPlace?.description ?? '');
	let address = $state(initialPlace?.address ?? '');
	let latitude = $state(initialPlace?.latitude ?? null);
	let longitude = $state(initialPlace?.longitude ?? null);
	let driveTime = $state(initialPlace?.drive_time_minutes ?? null);
	let driveDistance = $state(initialPlace?.drive_distance_miles ?? null);
	let kidLevel = $state(initialPlace?.kid_friendly_level ?? 3);
	let difficulty = $state(initialPlace?.difficulty_level ?? 2);
	let kidNotes = $state(initialPlace?.kid_notes ?? '');
	let seasonalNotes = $state(initialPlace?.seasonal_notes ?? '');
	let rating = $state(initialPlace?.rating ?? null);
	let costLevel = $state(initialPlace?.cost_level ?? '');
	let externalUrl = $state(initialPlace?.external_url ?? '');
	let isFavorite = $state(initialPlace?.is_favorite ?? false);
	let winterClosure = $state(initialPlace?.winter_closure ?? false);
	let hasRestrooms = $state(initialPlace?.has_restrooms ?? false);
	let hasWaterWading = $state(initialPlace?.has_water_wading ?? false);
	let hasShade = $state(initialPlace?.has_shade ?? false);
	let hasCellService = $state(initialPlace?.has_cell_service ?? false);
	let seasons = $state<Season[]>([...(initialPlace?.seasonality ?? ['spring', 'summer', 'fall', 'winter'])]);
	let selectedActivities = $state<string[]>(initialPlace?.activities.map((a) => a.slug) ?? []);
	let mapsLink = $state('');
	let message = $state('');
	let busy = $state(false);

	async function parseMapsLink() {
		if (!mapsLink.trim()) return;
		busy = true;
		message = '';
		try {
			const response = await fetch('/api/parse-maps-link', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ url: mapsLink })
			});
			const data = await response.json();
			if (!response.ok) throw new Error(data.error ?? 'Could not parse link');
			latitude = data.latitude;
			longitude = data.longitude;
			if (data.name && !name) name = data.name;
			message = `Filled coordinates from link${data.name ? `: ${data.name}` : ''}.`;
		} catch (error) {
			message = error instanceof Error ? error.message : 'Could not parse link';
		} finally {
			busy = false;
		}
	}

	async function inspectFile(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const form = new FormData();
		form.append('file', file);
		const response = await fetch('/api/photos/inspect', { method: 'POST', body: form });
		const data = await response.json();
		if (data.latitude != null && data.longitude != null) {
			latitude = data.latitude;
			longitude = data.longitude;
			message = `Photo GPS found: ${data.latitude}, ${data.longitude}. Review coordinates before saving.`;
		} else {
			message = 'No GPS coordinates found in that photo.';
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		await onsubmit({
			name,
			description: description || null,
			address: address || null,
			latitude,
			longitude,
			drive_time_minutes: driveTime,
			drive_distance_miles: driveDistance,
			kid_friendly_level: kidLevel,
			kid_notes: kidNotes || null,
			difficulty_level: difficulty,
			has_restrooms: hasRestrooms,
			has_water_wading: hasWaterWading,
			has_shade: hasShade,
			has_cell_service: hasCellService,
			seasonality: seasons,
			winter_closure: winterClosure,
			seasonal_notes: seasonalNotes || null,
			cost_level: costLevel || null,
			rating,
			is_favorite: isFavorite,
			external_url: externalUrl || null,
			activity_slugs: selectedActivities
		});
	}
</script>

<form onsubmit={submit} class="space-y-5">
	<div class="space-y-2 rounded-xl border bg-white p-4">
			<h2 class="inline-flex items-center gap-1 font-semibold"><Navigation size={18} aria-hidden="true" /> Google Maps link</h2>
		<div class="flex gap-2">
			<input class="min-w-0 flex-1 rounded border px-3 py-2" bind:value={mapsLink} placeholder="https://maps.app.goo.gl/…" inputmode="url" />
			<button type="button" class="rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50" disabled={busy} onclick={parseMapsLink}>Parse link</button>
		</div>
		{#if message}<p class="text-sm" role="status">{message}</p>{/if}
		{#if !initial}
			<label class="block text-sm">Inspect a photo for GPS (new places only)
				<input type="file" accept="image/*" class="mt-1 block w-full" onchange={inspectFile} />
			</label>
		{/if}
	</div>

	<div class="grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2">
		<label class="block">Name *<input class="mt-1 w-full rounded border px-3 py-2" required bind:value={name} /></label>
		<label class="block">Address<input class="mt-1 w-full rounded border px-3 py-2" bind:value={address} /></label>
		<label class="block sm:col-span-2">Description<textarea class="mt-1 w-full rounded border px-3 py-2" rows="3" bind:value={description}></textarea></label>
		<label class="block">Drive time (minutes)<input type="number" min="0" class="mt-1 w-full rounded border px-3 py-2" bind:value={driveTime} /></label>
		<label class="block">Drive distance (miles)<input type="number" min="0" step="0.1" class="mt-1 w-full rounded border px-3 py-2" bind:value={driveDistance} /></label>
		<label class="block">Latitude<input type="number" step="any" class="mt-1 w-full rounded border px-3 py-2" bind:value={latitude} /></label>
		<label class="block">Longitude<input type="number" step="any" class="mt-1 w-full rounded border px-3 py-2" bind:value={longitude} /></label>
		<label class="block">Kid-friendliness (1–4)<input type="number" min="1" max="4" class="mt-1 w-full rounded border px-3 py-2" bind:value={kidLevel} /></label>
		<label class="block">Difficulty (1–4)<input type="number" min="1" max="4" class="mt-1 w-full rounded border px-3 py-2" bind:value={difficulty} /></label>
		<label class="block">Rating (1–5)<input type="number" min="1" max="5" class="mt-1 w-full rounded border px-3 py-2" bind:value={rating} /></label>
		<label class="block">Cost
			<select class="mt-1 w-full rounded border px-3 py-2" bind:value={costLevel}>
				<option value="">Not set</option>
				<option value="free">Free</option>
				<option value="low">Low</option>
				<option value="moderate">Moderate</option>
				<option value="high">High</option>
			</select>
		</label>
		<label class="block sm:col-span-2">External URL<input class="mt-1 w-full rounded border px-3 py-2" bind:value={externalUrl} inputmode="url" /></label>
		<label class="block sm:col-span-2">Kid notes<textarea class="mt-1 w-full rounded border px-3 py-2" rows="2" bind:value={kidNotes}></textarea></label>
		<label class="block sm:col-span-2">Seasonal notes<textarea class="mt-1 w-full rounded border px-3 py-2" rows="2" bind:value={seasonalNotes}></textarea></label>
	</div>

	<div class="space-y-3 rounded-xl border bg-white p-4">
		<p class="font-semibold">Activities</p>
		<div class="flex flex-wrap gap-3">
			{#each activities as activity (activity.id)}
				<label class="flex items-center gap-1"><input type="checkbox" bind:group={selectedActivities} value={activity.slug} /> <ActivityIcon {activity} size={14} /> {activity.name}</label>
			{/each}
		</div>
		<p class="font-semibold">Seasons</p>
		<div class="flex flex-wrap gap-3">
			{#each ['spring', 'summer', 'fall', 'winter'] as season (season)}
				<label class="flex items-center gap-1"><input type="checkbox" bind:group={seasons} value={season} /> {season}</label>
			{/each}
		</div>
		<div class="flex flex-wrap gap-4 text-sm">
			<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasRestrooms} /> <Toilet size={16} aria-hidden="true" /> Restrooms</label>
			<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasWaterWading} /> <Droplets size={16} aria-hidden="true" /> Water / wading</label>
			<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasShade} /> <Umbrella size={16} aria-hidden="true" /> Shade</label>
			<label class="flex items-center gap-1"><input type="checkbox" bind:checked={hasCellService} /> <Signal size={16} aria-hidden="true" /> Cell service</label>
			<label class="flex items-center gap-1"><input type="checkbox" bind:checked={winterClosure} /> <Snowflake size={16} aria-hidden="true" /> Winter closure</label>
			<label class="flex items-center gap-1"><input type="checkbox" bind:checked={isFavorite} /> <Star size={16} aria-hidden="true" /> Favorite</label>
		</div>
	</div>

	<div class="rounded-xl border bg-white p-4">
		<h2 class="mb-2 inline-flex items-center gap-1 font-semibold"><MapPin size={18} aria-hidden="true" /> Map pin (fallback)</h2>
		<PinDropPicker bind:latitude bind:longitude onpick={() => {}} />
	</div>

	<button class="w-full rounded bg-emerald-700 px-4 py-3 text-white">{initial ? 'Save changes' : 'Add place'}</button>
</form>
