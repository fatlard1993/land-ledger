import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';
import { resetRequest } from '@vanilla-bean/hypertether';

import { createSupply } from './api';
import context from './context';
import { watchMenuRecords } from './menuRecords.js';
import Nav from './Nav.js';

let fetch;
let nav;
let stored;

const menu = () => [...nav.elem.querySelectorAll('a')].map(link => link.getAttribute('href'));

beforeEach(() => {
	stored = {};
	fetch = spyOn(globalThis, 'fetch').mockImplementation(async (url, { method = 'GET', body } = {}) => {
		const list = new URL(url, 'http://farm').pathname;

		// Loans are refused to a farmhand
		if (list === '/loans') return Response.json({ error: 'Forbidden' }, { status: 403 });
		if (method === 'POST') {
			stored[list] = { new: { id: 'new', ...JSON.parse(body) } };

			return Response.json(stored[list].new, { status: 201 });
		}

		return Response.json(stored[list] ?? {});
	});
	nav = new Nav({ appendTo: document.body });
});
afterEach(() => {
	nav.destroy();
	fetch.mockRestore();
	resetRequest();
	for (const page of ['hasLeases', 'hasSupplies', 'hasIncidents', 'hasMaintenanceHistory', 'hasFeedingHistory'])
		context[page] = false;
});

test('the menu shows every page that has records as soon as the app opens', async () => {
	for (const list of ['/leases', '/supplies', '/incidents', '/maintenance', '/feeding-logs']) stored[list] = { a: {} };

	await watchMenuRecords();

	for (const page of ['leases', 'supplies', 'incidents', 'maintenance', 'feeding'])
		expect(menu()).toContain(`#/${page}`);
});

test('an empty farm still has the way to its first animal and application record', async () => {
	await watchMenuRecords();

	expect(menu()).toContain('#/animals');
	expect(menu()).toContain('#/applications');
	expect(menu()).not.toContain('#/supplies');
});

test('a page joins the menu when its first record is made elsewhere in the app', async () => {
	await watchMenuRecords();
	expect(menu()).not.toContain('#/supplies');

	await createSupply({ body: { name: 'Diesel' } });
	for (let tries = 0; tries < 50 && !menu().includes('#/supplies'); tries++) await Bun.sleep(10);

	expect(menu()).toContain('#/supplies');
});
