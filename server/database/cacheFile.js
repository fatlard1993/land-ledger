import { Low } from 'lowdb';
import Log from '@vanilla-bean/log';
import { jsonFile } from './jsonFile.js';

const log = new Log({ tag: 'cache' });

// A JSON file holding one map of cached answers under `key`; writes queue behind each other so two never overlap,
// and a failed write is logged without stopping the next
export const cacheFile = ({ key, label }) => {
	const cache = {
		db: null,
		_writeQueue: Promise.resolve(),
		get entries() {
			return cache.db?.data?.[key];
		},
		async init({ path }) {
			// A write still queued finishes first: two instances writing one file race on its temporary file
			await cache._writeQueue;

			cache.db = new Low(jsonFile(path), { [key]: {} });

			await cache.db.read();

			cache.db.data = { [key]: {}, ...(cache.db.data || {}) };

			await cache.db.write();
		},
		write() {
			cache._writeQueue = cache._writeQueue
				.catch(() => {})
				.then(() => cache.db.write())
				.catch(error => log.error(`${label} write failed:`, error));

			return cache._writeQueue;
		},
		flush() {
			return cache._writeQueue;
		},
	};

	return cache;
};
