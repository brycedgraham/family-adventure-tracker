<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { Baby, Car, Droplets, Gauge, MapPin, Signal, Snowflake, Toilet, Umbrella } from '@lucide/svelte';
	import type { VisitLog } from '#lib/types/types.ts';

	let { data } = $props();
	let visitedAt = $state(new Date().toISOString().slice(0, 10));
	let conditions = $state('');
	let notes = $state('');
	let editingVisit = $state<VisitLog | null>(null);
	let editVisitedAt = $state('');
	let editConditions = $state('');
	let editNotes = $state('');
	let photoFile: File | null = $state(null);
	let photoCaption = $state('');
	let photoCover = $state(false);
	let message = $state('');

	async function addVisit(event: SubmitEvent) {
		event.preventDefault();
		const response = await fetch(`/api/places/${data.place.id}/visits`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ visited_at: visitedAt, conditions: conditions || null, notes: notes || null })
		});
		if (response.ok) {
			conditions = '';
			notes = '';
			await invalidateAll();
		} else {
			message = 'Could not add visit log.';
		}
	}

	async function saveVisitEdit(event: SubmitEvent) {
		event.preventDefault();
		if (!editingVisit) return;
		await fetch(`/api/places/${data.place.id}/visits/${editingVisit.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ visited_at: editVisitedAt, conditions: editConditions || null, notes: editNotes || null })
		});
		editingVisit = null;
		await invalidateAll();
	}

	async function deleteVisit(id: string) {
		await fetch(`/api/places/${data.place.id}/visits/${id}`, { method: 'DELETE' });
		await invalidateAll();
	}

	async function uploadPhoto(event: SubmitEvent) {
		event.preventDefault();
		if (!photoFile) return;
		const form = new FormData();
		form.append('file', photoFile);
		form.append('caption', photoCaption);
		form.append('is_cover', photoCover ? '1' : '0');
		const response = await fetch(`/api/places/${data.place.id}/photos`, { method: 'POST', body: form });
		if (response.ok) {
			photoFile = null;
			photoCaption = '';
			photoCover = false;
			message = 'Photo uploaded.';
			await invalidateAll();
		} else {
			message = 'Photo upload failed.';
		}
	}

	async function makeCover(photoId: string) {
		await fetch(`/api/places/${data.place.id}/photos/${photoId}`, { method: 'PATCH' });
		await invalidateAll();
	}

	async function deletePhoto(photoId: string) {
		await fetch(`/api/places/${data.place.id}/photos/${photoId}`, { method: 'DELETE' });
		await invalidateAll();
	}

	async function deletePlace() {
		if (!confirm(`Delete "${data.place.name}"?`)) return;
		await fetch(`/api/places/${data.place.id}`, { method: 'DELETE' });
		await goto('/');
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-3xl font-bold">{data.place.name}</h1>
			<p class="mt-1 text-slate-600">{data.place.description ?? ''}</p>
		</div>
		<div class="flex gap-2">
			<a class="rounded bg-white px-3 py-2" href={`/places/${data.place.id}/edit`}>Edit</a>
			<button class="rounded bg-red-100 px-3 py-2 text-red-800" onclick={deletePlace}>Delete</button>
		</div>
	</div>

	<div class="grid gap-2 rounded-xl border bg-white p-4 text-sm sm:grid-cols-2">
		<p class="inline-flex items-center gap-1"><Car size={16} aria-hidden="true" /> Drive time: {data.place.drive_time_minutes ?? '—'} min{#if data.place.drive_distance_miles != null} · {data.place.drive_distance_miles} mi{/if}</p>
		<p class="flex flex-wrap items-center gap-x-3 gap-y-1"><span class="inline-flex items-center gap-1"><Baby size={16} aria-hidden="true" /> Kid-friendliness: {data.place.kid_friendly_level}/4</span><span class="inline-flex items-center gap-1"><Gauge size={16} aria-hidden="true" /> Difficulty: {data.place.difficulty_level}/4</span></p>
		<p class="inline-flex items-center gap-1">Seasons: {data.place.seasonality.join(', ')}{#if data.place.winter_closure}<span class="inline-flex items-center gap-1 text-amber-700"><Snowflake size={16} aria-hidden="true" /> Winter closure</span>{/if}</p>
		<p class="flex flex-wrap items-center gap-x-3 gap-y-1">Amenities: {#if data.place.has_restrooms}<span class="inline-flex items-center gap-1"><Toilet size={16} aria-hidden="true" /> Restrooms</span>{/if}{#if data.place.has_water_wading}<span class="inline-flex items-center gap-1"><Droplets size={16} aria-hidden="true" /> Water/wading</span>{/if}{#if data.place.has_shade}<span class="inline-flex items-center gap-1"><Umbrella size={16} aria-hidden="true" /> Shade</span>{/if}{#if data.place.has_cell_service}<span class="inline-flex items-center gap-1"><Signal size={16} aria-hidden="true" /> Cell service</span>{/if}</p>
		{#if data.place.kid_notes}<p class="sm:col-span-2">Kid notes: {data.place.kid_notes}</p>{/if}
		{#if data.place.seasonal_notes}<p class="sm:col-span-2">Seasonal notes: {data.place.seasonal_notes}</p>{/if}
		{#if data.place.latitude != null && data.place.longitude != null}
			<p class="inline-flex flex-wrap items-center gap-1 sm:col-span-2"><MapPin size={16} aria-hidden="true" /> {data.place.latitude}, {data.place.longitude} · <a class="underline" href={`https://www.google.com/maps/search/?api=1&query=${data.place.latitude},${data.place.longitude}`} target="_blank" rel="noreferrer">Google Maps</a> · <a class="underline" href={`https://maps.apple.com/?ll=${data.place.latitude},${data.place.longitude}`} target="_blank" rel="noreferrer">Apple Maps</a></p>
		{/if}
	</div>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Photos</h2>
		{#if data.place.photos.length}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
				{#each data.place.photos as photo (photo.id)}
					<div class="space-y-1">
						<img src={`/photos/${photo.thumbnail_filename}`} alt={photo.caption ?? data.place.name} class="h-40 w-full rounded-lg object-cover" />
						<p class="text-xs">{photo.caption ?? ''}{#if photo.is_cover} · Cover{/if}</p>
						<div class="flex gap-2 text-xs">
							<button class="underline" onclick={() => makeCover(photo.id)}>Set cover</button>
							<button class="underline" onclick={() => deletePhoto(photo.id)}>Delete</button>
						</div>
					</div>
				{/each}
			</div>
		{:else}
			<p class="text-slate-500">No photos yet.</p>
		{/if}
		<form onsubmit={uploadPhoto} class="flex flex-wrap items-end gap-2 rounded-xl border bg-white p-4">
			<label class="block text-sm">Photo<input type="file" accept="image/*" class="mt-1 block" onchange={(e) => (photoFile = (e.target as HTMLInputElement).files?.[0] ?? null)} /></label>
			<label class="block text-sm">Caption<input class="mt-1 block rounded border px-2 py-1" bind:value={photoCaption} /></label>
			<label class="flex items-center gap-1 text-sm"><input type="checkbox" bind:checked={photoCover} /> Cover</label>
			<button class="rounded bg-emerald-700 px-3 py-2 text-white">Upload</button>
		</form>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Visit log</h2>
		{#if data.visits.length}
			<ul class="space-y-2">
				{#each data.visits as visit (visit.id)}
					<li class="rounded-xl border bg-white p-4">
						<p class="font-medium">{visit.visited_at}</p>
						{#if visit.conditions}<p>{visit.conditions}</p>{/if}
						{#if visit.notes}<p class="text-slate-600">{visit.notes}</p>{/if}
						<div class="mt-2 flex gap-3 text-sm">
							<button class="underline" onclick={() => { editingVisit = visit; editVisitedAt = visit.visited_at; editConditions = visit.conditions ?? ''; editNotes = visit.notes ?? ''; }}>Edit</button>
							<button class="underline" onclick={() => deleteVisit(visit.id)}>Delete</button>
						</div>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="text-slate-500">No visits logged yet.</p>
		{/if}
		{#if editingVisit}
			<form onsubmit={saveVisitEdit} class="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-3">
				<label class="block text-sm">Date<input type="date" class="mt-1 w-full rounded border px-2 py-1" bind:value={editVisitedAt} /></label>
				<label class="block text-sm">Conditions<input class="mt-1 w-full rounded border px-2 py-1" bind:value={editConditions} /></label>
				<label class="block text-sm">Notes<input class="mt-1 w-full rounded border px-2 py-1" bind:value={editNotes} /></label>
				<button class="rounded bg-emerald-700 px-3 py-2 text-white sm:col-span-3">Save visit</button>
			</form>
		{/if}
		<form onsubmit={addVisit} class="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-3">
			<label class="block text-sm">Date<input type="date" class="mt-1 w-full rounded border px-2 py-1" required bind:value={visitedAt} /></label>
			<label class="block text-sm">Conditions<input class="mt-1 w-full rounded border px-2 py-1" bind:value={conditions} /></label>
			<label class="block text-sm">Notes<input class="mt-1 w-full rounded border px-2 py-1" bind:value={notes} /></label>
			<button class="rounded bg-emerald-700 px-3 py-2 text-white sm:col-span-3">Add visit</button>
		</form>
	</section>
	{#if message}<p role="status">{message}</p>{/if}
</div>
