// What the design documents in this folder check their claims on: the app over throwaway files, and its pages over
// made-up records. Nothing here reads or writes a real farm's.

import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sleep } from 'bun';
import { afterAll } from 'bun:test';

import { resetRequest } from '@vanilla-bean/hypertether';

import context from '../client/context';
import { createSession, digest } from '../server/auth';
import archiveDb from '../server/database/archive';
import database from '../server/database/database';
import settingsDb from '../server/database/settings';
import appRouter from '../server/router';
import { setPrecisionLayersPath } from '../server/router/precisionLayers';

const ROLES = { admin: { admin: true }, financials: { financials: true }, farmhand: { farmhand: true } };
const MONEY = ['/revenue', '/loans', '/budget-items'];

const byId = records =>
	Object.fromEntries(
		records.map((record, index) => ({ id: `r${index}`, ...record })).map(record => [record.id, record]),
	);

const dirs = [];
const settled = () => dirs.length && Promise.all([database.flush(), archiveDb.flush(), settingsDb.pending]);

afterAll(async () => {
	await settled();
	for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/**
 * The app on files of its own, with sign-in on and an API token for each role
 * @param {Function} router - The app's router
 * @returns {Promise<object>} The app: ask it something as a role, or as nobody
 */
const open = async (router = appRouter) => {
	await settled();

	const dir = mkdtempSync(join(tmpdir(), 'll-lld-'));
	dirs.push(dir);

	await database.init({ path: join(dir, 'farm.json') });
	await archiveDb.init({ path: join(dir, 'farm-archive.json') });
	await settingsDb.init({ path: join(dir, 'farm-settings.json') });
	setPrecisionLayersPath(join(dir, 'farm.json'));

	await settingsDb.set(
		'apiTokens',
		Object.entries(ROLES).map(([id, roles]) => ({ id, name: id, roles, tokenHash: digest(`${id}-token`) })),
	);
	await settingsDb.set('authEnabled', true);

	const send = async (headers, method, path, body) => {
		const form = body instanceof FormData;
		const request = new Request(`http://localhost${path}`, {
			method,
			...(body && { body: form ? body : JSON.stringify(body) }),
		});

		// The test DOM's Request drops a cookie, as a browser's does
		if (!form)
			Object.defineProperty(request, 'headers', {
				value: new Map(Object.entries({ 'content-type': 'application/json', ...headers })),
			});
		else for (const [name, value] of Object.entries(headers)) request.headers.set(name, value);

		const response = await router(request);
		const text = response.status === 204 ? '' : await response.text();
		let parsed;

		try {
			parsed = JSON.parse(text);
		} catch {
			parsed = text;
		}

		return { status: response.status, body: parsed };
	};
	const ask = (role, method, path, body) =>
		send(role === 'nobody' ? {} : { authorization: `Bearer ${role}-token` }, method, path, body);
	const create = async (path, body) => (await ask('admin', 'POST', path, body)).body;

	return {
		ask,
		create,
		settings: settingsDb,

		/** The status each path answers a role with */
		reads: async (role, paths) => {
			const statuses = [];

			for (const path of paths) statuses.push((await ask(role, 'GET', path)).status);

			return statuses.join();
		},

		/** Signs an account in; the result reads a path as that session, for as long as it lasts */
		signIn: async account => {
			const token = await createSession(account);

			return { token, reads: async path => (await send({ cookie: `ll_session=${token}` }, 'GET', path)).status };
		},

		/** Lays a yield map from 2024, a CSV of points, over a field */
		importYieldMap: async csv => {
			const form = new FormData();

			form.set('file', new File([csv], 'yield.csv'));
			for (const [name, value] of Object.entries({ fieldId: 'f', season: '2024', valueField: 'Yield' }))
				form.set(name, value);

			return create('/precision-layers/import', form);
		},

		/**
		 * Makes a record, and one in each of the other lists that names it by the key given, then deletes the first
		 * @returns {Promise<string>} The lists whose record is still there
		 */
		leftBy: async (path, naming) => {
			const { id } = await create(path, { name: 'Gone' });
			const others = [];

			for (const [list, key] of Object.entries(naming))
				others.push([list, (await create(list, { [key]: id, date: '2024-05-01' })).id]);

			if ((await ask('admin', 'DELETE', `${path}/${id}`)).status !== 204) throw new Error(`${path} was not deleted`);

			const kept = [];

			for (const [list, other] of others)
				if ((await ask('admin', 'GET', `${list}/${other}`)).status === 200) kept.push(list);

			return kept.join();
		},

		/** The files written, each name less the farm's own, once every write has landed */
		files: async () => {
			await settled();

			return readdirSync(dir).map(file => file.replace('farm-', ''));
		},
		file: name => readFileSync(join(dir, `farm-${name}`), 'utf8'),
	};
};

/**
 * A page over made-up records, as whoever is signed in sees it. The server's refusals are kept: the money's lists
 * answer 403 to a farmhand.
 * @param {Function} View - The page
 * @param {object} records - Each list's records by its path
 * @param {object} [options] - How it is seen
 * @param {string} [options.role] - Who is signed in; with none, sign-in is off
 * @param {Function} [options.ready] - Run on the page once it has loaded, before it is read
 * @returns {Promise<object>} Its text, its tables' rows and the lists it asked for
 */
const show = async (View, records, { role, ready } = {}) => {
	const { fetch } = globalThis;
	const asked = [];

	resetRequest();
	context.currentUser = role ? { id: role, name: role, roles: ROLES[role] } : null;
	globalThis.fetch = async url => {
		const { pathname } = new URL(url, 'http://farm');

		asked.push(pathname);

		return role === 'farmhand' && MONEY.includes(pathname)
			? new Response(null, { status: 403 })
			: Response.json(byId(records[pathname] ?? []));
	};

	const page = new View({ appendTo: document.body });

	for (let tries = 0; tries < 200 && !page._dataReady; tries++) await sleep(5);

	ready?.(page);

	const seen = {
		asked,
		text: page.elem.textContent,
		rows: [...page.elem.querySelectorAll('tr')].map(row => [...row.children].map(cell => cell.textContent)),
	};

	page.destroy();
	globalThis.fetch = fetch;
	context.currentUser = null;
	resetRequest();

	return seen;
};

/**
 * Financials for 2024, of a farm with one field, Creek, of 100 acres unless told otherwise. An event is on Creek, on
 * 1 June 2024, unless it says so itself.
 * @param {Function} Financials - The page
 * @param {object} records - Lists of records by collection, each by its path less the slash
 * @param {Array<object>} [records.events] - What was logged
 * @param {Array<object>} [records.fields] - The fields
 * @returns {Promise<object>} The page's text, and Creek's row of the fields table by its headings
 */
const books = async (
	Financials,
	{ events = [], fields = [{ id: 'creek', name: 'Creek', acreage: 100 }], ...lists },
) => {
	const { text, rows } = await show(
		Financials,
		{
			'/fields': fields,
			'/events': events.map(event => ({ fieldId: 'creek', date: '2024-06-01', season: 2024, ...event })),
			...Object.fromEntries(Object.entries(lists).map(([name, list]) => [`/${name}`, list])),
		},
		{
			ready: page => {
				page._year = 2024;
				page._render();
			},
		},
	);
	const [, revenue, costs, rent, net, perAcre] = rows.find(([name]) => name?.startsWith('Creek')) ?? [];

	return { text, creek: { revenue, costs, rent, net, perAcre } };
};

/** Harvests of field f, one for each set of details, all in one season */
const harvests = (season, ...each) =>
	each.map(details => ({ fieldId: 'f', category: 'harvest', season, date: `${season}-10-01`, details }));

/**
 * What the season charts draw for field f: each line or bar by its label, a value for each season
 * @param {Function} SeasonCharts - The charts
 * @param {object} field - Field f
 * @param {Array<object>} events - What was logged on it
 * @returns {object} Values by label
 */
const drawn = (SeasonCharts, field, events) => {
	const charts = new SeasonCharts({ appendTo: document.body, events, fields: { f: field }, fieldFilter: 'f' });
	const lines = charts._charts.flatMap(({ config }) => config.data.datasets.map(({ label, data }) => [label, data]));

	charts.destroy();

	return Object.fromEntries(lines);
};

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

/**
 * Deletes a property line from its panel on the map, with a field, a building, a machine and a path drawn inside it
 * @param {Function} MapView - The map
 * @returns {Promise<object>} The paths the server was asked to delete, and what is left on the map
 */
const deleteLine = async MapView => {
	const { fetch } = globalThis;
	const deleted = [];
	const noop = () => {};
	const line = { id: 'line', geometry: square(-98, 40, 1) };
	const road = {
		type: 'LineString',
		coordinates: [
			[-97.6, 40.5],
			[-97.5, 40.5],
			[-97.4, 40.5],
		],
	};
	const map = Object.assign(Object.create(MapView.prototype), {
		parcels: { body: { line } },
		fields: { body: { field: { id: 'field', geometry: square(-97.6, 40.4, 0.1) } } },
		buildings: { body: { barn: { id: 'barn', geometry: square(-97.5, 40.5, 0.1) } } },
		equipment: { body: { tractor: { id: 'tractor', lat: 40.5, lng: -97.5 } } },
		paths: { body: { road: { id: 'road', geometry: road } } },
		panel: { hide: noop },
		_updateLabels: noop,
		_renderFieldLayers: noop,
		_renderBuildingLayers: noop,
		_renderPathLayers: noop,
		_renderEquipmentMarkers: noop,
	});
	let handlers;

	map._parcelRenderer = { render: (_, { getHandlers }) => (handlers = getHandlers(line)) };
	globalThis.fetch = async (url, { method = 'GET' } = {}) => {
		if (method !== 'DELETE') return Response.json({});

		deleted.push(new URL(url, 'http://farm').pathname);

		return new Response(null, { status: 204 });
	};

	map._renderParcelLayers();
	await handlers.onDelete();
	globalThis.fetch = fetch;

	const left = ['parcels', 'fields', 'buildings', 'equipment', 'paths'].flatMap(list => Object.keys(map[list].body));

	return { deleted, left };
};

export default { open, show, books, harvests, drawn, deleteLine };
