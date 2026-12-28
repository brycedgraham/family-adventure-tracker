<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { Map, Mountain, Plus, Settings, WifiOff } from '@lucide/svelte';
	import '../app.css';

	let { children }: { children: Snippet } = $props();

	let online = $state(true);

	onMount(() => {
		online = navigator.onLine;
		const update = () => (online = navigator.onLine);
		window.addEventListener('online', update);
		window.addEventListener('offline', update);
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker.register('/sw.js').catch(() => {});
		}
		return () => {
			window.removeEventListener('online', update);
			window.removeEventListener('offline', update);
		};
	});
</script>

<header class="border-b bg-emerald-800 text-white">
	<nav class="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
		<a href="/" class="inline-flex items-center gap-2 text-lg font-bold"><Mountain size={22} aria-hidden="true" /> Family Adventure Tracker</a>
		<div class="flex gap-4 text-sm">
			<a href="/" class="inline-flex items-center gap-1"><Map size={16} aria-hidden="true" /> Places</a>
			<a href="/places/new" class="inline-flex items-center gap-1"><Plus size={16} aria-hidden="true" /> Add Place</a>
			<a href="/settings" class="inline-flex items-center gap-1"><Settings size={16} aria-hidden="true" /> Settings</a>
		</div>
	</nav>
</header>
{#if !online}
	<p class="inline-flex w-full items-center justify-center gap-2 bg-amber-200 px-4 py-2 text-center text-sm" role="status"><WifiOff size={16} aria-hidden="true" /> Offline Mode (Read-Only) — showing cached places.</p>
{/if}
<main class="mx-auto max-w-5xl px-4 py-6">
	{@render children()}
</main>
