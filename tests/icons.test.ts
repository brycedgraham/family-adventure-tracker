import { describe, expect, it } from 'vitest';
import {
	FALLBACK_ICON,
	ICON_OPTIONS,
	SUPPORTED_ICONS,
	resolveActivityIcon,
	resolveIcon
} from '#lib/icons.ts';
import { DEFAULT_ACTIVITIES } from '#lib/server/db/index.ts';

describe('activity icon resolution', () => {
	it('resolves all nine seeded activities by slug', () => {
		for (const activity of DEFAULT_ACTIVITIES) {
			expect(resolveActivityIcon(activity.slug)).not.toBe(FALLBACK_ICON);
		}
	});

	it('prefers the stored icon, then slug, then display name', () => {
		expect(resolveActivityIcon({ slug: 'hiking', name: 'Hiking', icon: 'fish' })).toBe(
			resolveActivityIcon('fish')
		);
		expect(resolveActivityIcon({ slug: 'hiking', name: 'Hiking', icon: null })).toBe(
			resolveActivityIcon('mountain')
		);
		expect(resolveActivityIcon({ slug: 'custom', name: 'Winter Sports', icon: null })).toBe(
			resolveActivityIcon('snowflake')
		);
	});

	it('accepts kebab-case, PascalCase, and unknown values', () => {
		expect(resolveIcon('waves-horizontal')).toBe(resolveIcon('WavesHorizontal'));
		expect(resolveIcon('no-such-icon')).toBeNull();
		expect(resolveActivityIcon('no-such-icon')).toBe(FALLBACK_ICON);
		expect(resolveActivityIcon(null)).toBe(FALLBACK_ICON);
		expect(resolveActivityIcon(undefined)).toBe(FALLBACK_ICON);
	});

	it('seeds every default activity with a supported icon name', () => {
		for (const activity of DEFAULT_ACTIVITIES) {
			expect(SUPPORTED_ICONS[activity.icon]).toBeDefined();
		}
	});

	it('resolves icons used by imported activities (trees, target, backpack, waves, utensils)', () => {
		expect(resolveIcon('trees')).not.toBeNull();
		expect(resolveIcon('target')).not.toBeNull();
		expect(resolveIcon('backpack')).not.toBeNull();
		expect(resolveIcon('waves')).toBe(resolveIcon('waves-horizontal'));
		expect(resolveIcon('utensils')).toBe(resolveIcon('utensils-crossed'));
		for (const activity of [
			{ slug: 'playground', name: 'Playground', icon: 'trees' },
			{ slug: 'hunting', name: 'Hunting', icon: 'target' },
			{ slug: 'backpacking', name: 'Backpacking', icon: 'backpack' },
			{ slug: 'kayaking', name: 'Kayaking', icon: 'waves' },
			{ slug: 'dining', name: 'Dining', icon: 'utensils' }
		]) {
			expect(resolveActivityIcon(activity)).not.toBe(FALLBACK_ICON);
		}
	});

	it('resolves the six non-seeded activity slugs by slug alone', () => {
		for (const slug of ['walking', 'snowshoeing', 'hunting', 'backpacking', 'biking', 'kayaking']) {
			expect(resolveActivityIcon(slug)).not.toBe(FALLBACK_ICON);
		}
	});

	it('exposes the supported icon names for the tag manager selector', () => {
		expect(ICON_OPTIONS.map((option) => option.value)).toEqual(Object.keys(SUPPORTED_ICONS));
		expect(ICON_OPTIONS.length).toBeGreaterThan(0);
	});
});
