import { describe, expect, it } from 'vitest';
import { parseGoogleMapsUrl, resolveMapsLink } from '#lib/server/maps/parse.ts';

describe('Google Maps URL parsing', () => {
	it('parses @lat,lng viewport URLs', () => {
		expect(parseGoogleMapsUrl('https://www.google.com/maps/@40.7128,-74.006,17z')).toMatchObject({ latitude: 40.7128, longitude: -74.006 });
	});
	it('parses !3d!4d encoded URLs', () => {
		expect(parseGoogleMapsUrl('https://www.google.com/maps/place/X/data=!3d45.5!4d-122.6')).toMatchObject({ latitude: 45.5, longitude: -122.6, name: 'X' });
	});
	it('parses q= coordinate URLs', () => {
		expect(parseGoogleMapsUrl('https://www.google.com/maps?q=34.05,-118.24')).toMatchObject({ latitude: 34.05, longitude: -118.24 });
	});
	it('decodes /place/ names', () => {
		const parsed = parseGoogleMapsUrl('https://www.google.com/maps/place/Mt.+Rainier+National+Park/@46.85,-121.76,10z');
		expect(parsed?.name).toBe('Mt. Rainier National Park');
	});
	it('returns null for URLs without coordinates', () => {
		expect(parseGoogleMapsUrl('https://example.com/no-coords')).toBeNull();
	});
	it('follows shortened links server-side', async () => {
		const mockFetch = async (_input: string, _init?: RequestInit) => {
			const response = new Response('');
			Object.defineProperty(response, 'url', {
				value: 'https://www.google.com/maps/place/Shortened+Spot/@47.1,-122.2,15z'
			});
			return response;
		};
		const resolved = await resolveMapsLink('https://maps.app.goo.gl/abc123', mockFetch as typeof fetch);
		expect(resolved).toMatchObject({ latitude: 47.1, longitude: -122.2, name: 'Shortened Spot' });
	});
});
