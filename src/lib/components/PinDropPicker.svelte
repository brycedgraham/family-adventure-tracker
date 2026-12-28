<script lang="ts">
	import { onMount } from 'svelte';
	import { MapPin } from '@lucide/svelte';
	import type { Map as LeafletMap, Marker } from 'leaflet';

	interface Props {
		latitude: number | null;
		longitude: number | null;
		onpick: (latitude: number, longitude: number) => void;
	}
	let { latitude = $bindable(), longitude = $bindable(), onpick }: Props = $props();
	let container: HTMLDivElement;
	let map: LeafletMap | null = null;
	let marker: Marker | null = null;

	onMount(() => {
		void (async () => {
			const leaflet = await import('leaflet');
			map = leaflet.map(container).setView(
				latitude != null && longitude != null ? [latitude, longitude] : [39.8283, -98.5795],
				latitude != null && longitude != null ? 12 : 4
			);
			leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution: '&copy; OpenStreetMap contributors'
			}).addTo(map);
			if (latitude != null && longitude != null) {
				marker = leaflet.marker([latitude, longitude]).addTo(map);
			}
			map.on('click', (event) => {
				latitude = event.latlng.lat;
				longitude = event.latlng.lng;
				if (marker) marker.setLatLng(event.latlng);
				else if (map) marker = leaflet.marker(event.latlng).addTo(map);
				onpick(latitude, longitude);
			});
		})();
		return () => {
			map?.remove();
			map = null;
		};
	});
</script>

<p class="inline-flex items-center gap-1 text-sm text-slate-600"><MapPin size={16} aria-hidden="true" /> Tap the map to drop a pin for unmarked trailheads.</p>
<div bind:this={container} class="h-64 w-full rounded-xl border" aria-label="Pin drop map"></div>
