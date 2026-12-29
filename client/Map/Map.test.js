import { expect, test } from 'bun:test';

import { naipTileUrl } from './naipLayer.js';

test('a USDA picture is asked for by the ground its tile covers', () => {
	const { origin, searchParams } = new URL(naipTileUrl({ z: 1, x: 1, y: 0 }));

	expect(origin).toBe('https://apps.geo.fpac.usda.gov');
	expect(
		searchParams
			.get('bbox')
			.split(',')
			.map(n => Math.round(Number(n))),
	).toEqual([0, 0, 20037508, 20037508]);
});
