import { afterEach, expect, test } from 'bun:test';

import MaintenanceDialog from './MaintenanceDialog.js';

let dialog;

afterEach(() => dialog.elem.remove());

const save = async ({ update }) => {
	const saved = [];

	dialog = new MaintenanceDialog({
		equipment: { id: 'e1', name: 'Tractor', usage: 1500 },
		onSave: (record, { usage }) => void saved.push([record.usageAtService, usage]),
	});
	dialog.form.options.data.type = 'Oil Change';
	dialog.form.options.data.usageAtService = '1200';
	dialog.elem.querySelector('input[type="checkbox"]').checked = update;
	[...dialog.elem.querySelectorAll('button')].find(({ textContent }) => textContent.trim() === 'Save').click();
	for (let tries = 0; tries < 50 && !saved.length; tries++) await Bun.sleep(5);

	return saved;
};

test("the machine's hours follow the record's only when the box is ticked", async () => {
	expect(await save({ update: true })).toEqual([[1200, 1200]]);
	dialog.elem.remove();
	expect(await save({ update: false })).toEqual([[1200, null]]);
});
