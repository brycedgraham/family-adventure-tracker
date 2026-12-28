import { describe, expect, it, afterEach } from 'vitest';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { inspectExif, processPhoto } from '#lib/server/media/process.ts';

let dir: string | null = null;
afterEach(() => {
	if (dir) rmSync(dir, { recursive: true, force: true });
	dir = null;
});

describe('photo processing', () => {
	it('writes WebP display and thumbnail files', async () => {
		dir = mkdtempSync(join(tmpdir(), 'fat-media-'));
		const buffer = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 20, g: 120, b: 40 } } }).png().toBuffer();
		const processed = await processPhoto(buffer, dir);
		expect(processed.filename.endsWith('.webp')).toBe(true);
		expect(processed.thumbnail_filename.endsWith('-thumb.webp')).toBe(true);
		expect(existsSync(join(dir, processed.filename))).toBe(true);
		expect(existsSync(join(dir, processed.thumbnail_filename))).toBe(true);
		const thumb = await sharp(join(dir, processed.thumbnail_filename)).metadata();
		expect(thumb.format).toBe('webp');
		expect(thumb.width).toBeLessThanOrEqual(400);
	});

	it('returns null GPS for images without EXIF', async () => {
		const buffer = await sharp({ create: { width: 100, height: 100, channels: 3, background: '#fff' } }).png().toBuffer();
		await expect(inspectExif(buffer)).resolves.toEqual({ latitude: null, longitude: null, taken_at: null });
	});
});
