// ── Migrations ─────────────────────────────────────────────────────────────────
// Add entries here when the schema changes. Each entry runs against every record
// in the named collection on startup — safe to run repeatedly (idempotent).
//
// Main-DB collections (fields, equipment, etc.) — use collectionDBs:
//
//   import { collectionDBs } from './database.js';
//   for (const record of Object.values(collectionDBs.fields.data)) { ... }
//   await collectionDBs.fields.write();
//
// Archive collections (events, applicationLogs, etc.) — mutate archiveDb.db.data
// in place, then flush all affected years in one pass:
//
//   import archiveDb from './archive.js';
//   for (const record of Object.values(archiveDb.db.data.events)) { ... }
//   archiveDb.markAllDirty();
//   await archiveDb.write();

import { GESTATION } from '../../client/Animals/gestation';
import { addDays } from '../utils/dates';
import archiveDb from './archive.js';
import { collectionDBs } from './database.js';

export async function runMigrations() {
	await numericSeasons();
	await rabbitDueDates();
}

// Rabbits had no term of their own here, and were saved as due 150 days after breeding. They go 31 days, so a due date
// of exactly 150 is that fault and not one someone typed.
async function rabbitDueDates() {
	let changed = false;

	for (const record of Object.values(archiveDb.db.data.breedingRecords ?? {})) {
		if (collectionDBs.animals.data?.[record.damId]?.species?.toLowerCase() !== 'rabbit') continue;
		if (!record.breedingDate || record.expectedDueDate !== addDays(record.breedingDate, 150)) continue;

		record.expectedDueDate = addDays(record.breedingDate, GESTATION.rabbit);
		changed = true;
	}

	if (!changed) return;

	archiveDb.markAllDirty();
	await archiveDb.write();
}

// Events created through the API or a CSV import before season was typed hold it as text ("2026")
async function numericSeasons() {
	let changed = false;

	for (const event of Object.values(archiveDb.db.data.events)) {
		if (typeof event.season !== 'string' || event.season.trim() === '' || !Number.isFinite(Number(event.season)))
			continue;

		event.season = Number(event.season);
		changed = true;
	}

	if (!changed) return;

	archiveDb.markAllDirty();
	await archiveDb.write();
}
