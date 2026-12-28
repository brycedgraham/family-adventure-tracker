<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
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
		<a href="/" class="text-lg font-bold">🏔️ Family Adventure Tracker</a>
		<div class="flex gap-4 text-sm">
			<a href="/">Places</a>
			<a href="/places/new">Add Place</a>
			<a href="/settings">Settings</a>
		</div>
	</nav>
</header>
{#if !online}
	<p class="bg-amber-200 px-4 py-2 text-center text-sm" role="status">Offline Mode (Read-Only) — showing cached places.</p>
{/if}
<main class="mx-auto max-w-5xl px-4 py-6">
	{@render children()}
</main>
