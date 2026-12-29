import { Oxject } from '@vanilla-bean/components';

const context = new Oxject({
	hasLeases: false,
	hasSupplies: false,
	hasIncidents: false,
	hasMaintenanceHistory: false,
	hasFeedingHistory: false,
	currentUser: null, // { id, name, roles } or null when auth disabled
});

/** Whether whoever is signed in may see revenue, budgets and loans, as the server has it: anyone may with sign-in off */
export const seesFinancials = () => {
	const { currentUser } = context;

	return !currentUser || !!currentUser.roles.admin || !!currentUser.roles.financials;
};

export default context;
