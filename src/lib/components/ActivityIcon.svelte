<script lang="ts">
	import { resolveActivityIcon } from '#lib/icons.ts';
	import type { Activity } from '#lib/types/types.ts';

	interface Props {
		activity?: Pick<Activity, 'slug' | 'name' | 'icon'> | string | null;
		size?: number | string;
		class?: string;
	}
	let { activity = null, size = 16, class: className }: Props = $props();

	const IconComponent = $derived(resolveActivityIcon(activity));
</script>

<IconComponent {size} class={className} aria-hidden="true" />
