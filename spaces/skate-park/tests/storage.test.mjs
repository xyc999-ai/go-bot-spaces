import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectStorage, MemoryStorage } from '../src/storage.js';

test('Space hydration is read-only and saving preserves unrelated business data', async () => {
  let value = { notes: 'keep', skatePark: { extra: 42, storage: { 'skate.best.race': '900' } } }, writes = 0;
  const sdk = { data: { async read() { return { value: structuredClone(value) }; }, async write(next) { value = next; writes++; } } };
  const { storage, flush } = await connectStorage({ sdk });
  assert.equal(storage.getItem('skate.best.race'), '900'); assert.equal(writes, 0);
  value.other = 'changed by another feature';
  storage.setItem('skate.outfit', '{"head":"cat"}'); await flush();
  assert.equal(value.notes, 'keep'); assert.equal(value.other, 'changed by another feature');
  assert.equal(value.skatePark.extra, 42); assert.equal(value.skatePark.storage['skate.outfit'], '{"head":"cat"}');
});

test('failed loading never creates or overwrites a save', async () => {
  let writes = 0;
  await assert.rejects(connectStorage({ sdk: { data: { read: async () => { throw Error('offline'); }, write: async () => { writes++; } } } }), /offline/);
  assert.equal(writes, 0);
});

test('mutations during an asynchronous save are committed in order', async () => {
  let value = {}, release, announce;
  const started = new Promise(resolve => { announce = resolve; });
  const blocked = new Promise(resolve => { release = resolve; });
  let writes = 0;
  const sdk = { data: { read: async () => ({ value }), write: async next => {
    writes++; if (writes === 1) { announce(); await blocked; } value = next;
  } } };
  const { storage, flush } = await connectStorage({ sdk });
  storage.setItem('skate.best.test', '100'); const pending = flush(); await started;
  storage.setItem('skate.best.test', '200'); release(); await pending;
  assert.equal(value.skatePark.storage['skate.best.test'], '200'); assert.equal(writes, 2);
});

test('failed saves keep the working progress and support retry', async () => {
  let fail = true, value = {};
  const states = [];
  const { storage, flush } = await connectStorage({ sdk: { data: { read: async () => ({ value }), write: async next => { if (fail) throw Error('offline'); value = next; } } }, onStatus: s => states.push(s) });
  storage.setItem('skate.quest.test', '{"done":true}'); await assert.rejects(flush(), /offline/);
  assert.equal(storage.getItem('skate.quest.test'), '{"done":true}');
  fail = false; await flush(); assert.equal(value.skatePark.storage['skate.quest.test'], '{"done":true}');
  assert.ok(states.includes('error')); assert.equal(states.at(-1), 'saved');
});

test('standalone saves survive a new connection', async () => {
  const backing = new MemoryStorage();
  const first = await connectStorage({ browserStorage: backing });
  first.storage.setItem('skate.trail', '3'); await first.flush();
  const next = await connectStorage({ browserStorage: backing }); assert.equal(next.storage.getItem('skate.trail'), '3');
});
