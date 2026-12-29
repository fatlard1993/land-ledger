import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'bun:test';

const dir = mkdtempSync(join(tmpdir(), 'll-cert-'));

afterAll(() => rmSync(dir, { recursive: true, force: true }));

test('the certificate is written beside the database it is for', async () => {
	mkdirSync(join(dir, 'home'));

	const { exitCode } = Bun.spawnSync(
		['bun', join(import.meta.dir, 'generate-cert.js'), '--database', join(dir, 'farm.json')],
		// A home of its own, so nothing is ever written in the real one
		{ env: { ...process.env, HOME: join(dir, 'home') } },
	);

	expect(exitCode).toBe(0);
	expect(existsSync(join(dir, 'farm-cert.pem'))).toBe(true);
	expect(existsSync(join(dir, 'farm-key.pem'))).toBe(true);
});
