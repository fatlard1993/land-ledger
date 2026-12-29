// What the docs' screenshots show: a made-up farm. Every name, price, yield, tag and account number is invented. It is
// drawn on federal research pasture in Nebraska, which is no one's farm or home.
import { geodesicAcreage } from '../client/geo';

/** The moment every picture is taken at, so retaking them doesn't move a date */
export const NOW = Date.UTC(2026, 9, 20, 15);
export const TODAY = '2026-10-20';

const YEAR = 2026;

// Shapes are measured in pixels of the zoom 15 aerial tiles, from this tile's corner
const ORIGIN = { x: 7447, y: 12339, zoom: 15 };

/** Where a point of the aerial picture is on the ground, as GeoJSON has it: longitude, then latitude */
export const at = (x, y) => {
	const across = (ORIGIN.x + x / 256) / 2 ** ORIGIN.zoom;
	const down = (ORIGIN.y + y / 256) / 2 ** ORIGIN.zoom;

	return [across * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - 2 * down))) * 180) / Math.PI];
};

const polygon = points => ({ type: 'Polygon', coordinates: [[...points, points[0]].map(([x, y]) => at(x, y))] });

const box = (left, top, right, bottom) =>
	polygon([
		[left, top],
		[right, top],
		[right, bottom],
		[left, bottom],
	]);

/** What a center pivot waters: a circle, cut off where it meets the edge of its quarter */
const pivot = (x, y, radius = 114, half = 107) => {
	const clip = value => Math.max(-half, Math.min(half, value));

	return polygon(
		Array.from({ length: 48 }, (_, step) => (step / 48) * 2 * Math.PI).map(turn => [
			x + clip(Math.cos(turn) * radius),
			y + clip(Math.sin(turn) * radius),
		]),
	);
};

const field = (name, geometry, rest = {}) => ({
	name,
	geometry,
	tenure: 'own',
	acreage: geodesicAcreage(geometry).toFixed(1),
	acreageUnit: 'ac',
	...rest,
});

export const FIELDS = {
	north: field('North Circle', pivot(562, 168), { properties: { soil: 'Silt loam', irrigation: 'Center pivot' } }),
	east: field('East Circle', pivot(781, 168)),
	creek: field('Creek Bottom', pivot(562, 387), { tenure: 'rent' }),
	south: field('South Circle', pivot(782, 610), { tenure: 'rent' }),
	lane: field('Lane Circle', pivot(1003, 610)),
	meadow: field('Long Meadow', box(1117, 503, 1276, 719), { fencing: true }),
};

export const PARCELS = [
	{
		name: 'Home Section',
		parcelId: '00-0000-001',
		geometry: box(452, 57, 891, 498),
		acreage: geodesicAcreage(box(452, 57, 891, 498)).toFixed(1),
		acreageUnit: 'ac',
	},
];

export const PATHS = [
	{
		name: 'Shed Lane',
		type: 'Farm road',
		widthFt: '18',
		color: '#9E9E9E',
		showLabel: false,
		geometry: { type: 'LineString', coordinates: [at(455, 498), at(891, 498), at(1113, 500)] },
	},
];

export const BUILDINGS = {
	shed: { name: 'Machine Shed', type: 'Machine shed', geometry: box(832, 484, 860, 496) },
};

const placed = (x, y) => {
	const [lng, lat] = at(x, y);

	return { lat, lng };
};

export const EQUIPMENT = {
	tractor: {
		name: 'Big Green Tractor',
		type: 'Row crop tractor',
		tenure: 'own',
		size: 'xlrg',
		usage: 3260,
		usageUnit: 'hrs',
		appraisalValue: 148_000,
		...placed(905, 520),
	},
	combine: {
		name: 'Combine',
		type: 'Combine',
		tenure: 'own',
		size: 'xlrg',
		usage: 1840,
		usageUnit: 'hrs',
		appraisalValue: 212_000,
		...placed(640, 90),
	},
	sprayer: {
		name: 'Sprayer',
		type: 'Sprayer',
		tenure: 'lease',
		size: 'lrg',
		status: 'needs_service',
		usage: 910,
		usageUnit: 'hrs',
		...placed(690, 520),
	},
};

