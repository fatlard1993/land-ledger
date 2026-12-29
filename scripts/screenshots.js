// The docs' screenshots, taken in Chrome from a throwaway copy of the app with a made-up farm in it. Its database is in a
// temporary folder on a port of its own, so a real one is never opened. A shot that would show this computer's name,
// address or user fails instead of being saved.
//
//   bun run screenshots                every shot, into docs/
//   bun run screenshots map timeline   only the shots named
import { mkdtemp, rm } from 'fs/promises';
import os from 'os';
import path from 'path';

import puppeteer from 'puppeteer-core';

import {
	BUDGET,
	BUILDINGS,
	EQUIPMENT,
	FEEDING,
	FIELDS,
	LAYERS,
	NOW,
	PARCELS,
	PATHS,
	SHARE,
	animals,
	applications,
	at,
	breedingRecords,
	events,
	feedingLogs,
	healthRecords,
	incidents,
	leases,
	loans,
	maintenance,
	revenue,
	schedules,
	supplies,
	weatherOn,
} from './screenshotScene';

const ROOT = path.join(import.meta.dir, '..');
const DOCS = path.join(ROOT, 'docs');
const AT_ONCE = 4;
const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const CHROMES = [
	process.env.CHROME,
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
	'/usr/bin/chromium-browser',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const wanted = process.argv.slice(2);
const folder = await mkdtemp(path.join(os.tmpdir(), 'land-ledger-screenshots-'));

/** Starts a page's or the server's clock at the scene's moment; it runs on from there */
const setClock = start => {
	const Real = Date;
	const behind = start - Real.now();

	globalThis.Date = class extends Real {
		constructor(...given) {
			super(...(given.length ? given : [Real.now() + behind]));
		}

		static now() {
			return Real.now() + behind;
		}
	};
};

const freePort = async () => {
	const probe = Bun.serve({ port: 0, fetch: () => new Response() });
	const { port } = probe;

	await probe.stop(true);

	return port;
};

const startApp = async () => {
	const port = await freePort();
	const clock = path.join(folder, 'clock.js');
	const {
		NASS_API_KEY: _nass,
		AG_ANALYTICS_KEY: _agAnalytics,
		PARCEL_SERVICE_URL: _parcels,
		LAND_LEDGER_PORT: _port,
		...env
	} = process.env;

	await Bun.write(clock, `(${setClock})(${NOW});`);

	const server = Bun.spawn(
		[
			...['bun', '--preload', clock, 'server/index.js'],
			...['--database', path.join(folder, 'farm.json'), '--port', String(port)],
		],
		{
			cwd: ROOT,
			env: { ...env, NODE_ENV: 'production', HOME: folder, XDG_CONFIG_HOME: folder, TZ: 'UTC' },
			stdout: 'ignore',
			stderr: 'inherit',
		},
	);
	const url = `http://localhost:${port}`;

	for (let tries = 0; tries < 50; tries++) {
		if (await fetch(url).catch(() => null)) return { url, stop: () => (server.kill(), server.exited) };
		await Bun.sleep(100);
	}

	server.kill();
	throw new Error("The app didn't start");
};

// The app's NAIP pictures come from the USDA's server. These are the same pictures from the USGS's copy, which answers
// more reliably and goes down to zoom 16
const AERIAL = 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile';
const NAIP = '/geo-imagery/rest/services/naip/conus_naip/ImageServer/exportImage';
const WORLD = 2 * 20037508.342789244;

/** The map tile a USDA picture covers, as the USGS names it: zoom, row and column */
const tileOf = bbox => {
	const [west, , east, north] = bbox.split(',').map(Number);
	const size = east - west;

	return [Math.log2(WORLD / size), (WORLD / 2 - north) / size, (west + WORLD / 2) / size].map(Math.round).join('/');
};
const tiles = new Map();

const fetchTile = async tile => {
	for (let tries = 1; ; tries++) {
		const response = await fetch(`${AERIAL}/${tile}`, { signal: AbortSignal.timeout(10_000) }).catch(error => error);

		if (response.ok) return Buffer.from(await response.arrayBuffer());
		if (tries === 4) throw new Error(`No aerial picture for ${tile}: ${response.status ?? response.message}`);
		await Bun.sleep(400 * tries);
	}
};

const aerial = tile => {
	if (!tiles.has(tile)) tiles.set(tile, fetchTile(tile));

	return tiles.get(tile);
};

const app = await startApp();
let browser;

let cleaning;

// Once: an interrupt closes the browser, and the shot that breaks gets here too
const cleanUp = () =>
	(cleaning ??= (async () => {
		await browser?.close();
		await app.stop();
		await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	})());

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => cleanUp().finally(() => process.exit(1)));

