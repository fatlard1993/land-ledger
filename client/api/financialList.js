import { seesFinancials } from '../context';

/**
 * A list only the financials role may read, as an empty one to anyone else: asked for, the server would refuse it, and
 * a page with one list refused shows none of the others
 * @param {Function} list - The resource's own list request
 * @returns {Function} The same request, made only by those who may make it
 */
export const financialList = list => options =>
	seesFinancials() ? list(options) : Promise.resolve({ status: 'success', body: {} });
