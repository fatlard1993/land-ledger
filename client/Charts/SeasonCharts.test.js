import { describe, test, expect, spyOn } from 'bun:test';

import SeasonCharts from './SeasonCharts.js';

describe('SeasonCharts', () => {
	test('redraws when what it charts changes', () => {
		const render = spyOn(SeasonCharts.prototype, '_renderCharts').mockImplementation(() => {});
		const charts = new SeasonCharts({ appendTo: document.body, events: [], allEvents: [], allFields: [] });

		expect(render).toHaveBeenCalledTimes(1);

		for (const key of ['events', 'fieldFilter', 'allEvents', 'allFields']) charts.options[key] = [];

		expect(render).toHaveBeenCalledTimes(5);
		render.mockRestore();
	});
});

describe('per-acre charts', () => {
	const harvest = (year, details) => ({
		fieldId: 'f1',
		category: 'harvest',
		season: year,
		date: `${year}-10-01`,
		details,
	});
	const events = [
		harvest(2025, { outputType: 'Corn', quantity: 20_000, unit: 'bu', revenue: 90_000 }),
		harvest(2026, { outputType: 'Corn', yieldPerAcre: 210, yieldUnit: 'bu' }),
		{ fieldId: 'f1', category: 'input', season: 2025, date: '2025-05-01', details: { costPerAcre: 150 } },
	];
	const drawn = field => {
		const charts = new SeasonCharts({ appendTo: document.body, events, fields: { f1: field }, fieldFilter: 'f1' });
		const series = Object.fromEntries(
			charts._charts.flatMap(({ config }) => config.data.datasets.map(({ label, data }) => [label, data])),
		);

		charts.destroy();

		return series;
	};

	test('the yield is per acre: as typed, or the total over the acres', () => {
		expect(drawn({ id: 'f1', acreage: 100 }).Corn).toEqual([200, 210]);
	});

	test('revenue and net are per acre, as the costs are', () => {
		const { Revenue, 'Input cost': cost, 'Net P/L': net } = drawn({ id: 'f1', acreage: 100 });

		expect([Revenue[0], cost[0], net[0]]).toEqual([900, 150, 750]);
	});

	test('a field in hectares is counted in acres', () => {
		expect(drawn({ id: 'f1', acreage: 40.47, acreageUnit: 'ha' }).Corn[0]).toBeCloseTo(200, 0);
	});

	test('a total is never drawn as per acre when the acres are unknown', () => {
		const { Corn, Revenue } = drawn({ id: 'f1' });

		expect(Corn).toEqual([null, 210]);
		expect(Revenue).toBeUndefined();
	});
});
