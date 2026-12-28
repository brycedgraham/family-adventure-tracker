import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import * as exifr from 'exifr';
import { photosDir } from '../db';

export interface ExifData {
	latitude: number | null;
	longitude: number | null;
	taken_at: string | null;
}

export async function inspectExif(buffer: Buffer): Promise<ExifData> {
	try {
		const parsed = (await exifr.parse(buffer, { gps: true })) as Record<string, unknown> | null;
		if (!parsed) return { latitude: null, longitude: null, taken_at: null };
		const latitude = typeof parsed.latitude === 'number' ? parsed.latitude : null;
		const longitude = typeof parsed.longitude === 'number' ? parsed.longitude : null;
		const dateValue = parsed.DateTimeOriginal ?? parsed.CreateDate ?? parsed.ModifyDate;
		const taken_at = dateValue instanceof Date ? dateValue.toISOString() : typeof dateValue === 'string' ? dateValue : null;
		return { latitude, longitude, taken_at };
	} catch {
		return { latitude: null, longitude: null, taken_at: null };
	}
}

export interface ProcessedPhoto {
	filename: string;
	thumbnail_filename: string;
	taken_at: string | null;
	latitude: number | null;
	longitude: number | null;
}

export async function processPhoto(
	buffer: Buffer,
	dir: string = photosDir()
): Promise<ProcessedPhoto> {
	mkdirSync(dir, { recursive: true });
	const exif = await inspectExif(buffer);
	const base = randomUUID();
	const filename = `${base}.webp`;
	const thumbnail_filename = `${base}-thumb.webp`;
	await sharp(buffer)
		.rotate()
		.resize({ width: 1600, withoutEnlargement: true })
		.webp({ quality: 82 })
		.toFile(join(dir, filename));
	await sharp(buffer)
		.rotate()
		.resize({ width: 400, withoutEnlargement: true })
		.webp({ quality: 82 })
		.toFile(join(dir, thumbnail_filename));
	return { filename, thumbnail_filename, ...exif };
}