const send = async (route, body) => {
	const response = await fetch(`${app.url}${route}`, {
		method: 'POST',
		...(body instanceof FormData
			? { body }
			: { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
	});

	if (!response.ok) throw new Error(`${route}: ${response.status} ${await response.text()}`);

	return response.json();
};

const sendAll = (route, records) => Promise.all(records.map(record => send(route, record)));

/** Saves records known by a key, and gives back their ids by the same keys */
const sendKeyed = async (route, records) =>
	Object.fromEntries(
		await Promise.all(Object.entries(records).map(async ([key, record]) => [key, (await send(route, record)).id])),
	);

const settleFarm = async () => {
	const [fields, buildings, equipment] = await Promise.all([
		sendKeyed('/fields', FIELDS),
		sendKeyed('/buildings', BUILDINGS),
		sendKeyed('/equipment', EQUIPMENT),
	]);
	const [herd, feeding] = await Promise.all([
		sendKeyed('/animals', animals(fields)),
		sendKeyed(
			'/feeding-schedules',
			Object.fromEntries(
				Object.entries(FEEDING).map(([key, schedule]) => [key, { ...schedule, fieldId: fields.meadow }]),
			),
		),
	]);

	const layerForm = ({ csv, ...layer }) => {
		const form = new FormData();

		form.set('file', new File([csv], `${layer.type}.csv`, { type: 'text/csv' }));
		for (const [key, value] of Object.entries({ ...layer, fieldId: fields.north, season: 2026 })) form.set(key, value);

		return form;
	};

	const [, share] = await Promise.all([
		Promise.all([
			sendAll('/parcels', PARCELS),
			sendAll('/paths', PATHS),
			sendAll('/supplies', supplies(buildings)),
			sendAll('/leases', leases(fields, equipment)),
			sendAll('/loans', loans(fields, equipment)),
			sendAll('/events', events(fields)),
			sendAll('/maintenance', maintenance(equipment)),
			sendAll('/maintenance-schedules', schedules(equipment)),
			sendAll('/revenue', revenue(buildings, equipment)),
			sendAll('/budget-items', BUDGET),
			sendAll('/incidents', incidents(fields, equipment)),
			sendAll('/application-logs', applications(fields)),
			sendAll('/health-records', healthRecords(herd)),
			sendAll('/breeding-records', breedingRecords(herd)),
			sendAll('/feeding-logs', feedingLogs(fields.meadow, feeding)),
			sendAll('/precision-layers/import', LAYERS.map(layerForm)),
		]),
		send('/auth/shares', SHARE),
	]);

	return { fields, share: share.token };
};

try {
	const [farm] = await Promise.all([
		settleFarm(),
		puppeteer
			.launch({
				executablePath: CHROMES.find(candidate => candidate && Bun.file(candidate).size),
				userDataDir: path.join(folder, 'chrome'),
				env: { ...process.env, TMPDIR: folder, TZ: 'UTC' },
				pipe: true,
				args: ['--lang=en-US'],
			})
			.then(launched => (browser = launched)),
	]);

	const addresses = Object.values(os.networkInterfaces())
		.flat()
		.filter(({ internal }) => !internal)
		.map(({ address }) => address);
	const secrets = [...addresses, os.hostname(), os.userInfo().username].map(
		secret => new RegExp(`(?<![\\w.])${secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.])`, 'i'),
	);

	/** What the app would ask other services, answered here: the aerial pictures, and made-up weather and places */
	const answer = async request => {
		const { origin, pathname, searchParams } = new URL(request.url());
		const json = body => request.respond({ contentType: 'application/json', body: JSON.stringify(body) });
		const tile = pathname === NAIP && tileOf(searchParams.get('bbox'));

		if (tile) {
			return request.respond({
				contentType: 'image/jpeg',
				headers: { 'access-control-allow-origin': '*' },
				body: await aerial(tile),
			});
		}
		if (request.url().startsWith('http') && origin !== app.url) return request.abort();
		if (pathname === '/geocode/reverse') return json({ county: '', state: '' });
		if (pathname.startsWith('/geocode') || pathname.startsWith('/benchmarks')) return request.abort();
		if (pathname === '/weather') {
			const days = {};
			const end = Date.parse(searchParams.get('end'));

			for (let day = Date.parse(searchParams.get('start')); day <= end; day += 86_400_000) {
				const date = new Date(day).toISOString().slice(0, 10);

				days[date] = weatherOn(date);
			}

			return json(days);
		}

		return request.continue();
	};

	/** @returns {Promise<object>} A page in a browser of its own, and `problems`, which a shot must end without */
	const openPage = async (viewport = DESKTOP) => {
		const context = await browser.createBrowserContext();
		const page = await context.newPage();

		page.problems = [];
		page.setDefaultTimeout(10_000);
		await page.setViewport(viewport);
		await page.evaluateOnNewDocument(setClock, NOW);
		// The app's service worker would ask for things itself, past the answers given here
		await page.setBypassServiceWorker(true);
		await page.setRequestInterception(true);
		page.on('request', request =>
			answer(request).catch(error => {
				page.problems.push(error.message);
				request.abort().catch(() => {});
			}),
		);
		page.on('pageerror', error => page.problems.push(error.message));

		return page;
	};

	/** Waits for everything asked for to arrive, all but the stream of changes the app keeps open */
	const quiet = page => page.waitForNetworkIdle({ idleTime: 300, concurrency: 1 });

	/** The app at `route`; its weather cards are closed first unless the shot is of them */
	const openRoute = async (route, { viewport, alerts = false } = {}) => {
		const page = await openPage(viewport);

		await page.goto(`${app.url}${route}`, { waitUntil: 'load' });
		await quiet(page);
		await page.evaluate(() => document.fonts.ready);
		if (!alerts) {
			// Not with the mouse: the cards move as each one goes, and a press can land on what was under them
			await page.$$eval('button[title="Dismiss"], button[aria-label="Dismiss"]', buttons =>
				buttons.forEach(button => button.click()),
			);
		}

		return page;
	};

	/** Presses the last thing shown that reads `text`, or that is called it when it is only an icon */
	const press = async (page, text, selector = 'button, a, [role="menuitem"]') => {
		const found = await page.waitForFunction(
			(wantedText, among) =>
				[...document.querySelectorAll(among)].findLast(
					each =>
						each.checkVisibility() &&
						[each.textContent.trim(), each.title, each.getAttribute('aria-label')].some(name =>
							name?.startsWith(wantedText),
						),
				),
			{},
			text,
			selector,
		);

		await found.evaluate(element => element.scrollIntoView({ block: 'nearest' }));
		await found.click();
		await Bun.sleep(300);
	};

	const settled = async page => {
		await quiet(page);
		// Leaflet and the charts move by themselves for up to a second
		await Bun.sleep(1000);
	};

	/** The page's picture, once nothing of this computer is in it */
	const picture = async (page, options) => {
		await settled(page);

		const shown = await page.evaluate(() =>
			[
				document.documentElement.outerHTML,
				...[...document.querySelectorAll('input, textarea, select')].map(field => field.value),
			].join('\n'),
		);
		const secret = secrets.find(each => each.test(shown));

		if (secret) throw new Error(`The page shows something of this computer's own: ${secret}`);
		if (page.problems.length) throw new Error(`The page had a problem: ${page.problems.join('; ')}`);

		// Capturing beyond the viewport resizes the page, and its charts start drawing themselves again
		return page.screenshot({ captureBeyondViewport: false, ...options });
	};

	/** Phones side by side on one dark sheet */
	const phones = async screens => {
		const page = await openPage({ width: screens.length * (PHONE.width + 24) + 24, height: PHONE.height + 48 });

		await page.setContent(
			`<body style="margin:0;padding:24px;display:flex;gap:24px;background:#111">${screens
				.map(
					screen =>
						`<img style="border-radius:22px;outline:1px solid #444" width="${PHONE.width}" height="${PHONE.height}" src="data:image/png;base64,${Buffer.from(screen).toString('base64')}">`,
				)
				.join('')}</body>`,
		);

		const sheet = await page.screenshot();

		await page.browserContext().close();

		return sheet;
	};

	const dialogShot = async (page, selector = 'dialog[open]') => {
		await page.waitForSelector(selector);
		await page.mouse.move(0, 0);
		await settled(page);

		const { x, y, width, height } = await (await page.$(selector)).boundingBox();

		return picture(page, { clip: { x, y, width, height } });
	};

	/** The map on its aerial pictures, with the field, building or machine whose label starts with `label` open */
	const openMap = async (open, { label, ...options } = {}) => {
		const page = await open('/', options);

		await page.waitForSelector('.leaflet-container');
		// Off, then Esri's, whose pictures are never asked for here, then the USDA's
		await page.evaluate(() => {
			for (let presses = 0; presses < 2; presses++) document.querySelector('.fa-satellite').closest('a').click();
		});
		await settled(page);
		if (label) {
			const marker = await page.waitForFunction(
				text => [...document.querySelectorAll('.leaflet-marker-icon')].find(each => each.textContent.includes(text)),
				{},
				label,
			);

			await marker.evaluate(element => (element.firstElementChild ?? element).click());
			await settled(page);
		}
		await page.mouse.move(0, 0);

		return page;
	};

	/** Brings the panel's section of that name to its top */
	const panelTo = (page, heading) =>
		page.evaluate(text => {
			const found = [...document.querySelectorAll('.field-panel-outer *')].findLast(
				each => each.textContent.trim().startsWith(text) && each.checkVisibility(),
			);

			if (!found) throw new Error(`The panel has no ${text}`);
			found.scrollIntoView({ block: 'start' });
		}, heading);

	// Each is given `open`, whose pages close once the picture is taken
	const shots = {
		map: async open => picture(await openMap(open, { label: 'North Circle' })),

		// A field half drawn: the corners put down so far, and the line to the next
		drawing: async open => {
			const page = await openMap(open);

			await page.click('.leaflet-pm-icon-polygon');
			for (const [x, y] of [
				[546, 292],
				[628, 292],
				[684, 342],
				[692, 398],
				[684, 456],
				[596, 504],
				[552, 504],
			]) {
				await page.mouse.click(x, y);
				await Bun.sleep(100);
			}
			await page.mouse.move(492, 462, { steps: 5 });

			return picture(page);
		},

		'yield-map': async open => {
			const page = await openMap(open, { label: 'North Circle' });

			await panelTo(page, 'Data Layers');
			await press(page, 'Show');

			// The map alone
			return picture(page, { clip: { x: 0, y: 0, width: 940, height: 800 } });
		},

		equipment: async open => {
			const page = await openMap(open, { label: 'Big Green Tractor' });

			await panelTo(page, 'Maintenance');

			return picture(page);
		},

		timeline: async open => picture(await open('/#/timeline')),

		insights: async open => {
			const page = await open('/#/timeline', { viewport: { width: 1280, height: 1000 } });

			await press(page, 'Insights');

			return picture(page, { clip: { x: 0, y: 0, width: 1280, height: 830 } });
		},

		'to-do': async open => picture(await open('/#/todo', { viewport: { width: 1280, height: 1000 } })),

		leases: async open => picture(await open('/#/leases', { viewport: { width: 1280, height: 720 } })),

		loan: async open => {
			const page = await open('/#/leases', { viewport: { width: 1000, height: 1100 } });

			await press(page, 'Tall Grass Bank', '.card-title');

			return dialogShot(page);
		},

		financials: async open => picture(await open('/#/financials', { viewport: { width: 1280, height: 1000 } })),

		fields: async open => picture(await open('/#/fields')),

		supplies: async open => picture(await open('/#/supplies')),

		animal: async open => {
			const page = await open('/#/animals', { viewport: { width: 1000, height: 640 } });

			await press(page, 'Open Buttercup', '[aria-label]');

			return dialogShot(page);
		},

		feeding: async open => picture(await open('/#/feeding', { viewport: { width: 1280, height: 720 } })),

		application: async open => {
			const page = await open('/#/applications', { viewport: { width: 1000, height: 1200 } });

			await press(page, 'Post-emerge herbicide', 'td, td *');

			return dialogShot(page);
		},

		report: async open => picture(await open(`/shared/${farm.share}`, { viewport: { width: 1000, height: 900 } })),

		// Standing in the North Circle: what Quick Log offers, an application half written, and the day's To Do
		phones: async open => {
			const [longitude, latitude] = at(600, 200);
			const standing = async () => {
				const page = await openPage(PHONE);

				await page.browserContext().overridePermissions(app.url, ['geolocation']);
				await page.setGeolocation({ latitude, longitude });
				await page.goto(`${app.url}/#/fields`, { waitUntil: 'load' });
				await quiet(page);

				return page;
			};
			const [offered, writing, todo] = await Promise.all([
				standing(),
				standing(),
				open('/#/todo', { viewport: PHONE }),
			]);

			for (const page of [offered, writing]) {
				await press(page, 'Quick');
				await page.waitForFunction(() => document.querySelector('.quick-log')?.textContent.includes('North Circle'));
			}
			await press(writing, 'Application', '.quick-log button');
			await writing.type('.quick-log input', 'Burndown herbicide');

			const screens = [await picture(offered), await picture(writing), await picture(todo)];

			await Promise.all([offered, writing].map(page => page.browserContext().close()));

			return phones(screens);
		},
	};

	const takeShot = async name => {
		const started = performance.now();
		const opened = [];
		const open = async (...asked) => {
			const page = await openRoute(...asked);

			opened.push(page);

			return page;
		};

		try {
			await Bun.write(path.join(DOCS, `${name}.png`), await shots[name](open));
			console.log(`docs/${name}.png (${((performance.now() - started) / 1000).toFixed(1)}s)`);
		} catch (error) {
			process.exitCode = 1;
			console.error(`${name}: ${error.message}`);
		} finally {
			await Promise.all(opened.map(page => page.browserContext().close()));
		}
	};

	const unknown = wanted.filter(name => !shots[name]);

	if (unknown.length)
		throw new Error(`No shot called ${unknown.join(', ')}. The shots: ${Object.keys(shots).join(', ')}`);

	const taking = Object.keys(shots).filter(name => !wanted.length || wanted.includes(name));
	const together = taking.filter(name => name !== 'yield-map');

	await Promise.all(
		Array.from({ length: AT_ONCE }, async () => {
			while (together.length) await takeShot(together.shift());
		}),
	);
	// It opens the field the map's shot has open, and the app says so when two people have one open
	if (taking.includes('yield-map')) await takeShot('yield-map');
} finally {
	await cleanUp();
}
