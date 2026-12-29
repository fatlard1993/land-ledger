import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterAll, describe, expect, test } from 'bun:test';

import { CollectionDB } from './CollectionDB';
import { collectionStore } from './store';

const dir = mkdtempSync(join(tmpdir(), 'll-store-'));

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('collectionStore', () => {
	const fresh = async () => {
		const db = new CollectionDB();

		await db.init(join(dir, `things-${Math.random()}.json`));

		return { db, things: collectionStore(['name', 'value'], db) };
	};

	test('a record keeps its fields in order, then its id and version; a missing or null field is ""', async () => {
		const { things } = await fresh();
		const record = await things.create({ value: null, extra: 'dropped' });

		expect(Object.keys(record)).toEqual(['name', 'value', 'id', '_v']);
		expect(record).toMatchObject({ name: '', value: '', _v: 1 });
	});

	test('the file is the collection, tab-indented', async () => {
		const { db, things } = await fresh();
		const { id } = await things.create({ name: 'Barn' });

		await db.flush();

		expect(readFileSync(db.path, 'utf8')).toBe(JSON.stringify(things.read(), null, '\t'));
		expect(JSON.parse(readFileSync(db.path, 'utf8'))[id].name).toBe('Barn');
	});

	test('only its own records answer to an id', async () => {
		const { things } = await fresh();

		for (const id of ['__proto__', 'constructor', 'toString', '']) {
			expect(things.read({ id })).toBe(false);
			expect(await things.update({ id, update: { name: 'x' } })).toBe(false);
			expect(await things.delete({ id })).toBe(false);
		}
	});
});
