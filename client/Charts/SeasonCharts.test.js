import { describe, test, expect, spyOn } from 'bun:test';

import { economicsByField, yieldDataByField } from './chartData.js';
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

	test("a season's cuttings of one crop add up", () => {
		const cut = tons => harvest(2026, { outputType: 'Hay', quantity: tons, unit: 'ton' });
		const field = { f1: { id: 'f1', acreage: 100 } };
		const straw = harvest(2026, { outputType: 'Straw', quantity: 900, unit: 'bale' });

		expect(yieldDataByField([cut(200), cut(150), straw], field).f1).toEqual([
			{ year: 2026, yieldPerAcre: 3.5, crop: 'Hay', unit: 'ton' },
			{ year: 2026, yieldPerAcre: 9, crop: 'Straw', unit: 'bale' },
		]);
	});

	test('two loads off one field, each with the yield typed, are one yield', () => {
		const load = { outputType: 'Corn', quantity: 10_000, unit: 'bu', yieldPerAcre: 200, yieldUnit: 'bu' };

		expect(
			yieldDataByField([harvest(2026, load), harvest(2026, load)], { f1: { acreage: 100 } }).f1[0].yieldPerAcre,
		).toBe(200);
	});

	test("a cover crop's seed and seeding are costs of its season", () => {
		const cover = { fieldId: 'f1', category: 'cover_crop', season: 2026, date: '2026-09-01' };

		expect(
			economicsByField([{ ...cover, details: { seedCostPerAcre: 20, applicationCostPerAcre: 12 } }]).f1[0].inputCost,
		).toBe(32);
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
