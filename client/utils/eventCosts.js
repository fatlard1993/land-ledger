const COSTS = {
	input: ['costPerAcre'],
	tillage: ['costPerAcre'],
	crop: ['seedCostPerAcre'],
	cover_crop: ['seedCostPerAcre', 'applicationCostPerAcre'],
};

/**
 * What an event cost by the acre. A soil test's lab fee is for the whole field, and isn't in it.
 * @param {string} category - The event's category
 * @param {object} details - Its details, parsed
 * @returns {number} Dollars an acre
 */
export const costPerAcre = (category, details) =>
	(COSTS[category] ?? []).reduce((sum, key) => sum + (Number(details[key]) || 0), 0);
