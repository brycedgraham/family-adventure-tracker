<script lang="ts">
	import { goto } from '$app/navigation';
	import PlaceForm from '#lib/components/PlaceForm.svelte';

	let { data } = $props();

	async function update(payload: Record<string, unknown>) {
		const response = await fetch(`/api/places/${data.place.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(payload)
		});
		if (response.ok) await goto(`/places/${data.place.id}`);
		else alert('Could not save changes.');
	}
</script>

<h1 class="mb-4 text-2xl font-bold">Edit {data.place.name}</h1>
<PlaceForm initial={data.place} activities={data.activities} onsubmit={update} />