export const schedules = ids => [
	{
		equipmentId: ids.tractor,
		name: 'Engine Oil Change',
		procedure: 'Drain engine oil, replace oil filter, fill with fresh oil to spec.',
		intervalUsage: 250,
		lastDoneUsage: 3025,
		lastDoneDate: '2026-06-12',
	},
	{ equipmentId: ids.tractor, name: 'Annual Inspection', intervalDays: 365, lastDoneDate: '2026-03-02' },
	{
		equipmentId: ids.combine,
		name: 'Grease All Joints',
		procedure: 'Grease all zerk fittings per operator manual. Check drivelines.',
		intervalUsage: 50,
		lastDoneUsage: 1782,
		lastDoneDate: '2026-09-28',
	},
];

export const maintenance = ids => [
	{
		equipmentId: ids.tractor,
		workType: 'maintenance',
		type: 'Engine Oil Change',
		date: '2026-06-12',
		usageAtService: 3025,
		cost: 186.4,
		parts: 'Oil filter, 6 gal oil',
	},
	{
		equipmentId: ids.tractor,
		workType: 'repair',
		type: 'Hydraulic Leak',
		date: '2026-04-21',
		usageAtService: 2914,
		cost: 342,
		parts: 'Hose and two fittings',
		procedure: 'Replaced the hose behind the left remote.',
	},
	{
		equipmentId: ids.tractor,
		workType: 'maintenance',
		type: 'Pre-Season Inspection',
		date: '2026-03-02',
		usageAtService: 2860,
		cost: 95,
	},
	{
		equipmentId: ids.tractor,
		workType: 'enhancement',
		type: 'GPS / Guidance Install',
		date: '2026-02-11',
		usageAtService: 2851,
		cost: 1890,
		parts: 'Receiver, bracket, harness',
	},
	{
		equipmentId: ids.tractor,
		workType: 'maintenance',
		type: 'Hydraulic Filter',
		date: '2025-11-08',
		usageAtService: 2790,
		cost: 74,
	},
	{
		equipmentId: ids.tractor,
		workType: 'repair',
		type: 'Tire Replacement',
		date: '2025-09-19',
		usageAtService: 2688,
		cost: 1320,
	},
	{
		equipmentId: ids.combine,
		workType: 'maintenance',
		type: 'Belt Replacement',
		date: '2026-08-19',
		usageAtService: 1760,
		cost: 418,
	},
	{ equipmentId: ids.combine, workType: 'repair', type: 'Bearing Replacement', date: '2025-10-04', cost: 655 },
];

export const supplies = buildings =>
	[
		{ name: 'Corn seed', category: 'Seed', unit: 'bags', costPerUnit: '265', currentStock: '14' },
		{ name: 'Cereal rye seed', category: 'Cover Crop Seed', unit: 'lbs', costPerUnit: '0.32', currentStock: '3200' },
		{ name: 'Ag lime', category: 'Lime', unit: 'tons', costPerUnit: '38', currentStock: '22' },
		{ name: 'Liquid nitrogen', category: 'Nitrogen', unit: 'gallons', costPerUnit: '1.85', currentStock: '1100' },
		{ name: 'Diesel', category: 'Fuel', unit: 'gallons', costPerUnit: '3.40', currentStock: '460' },
		{ name: 'Grass hay', category: 'Hay', unit: 'bales', costPerUnit: '55', currentStock: '96' },
	].map(supply => ({ ...supply, buildingId: buildings.shed }));

