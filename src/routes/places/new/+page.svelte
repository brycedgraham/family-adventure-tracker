<script lang="ts">
	import { goto } from '$app/navigation';
	import PlaceForm from '#lib/components/PlaceForm.svelte';

	let { data } = $props();

	async function create(payload: Record<string, unknown>) {
		const response = await fetch('/api/places', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(payload)
		});
		if (response.ok) {
			const created = await response.json();
			await goto(`/places/${created.id}`);
		} else {
			alert('Could not create place. Check required fields.');
		}
	}
</script>

<h1 class="mb-4 text-2xl font-bold">Add place</h1>
<PlaceForm initial={null} activities={data.activities} onsubmit={create} />
