import { expect, test } from 'bun:test';
import { Component } from '@vanilla-bean/components';

import { renderEconomics } from './FieldEconomics.js';

test('a cost by the acre counts the acres of a field kept in hectares', () => {
	const container = new Component({ appendTo: document.body });
	const events = [{ category: 'input', season: 2026, date: '2026-05-01', details: { costPerAcre: 10 } }];

	renderEconomics({ acreage: 40.47, acreageUnit: 'ha' }, events, container);

	expect(container.elem.textContent).toContain('$1,000 ($10/ac)');
	container.destroy();
});

test("a cover crop counts in the season's cost", () => {
	const container = new Component({ appendTo: document.body });
	const events = [
		{
			category: 'cover_crop',
			season: 2026,
			date: '2026-09-01',
			details: { seedCostPerAcre: 20, applicationCostPerAcre: 10 },
		},
	];

	renderEconomics({ acreage: 100 }, events, container);

	expect(container.elem.textContent).toContain('Total Costs$3,000 ($30/ac)');
	container.destroy();
});
