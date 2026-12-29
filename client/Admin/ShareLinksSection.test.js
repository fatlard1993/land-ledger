import { afterEach, expect, spyOn, test } from 'bun:test';
import { Component } from '@vanilla-bean/components';

import { renderShareLinksSection } from './ShareLinksSection.js';

let fetch;
let container;

afterEach(() => {
	container.destroy();
	fetch.mockRestore();
});

test("an existing link's Copy link copies it", async () => {
	const copied = [];

	document.execCommand = () => {
		copied.push(document.activeElement?.value ?? [...document.querySelectorAll('textarea')].at(-1).value);

		return true;
	};
	// As the server answers: the list without the links' secrets, one link with its own
	fetch = spyOn(globalThis, 'fetch').mockImplementation(async url =>
		Response.json(
			String(url) === '/auth/shares/s1'
				? { id: 's1', token: 'share_abc' }
				: [{ id: 's1', name: 'Inspector', purpose: 'audit' }],
		),
	);
	container = new Component({ appendTo: document.body });
	await renderShareLinksSection(container, { onRefresh() {} });

	[...container.elem.querySelectorAll('button')].find(({ textContent }) => textContent === 'Copy link').click();
	for (let tries = 0; tries < 50 && !copied.length; tries++) await Bun.sleep(5);

	expect(copied).toEqual([`${window.location.origin}/shared/share_abc`]);
});
