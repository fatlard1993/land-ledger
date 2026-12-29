import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';

import context from '../context';
import ExportDialog from './ExportDialog.js';

let fetch;
let dialog;

beforeEach(() => {
	fetch = spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json([
			{ name: 'Elevator', collection: 'revenue' },
			{ name: 'Lab', collection: 'events' },
		]),
	);
});
afterEach(() => {
	dialog.elem.remove();
	fetch.mockRestore();
	context.currentUser = null;
});

const offered = async () => {
	dialog = new ExportDialog();
	await Bun.sleep(20);

	return [...document.querySelectorAll('.export-label')].map(({ textContent }) => textContent);
};

test('a farmhand is offered no export the server would refuse', async () => {
	context.currentUser = { id: 'hand', name: 'Hand', roles: { farmhand: true } };

	const labels = await offered();

	expect(labels).toContain('Leases');
	expect(labels).toContain('Lab');
	for (const money of ['Revenue', 'Budget items', 'Full backup', 'Elevator']) expect(labels).not.toContain(money);
});

test('with sign-in off everything is offered', async () => {
	expect(await offered()).toEqual(expect.arrayContaining(['Revenue', 'Budget items', 'Full backup', 'Elevator']));
});

test("the full backup doesn't claim the app can restore from it", async () => {
	await offered();

	const { textContent } = [...document.querySelectorAll('.export-label')].find(
		label => label.textContent === 'Full backup',
	).parentElement;

	expect(textContent).toContain("can't load it back");
	expect(textContent).not.toContain('safe to restore');
});
