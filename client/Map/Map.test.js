import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';

import MapView from './Map.js';

const square = (west, south, size) => ({
	type: 'Polygon',
	coordinates: [
		[
			[west, south],
			[west + size, south],
			[west + size, south + size],
			[west, south + size],
			[west, south],
		],
	],
});

let deleted;
let fetch;

beforeEach(() => {
	deleted = [];
	fetch = spyOn(globalThis, 'fetch').mockImplementation(async (url, { method = 'GET' } = {}) => {
		if (method !== 'DELETE') return Response.json({});

		deleted.push(String(url));

		return new Response(null, { status: 204 });
	});
});
afterEach(() => fetch.mockRestore());

test('deleting a property line takes the line and leaves what is inside it', async () => {
	const parcel = { id: 'p1', geometry: square(-98, 40, 1) };
	let handlers;
	const noop = () => {};
	const map = Object.assign(Object.create(MapView.prototype), {
		parcels: { body: { p1: parcel } },
		fields: { body: { f1: { id: 'f1', geometry: square(-97.6, 40.4, 0.1) } } },
		buildings: { body: { b1: { id: 'b1', geometry: square(-97.5, 40.5, 0.1) } } },
		equipment: { body: { e1: { id: 'e1', lat: 40.5, lng: -97.5 } } },
		paths: {
			body: {
				r1: {
					id: 'r1',
					geometry: {
						type: 'LineString',
						coordinates: [
							[-97.6, 40.5],
							[-97.5, 40.5],
							[-97.4, 40.5],
						],
					},
				},
			},
		},
		panel: { hide: noop },
		_parcelRenderer: { render: (_, { getHandlers }) => (handlers = getHandlers(parcel)) },
		_updateLabels: noop,
		_renderFieldLayers: noop,
		_renderBuildingLayers: noop,
		_renderPathLayers: noop,
		_renderEquipmentMarkers: noop,
	});

	map._renderParcelLayers();
	await handlers.onDelete();

	expect(deleted.map(url => new URL(url, 'http://farm').pathname)).toEqual(['/parcels/p1']);
	expect(map.parcels.body).toEqual({});
	expect(Object.keys(map.fields.body)).toEqual(['f1']);
});
