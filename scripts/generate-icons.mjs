import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const iconsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'static', 'icons');
const svg = readFileSync(join(iconsDir, 'icon.svg'));
for (const size of [192, 512]) {
	await sharp(svg, { density: 300 }).resize(size, size).png().toFile(join(iconsDir, `icon-${size}.png`));
}
console.log('Generated PWA PNG icons');