export const leases = (fields, equipment) => [
	{
		role: 'tenant',
		entityType: 'field',
		entityId: fields.creek,
		entityName: 'Creek Bottom',
		landlordName: 'Fence Row Land Trust',
		type: 'crop_share',
		cropSharePercent: 40,
		startDate: '2024-01-01',
		endDate: '2026-12-31',
		renewalDate: '2026-12-01',
		paymentTerms: 'At harvest',
	},
	{
		role: 'tenant',
		entityType: 'field',
		entityId: fields.south,
		entityName: 'South Circle',
		landlordName: 'Tumbleweed Holdings',
		type: 'crop_share',
		cropSharePercent: 33,
		startDate: '2023-01-01',
		endDate: '2027-12-31',
		renewalDate: '2027-10-01',
		paymentTerms: 'At harvest',
	},
	{
		role: 'lessor',
		entityType: 'equipment',
		entityId: equipment.tractor,
		entityName: 'Big Green Tractor',
		tenantName: 'Neighbor down the lane',
		type: 'hourly',
		rateAmount: 95,
		startDate: '2026-04-01',
		endDate: '2026-11-30',
	},
];

export const loans = (fields, equipment) => [
	{
		role: 'loan',
		entityType: 'field',
		entityId: fields.north,
		entityName: 'North Circle',
		lender: 'Tall Grass Bank',
		loanNumber: 'EXAMPLE-01',
		loanAmount: 620_000,
		interestRate: 5.1,
		termYears: 20,
		monthlyPayment: 4126.06,
		currentBalance: 541_000,
		escrow: true,
		startDate: '2021-03-01',
		maturityDate: '2041-03-01',
		assetAppraisalValue: 905_000,
	},
	{
		role: 'loan',
		entityType: 'equipment',
		entityId: equipment.combine,
		entityName: 'Combine',
		lender: 'Tall Grass Bank',
		loanNumber: 'EXAMPLE-02',
		loanAmount: 160_000,
		interestRate: 6.2,
		termYears: 5,
		monthlyPayment: 3108.13,
		currentBalance: 41_500,
		startDate: '2022-02-01',
		maturityDate: '2027-02-01',
	},
];

const ACRES = Object.fromEntries(Object.entries(FIELDS).map(([key, { acreage }]) => [key, Number(acreage)]));

const PRICES = { Corn: 4.35, Soybeans: 10.4 };
const YIELDS = {
	north: {
		2022: ['Corn', 188],
		2023: ['Soybeans', 54],
		2024: ['Corn', 201],
		2025: ['Soybeans', 58],
		2026: ['Corn', 212],
	},
	east: { 2023: ['Corn', 192], 2024: ['Soybeans', 55], 2025: ['Corn', 199], 2026: ['Soybeans', 61] },
	creek: { 2024: ['Corn', 174], 2025: ['Soybeans', 49], 2026: ['Corn', 181] },
	south: { 2023: ['Soybeans', 47], 2024: ['Corn', 169], 2025: ['Corn', 158] },
};

/** The season to season story of a field: planted, fed, sprayed and harvested, each year's crop following the last's */
const seasons = (key, fieldId) =>
	Object.entries(YIELDS[key]).flatMap(([year, [crop, perAcre]]) => {
		const corn = crop === 'Corn';
		const quantity = Math.round(perAcre * ACRES[key]);
		const on = (date, category, name, details) => ({
			fieldId,
			date: `${year}-${date}`,
			season: Number(year),
			category,
			name,
			details,
		});

		return [
			on(corn ? '04-28' : '05-14', 'crop', crop, { species: crop, seedCostPerAcre: corn ? 112 : 64 }),
			...(corn
				? [
						on('05-30', 'input', 'Liquid nitrogen', {
							inputType: 'fertilizer',
							product: 'Liquid nitrogen',
							rate: '46 gal/ac',
							costPerAcre: 85,
						}),
					]
				: []),
			on('06-09', 'input', 'Post-emerge herbicide', {
				inputType: 'herbicide',
				product: 'Post-emerge herbicide',
				rate: '22 oz/ac',
				costPerAcre: corn ? 41 : 36,
			}),
			on(corn ? '10-12' : '09-29', 'harvest', crop, {
				outputType: crop,
				yieldPerAcre: perAcre,
				yieldUnit: 'bu',
				quantity,
				unit: 'bu',
				pricePerUnit: PRICES[crop],
				revenue: Math.round(quantity * PRICES[crop]),
			}),
		];
	});

