import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';
import { resetRequest } from '@vanilla-bean/hypertether';

import Financials from './Financials.js';

const YEAR = new Date().getFullYear();
const field = { id: 'f1', name: 'Creek Bottom', acreage: 100, acreageUnit: 'ac' };
const harvest = year => ({
	id: `h${year}`,
	fieldId: 'f1',
	category: 'harvest',
	date: `${year}-01-02`,
	season: year,
	details: { revenue: 50_000 },
});
const lease = {
	id: 'l1',
	role: 'tenant',
	entityType: 'field',
	entityId: 'f1',
	type: 'cash_per_acre',
	rateAmount: 200,
	startDate: `${YEAR}-01-01`,
};

let fetch;
let stored;
let page;

beforeEach(() => {
	resetRequest();
	stored = {
		'/fields': { f1: field },
		'/leases': { l1: lease },
		'/events': { a: harvest(YEAR), b: harvest(YEAR - 1) },
	};
	fetch = spyOn(globalThis, 'fetch').mockImplementation(async url =>
		Response.json(stored[new URL(url, 'http://farm').pathname] ?? {}),
	);
});
afterEach(() => {
	page.destroy();
	fetch.mockRestore();
	resetRequest();
});

const rows = async () => {
	page = new Financials({ appendTo: document.body });
	for (let tries = 0; tries < 100 && !page.elem.querySelector('table'); tries++) await Bun.sleep(10);

	return [...page.elem.querySelectorAll('table')].map(table =>
		[...table.querySelectorAll('tr')].at(-1).textContent.replaceAll(/\s+/g, ' '),
	);
};

test('rent by the acre is the rate times the acres it is for', async () => {
	const [fields] = await rows();

	// Revenue, costs, rent, net, net per acre
	expect(fields).toContain('$50.0k—$20.0k$30.0k$300');
	expect(page.elem.textContent).toContain('Cash rent$20.0k');
});

test('a season from before a lease began is not charged its rent', async () => {
	const [, seasons] = await rows();

	expect(seasons).toBe('Creek Bottom$50.0k$30.0k');
});

test('a cover crop is an expense', async () => {
	stored['/leases'] = {};
	stored['/events'].c = {
		id: 'c',
		fieldId: 'f1',
		category: 'cover_crop',
		date: `${YEAR}-01-03`,
		season: YEAR,
		details: { seedCostPerAcre: 20, applicationCostPerAcre: 10 },
	};

	const [fields] = await rows();

	expect(fields).toContain('$50.0k$3.0k—$47.0k$470');
	expect(page.elem.textContent).toContain('Cover crops$3.0k');
});
