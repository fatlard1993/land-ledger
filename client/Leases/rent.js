import { parseDate } from '@vanilla-bean/components';

/**
 * What a lease the farm pays costs in a calendar year. Each year or month of the lease counts where it begins, so one
 * from March to February is one year's rent, not two. A crop share, or a rate by the hour or use, has no fixed cost: 0.
 * @param {object} lease - The lease, with its `type`, `rateAmount`, `startDate` and `endDate`
 * @param {number} year - The calendar year
 * @param {number} acres - The acres it is for; 0 when it is for something without any, whose rate is then the whole rent
 * @returns {number} Dollars
 */
export const rentInYear = (lease, year, acres) => {
	const rate = Number(lease.rateAmount) || 0;
	const start = lease.startDate ? parseDate(lease.startDate) : null;
	const end = lease.endDate ? parseDate(lease.endDate) : null;
	const running = date => (!start || date >= start) && (!end || date <= end);
	const day = start?.getDate() ?? 1;

	switch (lease.type) {
		case 'monthly':
			return rate * Array.from({ length: 12 }, (_, month) => new Date(year, month, day)).filter(running).length;
		case 'crop_share':
		case 'hourly':
		case 'per_use':
			return 0;
		case 'annual':
			return running(new Date(year, start?.getMonth() ?? 0, day)) ? rate : 0;
		// By the acre, and leases from before a type was kept
		default:
			return running(new Date(year, start?.getMonth() ?? 0, day)) ? rate * (acres || 1) : 0;
	}
};