const soilTests = (fieldId, results) =>
	Object.entries(results).map(([year, [organicMatter, pH, soilRespiration]]) => ({
		fieldId,
		date: `${year}-03-18`,
		season: Number(year),
		category: 'soil_test',
		name: 'Soil Test: Pre-season',
		details: { timing: 'pre-season', sampleDepth: '0-6 in', organicMatter, pH, soilRespiration, labCost: 48 },
	}));

export const events = fields => [
	...Object.keys(YIELDS).flatMap(key => seasons(key, fields[key])),
	...soilTests(fields.north, {
		2022: [2.4, 6.3, 38],
		2023: [2.5, 6.4, 44],
		2024: [2.7, 6.5, 51],
		2025: [2.8, 6.5, 57],
		2026: [3.1, 6.6, 66],
	}),
	...soilTests(fields.east, { 2023: [2.2, 6.1, 33], 2024: [2.3, 6.2, 36], 2025: [2.3, 6.3, 41], 2026: [2.5, 6.4, 46] }),
	...soilTests(fields.creek, { 2024: [3.4, 6.7, 70], 2025: [3.4, 6.8, 69], 2026: [3.5, 6.8, 74] }),
	{
		fieldId: fields.meadow,
		date: '2026-05-08',
		season: YEAR,
		category: 'livestock',
		name: 'Cow-calf pairs (38)',
		details: { species: 'Cattle', headCount: 38 },
	},
	{
		fieldId: fields.south,
		date: '2026-05-20',
		season: YEAR,
		category: 'crop',
		name: 'Grain Sorghum',
		details: { species: 'Grain Sorghum', seedCostPerAcre: 18 },
	},
	{
		fieldId: fields.lane,
		date: '2026-09-04',
		season: YEAR,
		category: 'cover_crop',
		name: 'Cereal Rye + Hairy Vetch',
		details: {
			species: [
				{ name: 'Cereal Rye', rate: 45, unit: 'lbs/ac' },
				{ name: 'Hairy Vetch', rate: 15, unit: 'lbs/ac' },
			],
			seedingMethod: 'drilled',
			seedCostPerAcre: 31,
			applicationCostPerAcre: 12,
		},
	},
	{
		fieldId: fields.south,
		date: '2026-08-11',
		season: YEAR,
		category: 'observation',
		name: 'Weeds along the east edge',
		details: { type: 'weed_pressure', severity: 'Light' },
	},
	{
		fieldId: fields.north,
		date: '2026-10-24',
		season: YEAR,
		category: 'cover_crop',
		name: 'Cereal Rye',
		details: { species: [{ name: 'Cereal Rye', rate: 60, unit: 'lbs/ac' }], seedCostPerAcre: 19 },
	},
	{
		fieldId: fields.south,
		date: '2026-11-04',
		season: YEAR,
		category: 'harvest',
		name: 'Grain Sorghum',
		details: { outputType: 'Grain Sorghum' },
	},
];

export const revenue = (buildings, equipment) => [
	{
		entityType: 'equipment',
		entityId: equipment.tractor,
		entityName: 'Big Green Tractor',
		date: '2026-05-16',
		amount: 1140,
		type: 'Custom hire / contract work',
		description: '12 hours of tillage',
	},
	{
		entityType: 'equipment',
		entityId: equipment.combine,
		entityName: 'Combine',
		date: '2026-07-14',
		amount: 5200,
		type: 'Custom hire / contract work',
		description: 'Wheat harvest for a neighbor',
	},
	{
		entityType: 'building',
		entityId: buildings.shed,
		entityName: 'Machine Shed',
		date: '2026-02-02',
		amount: 900,
		type: 'Storage rental',
		description: 'Winter camper storage',
	},
];

export const BUDGET = [
	{ name: 'Farm insurance', type: 'expense', category: 'Insurance', amount: 1450, frequency: 'quarterly' },
	{ name: 'Shed electricity', type: 'expense', category: 'Utilities', amount: 165, frequency: 'monthly' },
	{ name: 'Camper storage', type: 'income', category: 'Rental income', amount: 900, frequency: 'annual' },
];

