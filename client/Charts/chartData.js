// Derive chart data from Events (not Seasons)

import { parseDate, theme } from '@vanilla-bean/components';

import { acresOf } from '../geo';
import parseDetails from '../utils/parseDetails';

const { colors } = theme;

// One line per field, as hex: the charts add a two-digit alpha suffix for their fills
export const FIELD_COLORS = [
	colors.blue,
	colors.green,
	colors.yellow,
	colors.red,
	colors.light(colors.purple),
	colors.teal,
	colors.orange,
	colors.pink,
].map(color => color.toHexString());

// Returns { fieldId: [{year, timing, organicMatter, soilRespiration, pH, brayP, potassium, cec, nitrate}] }
export const soilDataByField = events => {
	const byField = {};

	for (const event of events) {
		if (event.category !== 'soil_test') continue;

		const d = parseDetails(event.details);

		if (!['organicMatter', 'soilRespiration', 'pH', 'brayP', 'potassium', 'cec', 'nitrate'].some(k => d[k] != null))
			continue;

		const year = event.season || (event.date ? parseDate(event.date).getFullYear() : null);

		if (!year) continue;

		if (!byField[event.fieldId]) byField[event.fieldId] = [];

		const timing = d.timing || (event.name?.toLowerCase().includes('post') ? 'post-harvest' : 'pre-season');

		byField[event.fieldId].push({
			year,
			timing,
			organicMatter: d.organicMatter != null ? Number(d.organicMatter) : null,
			soilRespiration: d.soilRespiration != null ? Number(d.soilRespiration) : null,
			pH: d.pH != null ? Number(d.pH) : null,
			brayP: d.brayP != null ? Number(d.brayP) : null,
			potassium: d.potassium != null ? Number(d.potassium) : null,
			cec: d.cec != null ? Number(d.cec) : null,
			nitrate: d.nitrate != null ? Number(d.nitrate) : null,
		});
	}

	for (const id of Object.keys(byField)) byField[id].sort((a, b) => a.year - b.year);

	return byField;
};

// Returns { fieldId: [{year, yieldPerAcre, crop, unit}] } from harvests, one for each crop a season. A crop taken off in
// parts or cuttings is their total over the field's acres. One without its totals, or on a field without acres, is the
// yields as typed, added up. With neither it is left out rather than drawn as a whole-field total.
export const yieldDataByField = (events, fields) => {
	const byField = {};

	for (const event of events) {
		if (event.category !== 'harvest') continue;

		const d = parseDetails(event.details);
		const year = event.season || (event.date ? parseDate(event.date).getFullYear() : null);

		if (!year || (d.quantity == null && d.yieldPerAcre == null)) continue;

		const crop = d.outputType || event.name || 'Harvest';

		((byField[event.fieldId] ??= {})[`${year} ${crop}`] ??= { year, crop, parts: [] }).parts.push(d);
	}

	const sum = (parts, key) => parts.reduce((total, part) => total + Number(part[key] ?? 0), 0);
	const yieldOf = (parts, acres) => {
		const typed = parts.every(({ yieldPerAcre }) => yieldPerAcre != null);
		const hasTotals = acres && parts.every(({ quantity }) => quantity != null);

		if (typed && (parts.length === 1 || !hasTotals))
			return { yieldPerAcre: sum(parts, 'yieldPerAcre'), unit: parts[0].yieldUnit || parts[0].unit };
		if (hasTotals) return { yieldPerAcre: sum(parts, 'quantity') / acres, unit: parts[0].unit };

		return null;
	};

	return Object.fromEntries(
		Object.entries(byField).map(([fieldId, crops]) => [
			fieldId,
			Object.values(crops)
				.map(({ year, crop, parts }) => {
					const found = yieldOf(parts, acresOf(fields[fieldId]));

					return (
						found && { year, yieldPerAcre: Number(found.yieldPerAcre.toFixed(1)), crop, unit: found.unit || 'units' }
					);
				})
				.filter(Boolean)
				.sort((a, b) => a.year - b.year),
		]),
	);
};

// Returns { fieldId: [{year, inputCost, revenue}] }: the cost is per acre, the revenue the whole field's
export const economicsByField = events => {
	const byField = {};

	for (const event of events) {
		const d = parseDetails(event.details);
		const year = event.season || (event.date ? parseDate(event.date).getFullYear() : null);

		if (!year) continue;

		if (!byField[event.fieldId]) byField[event.fieldId] = {};
		if (!byField[event.fieldId][year]) byField[event.fieldId][year] = { year, inputCost: 0, revenue: 0 };

		if (event.category === 'input' && d.costPerAcre) byField[event.fieldId][year].inputCost += Number(d.costPerAcre);
		if (event.category === 'crop' && d.seedCostPerAcre)
			byField[event.fieldId][year].inputCost += Number(d.seedCostPerAcre);
		if (event.category === 'tillage' && d.costPerAcre) byField[event.fieldId][year].inputCost += Number(d.costPerAcre);
		if (event.category === 'harvest' && d.revenue) byField[event.fieldId][year].revenue += Number(d.revenue);
	}

	const result = {};

	for (const [fieldId, yearMap] of Object.entries(byField)) {
		result[fieldId] = Object.values(yearMap)
			.filter(y => y.inputCost || y.revenue)
			.sort((a, b) => a.year - b.year);
	}

	return result;
};

// Returns { fieldId: { year: {livestock, coverCrop} } }
export const practicesByFieldYear = events => {
	const data = {};

	for (const event of events) {
		const year = event.season || (event.date ? parseDate(event.date).getFullYear() : null);

		if (!year) continue;

		if (!data[event.fieldId]) data[event.fieldId] = {};
		if (!data[event.fieldId][year]) data[event.fieldId][year] = {};

		if (event.category === 'livestock') data[event.fieldId][year].livestock = true;
		if (event.category === 'cover_crop') data[event.fieldId][year].coverCrop = true;
	}

	return data;
};

export const allYears = events =>
	[
		...new Set(
			events.map(event => event.season || (event.date ? parseDate(event.date).getFullYear() : null)).filter(Boolean),
		),
	].sort((a, b) => a - b);
