import Database from 'better-sqlite3';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dbPath = resolve(process.env.FAT_DB_PATH ?? process.env.DB_PATH ?? './data/db/app.db');
const photosDir = resolve(process.env.FAT_PHOTOS_DIR ?? process.env.PHOTOS_DIR ?? './data/photos');
const backupsDir = resolve(process.env.FAT_BACKUPS_DIR ?? process.env.BACKUPS_DIR ?? './data/backups');
const retentionDays = 14;
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

mkdirSync(backupsDir, { recursive: true });
if (existsSync(dbPath)) {
	const db = new Database(dbPath);
	await db.backup(join(backupsDir, `app-${stamp}.db`));
	db.close();
}
if (existsSync(photosDir)) {
	cpSync(photosDir, join(backupsDir, `photos-${stamp}`), { recursive: true });
}
const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
for (const entry of readdirSync(backupsDir)) {
	const full = join(backupsDir, entry);
	if (statSync(full).mtimeMs < cutoff) rmSync(full, { recursive: true, force: true });
}
console.log(`Backup complete in ${backupsDir} (retention: ${retentionDays} days)`);