export const incidents = (fields, equipment) => [
	{
		entityType: 'equipment',
		entityId: equipment.tractor,
		entityName: 'Big Green Tractor',
		date: '2025-09-17',
		type: 'Equipment Breakdown',
		severity: 'minor',
		description: 'Rear tire cut by a T-post on the lane.',
		estimatedLoss: 1320,
		resolved: true,
	},
	{
		entityType: 'field',
		entityId: fields.creek,
		entityName: 'Creek Bottom',
		date: '2026-06-17',
		type: 'Crop Damage — Hail',
		severity: 'moderate',
		description: 'Strip along the creek, about 9 acres. Leaves shredded, stalks standing.',
		estimatedLoss: 3800,
		insuranceClaim: 'EXAMPLE-114',
	},
];

export const applications = fields =>
	[
		['north', '2026-06-09', 'herbicide', 'Post-emerge herbicide', 22, 'fl oz/ac', 'Broadleaf weeds', 6, 68],
		['creek', '2026-06-09', 'herbicide', 'Post-emerge herbicide', 22, 'fl oz/ac', 'Broadleaf weeds', 7, 71],
		['east', '2026-06-10', 'herbicide', 'Post-emerge herbicide', 20, 'fl oz/ac', 'Waterhemp', 5, 66],
		['east', '2026-07-22', 'fungicide', 'Foliar fungicide', 8, 'fl oz/ac', 'Leaf spot', 4, 74],
		['north', '2026-05-30', 'fertilizer', 'Liquid nitrogen', 46, 'gal/ac', '', 8, 70],
	].map(([key, date, category, product, rate, rateUnit, targetPest, windSpeed, temperature]) => ({
		fieldId: fields[key],
		date,
		category,
		product,
		rate,
		rateUnit,
		targetPest,
		windSpeed,
		temperature,
		acresTreated: ACRES[key],
		totalApplied: Number((rate * ACRES[key]).toFixed(2)),
		totalUnit: rateUnit.replace('/ac', ''),
		method: 'Ground sprayer (broadcast)',
		operatorName: 'A. Operator',
		operatorLicense: 'EXAMPLE',
		...(category !== 'fertilizer' && {
			epaRegNumber: '00000-000',
			activeIngredients: 'As printed on the label',
			rei: 12,
			phi: 60,
		}),
	}));

export const ANIMALS = {
	buttercup: { tagId: '104', name: 'Buttercup', sex: 'female', breed: 'Angus cross', birthDate: '2020-03-11' },
	waffles: { tagId: '117', name: 'Waffles', sex: 'female', breed: 'Hereford', birthDate: '2021-04-02' },
	pickles: { tagId: '121', name: 'Pickles', sex: 'female', breed: 'Angus cross', birthDate: '2022-03-27' },
	gravy: { tagId: '9', name: 'Gravy', sex: 'male', breed: 'Angus', birthDate: '2019-02-20' },
	thistle: {
		tagId: 'S-12',
		name: 'Thistle',
		species: 'sheep',
		sex: 'female',
		breed: 'Dorper',
		birthDate: '2023-02-08',
	},
	bramble: {
		tagId: 'S-15',
		name: 'Bramble',
		species: 'sheep',
		sex: 'female',
		breed: 'Dorper',
		birthDate: '2024-01-30',
	},
};

export const animals = fields =>
	Object.fromEntries(
		Object.entries(ANIMALS).map(([key, animal]) => [
			key,
			{ species: 'cattle', status: 'active', fieldId: fields.meadow, ...animal },
		]),
	);

export const healthRecords = ids => [
	{
		animalId: ids.buttercup,
		date: '2026-10-14',
		type: 'treatment',
		drug: 'Antibiotic',
		dose: '20 mL',
		route: 'SQ',
		withdrawalDays: 28,
		treatedBy: 'Vet',
	},
	{
		animalId: ids.buttercup,
		date: '2026-04-06',
		type: 'vaccination',
		drug: 'Pre-breeding vaccine',
		dose: '2 mL',
		route: 'IM',
	},
	{
		animalId: ids.waffles,
		date: '2026-04-06',
		type: 'vaccination',
		drug: 'Pre-breeding vaccine',
		dose: '2 mL',
		route: 'IM',
	},
];

