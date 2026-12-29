import { afterEach, expect, spyOn, test } from 'bun:test';
import { resetRequest } from '@vanilla-bean/hypertether';

import context from './context';
import Leases from './Leases/Leases.js';
import Todo from './Todo/Todo.js';

let fetch;
let page;

afterEach(() => {
	page.destroy();
	fetch.mockRestore();
	resetRequest();
	context.currentUser = null;
});

// The server's own rule: loans, revenue and budgets only to an admin or the financials role
const asFarmhand = stored => {
	context.currentUser = { id: 'hand', name: 'Hand', roles: { farmhand: true } };
	fetch = spyOn(globalThis, 'fetch').mockImplementation(async url => {
		const list = new URL(url, 'http://farm').pathname;

		return ['/loans', '/revenue', '/budget-items'].includes(list)
			? new Response(null, { status: 403 })
			: Response.json(stored[list] ?? {});
	});
};

const shown = async View => {
	page = new View({ appendTo: document.body });
	for (let tries = 0; tries < 50; tries++) await Bun.sleep(5);

	return page.elem.textContent;
};

test('a farmhand, who may not see loans, still has a To Do page', async () => {
	asFarmhand({ '/equipment': { e1: { id: 'e1', name: 'Sprayer', status: 'needs_service' } } });

	expect(await shown(Todo)).toContain('Sprayer');
});

test('and a Leases page', async () => {
	asFarmhand({ '/leases': { l1: { id: 'l1', role: 'tenant', landlordName: 'Fence Row', type: 'crop_share' } } });

	expect(await shown(Leases)).toContain('Fence Row');
});
