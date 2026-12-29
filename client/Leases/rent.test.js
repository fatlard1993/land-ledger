import { describe, expect, test } from 'bun:test';

import { rentInYear } from './rent.js';

const lease = { type: 'cash_per_acre', rateAmount: 200, startDate: '2024-03-01', endDate: '2027-02-28' };

describe('rentInYear', () => {
	test('by the acre, it is the rate times the acres, in each year of the lease and no other', () => {
		expect([2023, 2024, 2025, 2026, 2027].map(year => rentInYear(lease, year, 100))).toEqual([
			0, 20000, 20000, 20000, 0,
		]);
	});

	test('with no dates it is every year', () => {
		expect(rentInYear({ type: 'cash_per_acre', rateAmount: 200 }, 2019, 100)).toBe(20000);
	});

	test('for something without acres, the rate is the rent', () => {
		expect(rentInYear({ type: 'cash_per_acre', rateAmount: 900 }, 2025, 0)).toBe(900);
	});

	test('by the month, it is the months the lease ran', () => {
		expect(rentInYear({ type: 'monthly', rateAmount: 100, startDate: '2025-10-15' }, 2025, 100)).toBe(300);
	});

	test('a crop share is no cash rent, whatever amount is left on it', () => {
		expect(rentInYear({ type: 'crop_share', rateAmount: 200, cropSharePercent: 40 }, 2025, 100)).toBe(0);
	});
});