export const breedingRecords = ids => [
	{ damId: ids.buttercup, breedingDate: '2026-06-20', sire: 'Gravy #9', status: 'confirmed' },
	{
		damId: ids.buttercup,
		breedingDate: '2025-06-14',
		sire: 'Gravy #9',
		status: 'delivered',
		actualBirthDate: '2026-03-22',
		litterSize: 1,
		offspringSurvived: 1,
	},
	{ damId: ids.thistle, breedingDate: '2026-06-08', sire: 'Leased ram', status: 'confirmed' },
];

export const FEEDING = {
	hay: { feedType: 'Hay — Grass', amountPerHead: 25, amountUnit: 'lbs/hd', frequency: 'every_other' },
	mineral: { feedType: 'Loose Mineral', amountPerHead: 4, amountUnit: 'oz/hd', frequency: 'weekly' },
};

export const feedingLogs = (fieldId, ids) => [
	...['2026-10-17', '2026-10-15', '2026-10-13'].map(date => ({
		fieldId,
		date,
		scheduleId: ids.hay,
		type: 'scheduled',
		headCount: 38,
		feedType: FEEDING.hay.feedType,
		amountPerHead: 25,
		amountUnit: 'lbs/hd',
	})),
	{
		fieldId,
		date: '2026-10-16',
		scheduleId: ids.mineral,
		type: 'scheduled',
		headCount: 38,
		feedType: FEEDING.mineral.feedType,
		amountPerHead: 4,
		amountUnit: 'oz/hd',
	},
];

export const SHARE = {
	name: 'Season records',
	purpose: 'audit',
	collections: ['applicationLogs', 'events', 'fields', 'incidents'],
	dateRange: { start: '2026-01-01', end: '2026-12-31' },
};

/** The week ahead, and any day behind it: high, low, rain and wind */
export const weatherOn = date => {
	const ahead = {
		'2026-10-20': [64, 41, 0, 12],
		'2026-10-21': [58, 35, 0, 14],
		'2026-10-22': [51, 27, 0, 11],
		'2026-10-23': [55, 38, 0.1, 17],
		'2026-10-24': [59, 44, 0.9, 19],
		'2026-10-25': [61, 40, 0.2, 13],
		'2026-10-26': [63, 42, 0, 9],
	};
	const [tempMax, tempMin, precipitation, windMax] = ahead[date] ?? [66, 44, Number(date.at(-1)) % 4 ? 0 : 0.31, 12];

	return { tempMax, tempMin, precipitation, windMax, weatherCode: precipitation ? 61 : 1 };
};

const ripple = (x, y) => Math.sin(x / 23) * Math.cos(y / 31) + 0.5 * Math.sin((x + 2 * y) / 17);

/** What a monitor would log crossing the North Circle: a point every few yards, thinner in the southeast */
const monitor = (column, valueAt) => {
	const rows = [];

	for (let x = -102; x <= 102; x += 3) {
		for (let y = -104; y <= 104; y += 3) {
			if (Math.hypot(x, y) > 104) continue;

			const [lng, lat] = at(562 + x, 168 + y);

			rows.push(`${lat.toFixed(6)},${lng.toFixed(6)},${valueAt(x, y).toFixed(1)}`);
		}
	}

	return [`Lat,Lon,${column}`, ...rows].join('\n');
};

const seedsAt = (x, y) => 32 + 2.2 * ripple(x, y) - (x + y) / 90;

export const LAYERS = [
	{
		type: 'yield',
		valueField: 'Yield',
		valueUnit: 'bu/ac',
		crop: 'Corn',
		csv: monitor('Yield', (x, y) => 212 + 6 * (seedsAt(x, y) - 32) + 9 * ripple(y, x)),
	},
	{ type: 'as-applied', valueField: 'Seeds', valueUnit: 'k seeds/ac', crop: 'Corn', csv: monitor('Seeds', seedsAt) },
];
