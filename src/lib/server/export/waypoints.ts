import type { Place } from '#lib/types/types.ts';

export function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export function waypointDescription(place: Place): string {
	const parts: string[] = [];
	if (place.drive_time_minutes != null) parts.push(`Drive time: ${place.drive_time_minutes} min`);
	if (place.drive_distance_miles != null) parts.push(`Distance: ${place.drive_distance_miles} mi`);
	parts.push(`Kid-friendliness: ${place.kid_friendly_level}/4`);
	parts.push(`Difficulty: ${place.difficulty_level}/4`);
	if (place.rating != null) parts.push(`Rating: ${place.rating}/5`);
	if (place.cost_level) parts.push(`Cost: ${place.cost_level}`);
	parts.push(`Seasons: ${place.seasonality.join(', ')}`);
	if (place.winter_closure) parts.push('Winter closure');
	if (place.kid_notes) parts.push(`Kid notes: ${place.kid_notes}`);
	if (place.seasonal_notes) parts.push(`Seasonal notes: ${place.seasonal_notes}`);
	if (place.description) parts.push(place.description);
	return parts.join(' | ');
}

export function buildGpx(places: Place[]): string {
	const points = places
		.filter((place) => place.latitude != null && place.longitude != null)
		.map(
			(place) => `  <wpt lat="${place.latitude}" lon="${place.longitude}">
    <name>${escapeXml(place.name)}</name>
    <desc>${escapeXml(waypointDescription(place))}</desc>
    ${place.address ? `<addr>${escapeXml(place.address)}</addr>` : ''}
    ${place.external_url ? `<url>${escapeXml(place.external_url)}</url>` : ''}
  </wpt>`
		)
		.join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Family Adventure Tracker" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>Family Adventure Tracker</name></metadata>
${points}
</gpx>
`;
}

export function buildKml(places: Place[]): string {
	const placemarks = places
		.filter((place) => place.latitude != null && place.longitude != null)
		.map(
			(place) => `    <Placemark>
      <name>${escapeXml(place.name)}</name>
      <description>${escapeXml(waypointDescription(place))}</description>
      <Point><coordinates>${place.longitude},${place.latitude},0</coordinates></Point>
    </Placemark>`
		)
		.join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Family Adventure Tracker</name>
${placemarks}
  </Document>
</kml>
`;
}
