<script lang="ts">
	import { onMount } from 'svelte';
	import type { LayerGroup, Map as LeafletMap, TileLayer } from 'leaflet';
	import type { Place } from '#lib/types/types.ts';

	interface Props {
		places: Place[];
	}
	let { places }: Props = $props();
	let container: HTMLDivElement;
	let map: LeafletMap | null = null;
	let osmLayer: TileLayer | null = null;
	let topoLayer: TileLayer | null = null;
	let markerLayer: LayerGroup | null = null;
	let activeLayer: 'osm' | 'topo' = $state('osm');

	function switchLayer(layer: 'osm' | 'topo') {
		if (!map || !osmLayer || !topoLayer) return;
		activeLayer = layer;
		if (layer === 'osm') {
			if (map.hasLayer(topoLayer)) map.removeLayer(topoLayer);
			if (!map.hasLayer(osmLayer)) map.addLayer(osmLayer);
		} else {
			if (map.hasLayer(osmLayer)) map.removeLayer(osmLayer);
			if (!map.hasLayer(topoLayer)) map.addLayer(topoLayer);
		}
	}

	function renderMarkers() {
		if (!map || !markerLayer) return;
		markerLayer.clearLayers();
		import('leaflet').then(({ divIcon, marker }) => {
			if (!map || !markerLayer) return;
			for (const place of places) {
				if (place.latitude == null || place.longitude == null) continue;
				const google = `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
				const apple = `https://maps.apple.com/?ll=${place.latitude},${place.longitude}`;
				// Leaflet popups are raw HTML, so keep the popup text-only and draw the
				// pin with an inline Lucide MapPin SVG (same path as @lucide/svelte).
				const popup = `<strong>${place.name}</strong><br/>${place.drive_time_minutes != null ? `Drive: ${place.drive_time_minutes} min · ` : ''}Kid ${place.kid_friendly_level}/4 · Difficulty ${place.difficulty_level}/4${place.winter_closure ? '<br/>Winter closure' : ''}<br/><a href="${google}" target="_blank" rel="noreferrer">Google Maps</a> · <a href="${apple}" target="_blank" rel="noreferrer">Apple Maps</a> · <a href="/places/${place.id}">Details</a>`;
				marker([place.latitude, place.longitude], {
					icon: divIcon({
						className: 'fat-pin',
						html: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></svg>',
						iconSize: [28, 28]
					})
				}).addTo(markerLayer).bindPopup(popup);
			}
		});
	}

	$effect(() => {
		places;
		renderMarkers();
	});

	onMount(() => {
		void (async () => {
			const leaflet = await import('leaflet');
			map = leaflet.map(container).setView([39.8283, -98.5795], 4);
			osmLayer = leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution: '&copy; OpenStreetMap contributors'
			});
			topoLayer = leaflet.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
				attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | style: &copy; OpenTopoMap'
			});
			osmLayer.addTo(map);
			markerLayer = leaflet.layerGroup().addTo(map);
			renderMarkers();
		})();
		return () => {
			map?.remove();
			map = null;
		};
	});
</script>

<div class="space-y-2">
	<div class="flex gap-2" role="group" aria-label="Map layer">
		<button class="rounded px-3 py-1 {activeLayer === 'osm' ? 'bg-emerald-700 text-white' : 'bg-white'}" onclick={() => switchLayer('osm')}>OpenStreetMap</button>
		<button class="rounded px-3 py-1 {activeLayer === 'topo' ? 'bg-emerald-700 text-white' : 'bg-white'}" onclick={() => switchLayer('topo')}>OpenTopoMap</button>
	</div>
	<div bind:this={container} class="h-[60vh] w-full rounded-xl border" aria-label="Places map"></div>
</div>
