<script lang="ts">
	import { onMount } from 'svelte';
	import { ICON_OPTIONS } from '#lib/icons.ts';
	import ActivityIcon from '#lib/components/ActivityIcon.svelte';
	import type { Activity } from '#lib/types/types.ts';

	let activities = $state<Activity[]>([]);
	let slug = $state('');
	let name = $state('');
	let icon = $state('');
	let color = $state('');
	let message = $state('');
	let preview = $state<unknown>(null);
	let importText = $state('');

	async function loadActivities() {
		const response = await fetch('/api/activities');
		const data = await response.json();
		activities = data.activities;
	}

	onMount(loadActivities);

	async function createActivity(event: SubmitEvent) {
		event.preventDefault();
		const response = await fetch('/api/activities', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ slug, name, icon: icon || null, color: color || null })
		});
		if (response.ok) {
			slug = '';
			name = '';
			icon = '';
			color = '';
			await loadActivities();
		} else {
			message = 'Could not create activity tag.';
		}
	}

	async function deleteActivity(id: number) {
		await fetch(`/api/activities/${id}`, { method: 'DELETE' });
		await loadActivities();
	}

	function onImportFile(event: Event) {
		const file = (event.target as HTMLInputElement).files?.[0];
		if (!file) return;
		void file.text().then((text) => {
			importText = text;
			preview = null;
		});
	}

	async function runImport(mode: 'dry-run' | 'merge' | 'replace') {
		if (!importText) return;
		const response = await fetch(`/api/import?mode=${mode}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: importText
		});
		const data = await response.json();
		if (response.ok) {
			preview = data;
			message = `${mode}: added ${data.added_places} places, updated ${data.updated_places}, unchanged ${data.unchanged_places}.`;
		} else {
			preview = null;
			message = data.error ?? 'Import failed.';
		}
	}
</script>

<div class="space-y-8">
	<section class="space-y-3">
		<h1 class="text-2xl font-bold">Settings</h1>
		<h2 class="text-xl font-semibold">Activity tags</h2>
		<ul class="space-y-2">
			{#each activities as activity (activity.id)}
				<li class="flex items-center justify-between rounded-xl border bg-white px-4 py-3">
					<span class="inline-flex items-center gap-2"><ActivityIcon {activity} /> {activity.name} <code class="text-sm text-slate-500">{activity.slug}</code></span>
					<button class="text-sm underline" onclick={() => deleteActivity(activity.id)}>Delete</button>
				</li>
			{/each}
		</ul>
		<form onsubmit={createActivity} class="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-4">
			<label class="block text-sm">Slug<input class="mt-1 w-full rounded border px-2 py-1" required bind:value={slug} placeholder="hiking" /></label>
			<label class="block text-sm">Name<input class="mt-1 w-full rounded border px-2 py-1" required bind:value={name} /></label>
			<label class="block text-sm">Icon
				<select class="mt-1 w-full rounded border px-2 py-1" bind:value={icon}>
					<option value="">None (fallback)</option>
					{#each ICON_OPTIONS as option (option.value)}
						<option value={option.value}>{option.label}</option>
					{/each}
				</select>
			</label>
			<div class="flex items-center gap-2 text-sm" aria-live="polite"><ActivityIcon activity={icon || null} /> Preview</div>
			<label class="block text-sm">Color<input class="mt-1 w-full rounded border px-2 py-1" bind:value={color} /></label>
			<button class="rounded bg-emerald-700 px-3 py-2 text-white sm:col-span-4">Add tag</button>
		</form>
	</section>

	<section class="space-y-3 rounded-xl border bg-white p-4">
		<h2 class="text-xl font-semibold">Import / Export</h2>
		<p><a class="underline" href="/api/export/json">Download JSON export (schema_version 1)</a></p>
		<label class="block text-sm">Import file (JSON)
			<input type="file" accept="application/json" class="mt-1 block" onchange={onImportFile} />
		</label>
		<div class="flex flex-wrap gap-2">
			<button class="rounded bg-slate-700 px-3 py-2 text-white" onclick={() => runImport('dry-run')}>Dry-run preview</button>
			<button class="rounded bg-emerald-700 px-3 py-2 text-white" onclick={() => runImport('merge')}>Merge import</button>
			<button class="rounded bg-red-700 px-3 py-2 text-white" onclick={() => runImport('replace')}>Replace import</button>
		</div>
		{#if preview}<pre class="overflow-auto rounded bg-slate-50 p-3 text-sm">{JSON.stringify(preview, null, 2)}</pre>{/if}
	</section>
	{#if message}<p role="status">{message}</p>{/if}
</div>
