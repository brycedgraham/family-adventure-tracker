export interface ParsedMapsLocation {
	latitude: number;
	longitude: number;
	name: string | null;
}

function inRange(latitude: number, longitude: number): boolean {
	return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

function decode(value: string): string {
	try {
		return decodeURIComponent(value.replace(/\+/g, ' '));
	} catch {
		return value.replace(/\+/g, ' ');
	}
}

export function parseGoogleMapsUrl(input: string): ParsedMapsLocation | null {
	let url: URL;
	try {
		url = new URL(input);
	} catch {
		return null;
	}
	const text = `${url.pathname} ${url.search}`;

	const viewport = text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
	const encoded = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
	const coordParams = ['q', 'query', 'destination', 'll', 'center'].map((k) => url.searchParams.get(k)).find(Boolean);
	const coordParam = coordParams?.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);

	const coords =
		viewport ?? encoded ?? (coordParam ? [coordParam[0], coordParam[1], coordParam[2]] : null);
	if (!coords) return null;
	const latitude = Number(coords[1]);
	const longitude = Number(coords[2]);
	if (!inRange(latitude, longitude)) return null;

	let name: string | null = null;
	const placeSegment = url.pathname.match(/\/place\/([^/@?]+)/);
	if (placeSegment) name = decode(placeSegment[1]);
	if (!name) {
		const encodedName = text.match(/!2s([^!]+)/);
		if (encodedName) name = decode(encodedName[1]);
	}
	if (!name) {
		const q = url.searchParams.get('q') ?? url.searchParams.get('query');
		if (q && !/^-?\d/.test(q.trim())) name = decode(q);
	}
	return { latitude, longitude, name };
}

export async function resolveMapsLink(
	input: string,
	fetchFn: typeof fetch = fetch
): Promise<ParsedMapsLocation & { resolved_url: string }> {
	const direct = parseGoogleMapsUrl(input);
	// Shortened links carry no coordinates; follow redirects server-side.
	const isShort = /maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/k\/gm\/|maps\.google\.com\/url/.test(input);
	if (!isShort && direct) return { ...direct, resolved_url: input };
	let resolvedUrl = input;
	try {
		const response = await fetchFn(input, {
			redirect: 'follow',
			headers: { 'User-Agent': 'FamilyAdventureTracker/1.0' },
			signal: AbortSignal.timeout(10_000)
		});
		resolvedUrl = response.url || input;
		await response.text().catch(() => '');
	} catch {
		if (direct) return { ...direct, resolved_url: input };
		throw new Error('Could not resolve Google Maps link');
	}
	const parsed = parseGoogleMapsUrl(resolvedUrl) ?? direct;
	if (!parsed) throw new Error('Could not extract coordinates from Google Maps link');
	return { ...parsed, resolved_url: resolvedUrl };
}
