import context from './context';
import {
	getFeedingLogs,
	getFeedingSchedules,
	getIncidents,
	getLeases,
	getLoans,
	getMaintenance,
	getSupplies,
} from './api';

// The pages the menu shows only once they hold something, and the lists that say so
const PAGES = {
	hasLeases: [getLeases, getLoans],
	hasSupplies: [getSupplies],
	hasIncidents: [getIncidents],
	hasMaintenanceHistory: [getMaintenance],
	hasFeedingHistory: [getFeedingLogs, getFeedingSchedules],
};

/**
 * Keeps the menu's pages in step with the records, wherever in the app one is added or deleted: a write to a list
 * has it fetched again. A list that is refused (loans, to a farmhand) counts as empty.
 * @returns {Promise<void>} Once every list has been read, or refused
 */
export const watchMenuRecords = () =>
	Promise.all(
		Object.entries(PAGES).flatMap(([page, lists]) => {
			const filled = lists.map(() => false);

			return lists.map((list, index) =>
				list({
					onSuccess: ({ body }) => {
						filled[index] = Object.keys(body || {}).length > 0;
						context[page] = filled.includes(true);
					},
				}),
			);
		}),
	);
