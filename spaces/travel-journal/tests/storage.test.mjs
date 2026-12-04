import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createStore,
  dateKey,
  shiftDay,
  dayDistance,
} from "../src/storage.mjs";
const options = {
  id: "test",
  defaults: () => ({ lang: "en", count: 0 }),
  delay: 100000,
};
test("SDK read failure never writes defaults; a retry can recover", async () => {
  let fail = true,
    writes = 0;
  const sdk = {
    data: {
      read: async () => {
        if (fail) throw Error("offline");
        return { value: { test: { lang: "zh-CN", count: 7 } } };
      },
      write: async () => {
        writes++;
      },
    },
  };
  const store = createStore({
    ...options,
    sdk,
    storage: () => {
      throw Error("Browser storage must not be accessed");
    },
  });
  await store.load();
  assert.equal(store.getSnapshot().phase, "load-error");
  assert.throws(() => store.update((v) => ({ ...v, count: 1 })));
  await store.flush();
  assert.equal(writes, 0);
  fail = false;
  await store.retry();
  assert.equal(store.getSnapshot().value.count, 7);
});
test("writes are serialized, preserve other namespaces, and persist changes made during a write", async () => {
  let release,
    writeCount = 0,
    concurrent = 0,
    maxConcurrent = 0,
    root = { other: { keep: true }, test: { lang: "en", count: 1 } };
  const sdk = {
    data: {
      read: async () => ({ value: root }),
      write: async (value) => {
        concurrent++;
        maxConcurrent = Math.max(concurrent, maxConcurrent);
        if (++writeCount === 1)
          await new Promise((resolve) => {
            release = resolve;
          });
        root = value;
        concurrent--;
      },
    },
  };
  const store = createStore({ ...options, sdk });
  await store.load();
  store.update((v) => ({ ...v, count: 2 }));
  const pending = store.flush();
  await new Promise((resolve) => setImmediate(resolve));
  store.update((v) => ({ ...v, count: 3, lang: "zh-CN" }));
  release();
  await pending;
  await store.flush();
  assert.equal(root.test.count, 3);
  assert.equal(root.test.lang, "zh-CN");
  assert.equal(root.other.keep, true);
  assert.equal(maxConcurrent, 1);
  assert.equal(store.getSnapshot().phase, "ready");
});
test("failed save keeps working data and retries the latest revision", async () => {
  let root = {},
    fail = true;
  const sdk = {
    data: {
      read: async () => ({ value: root }),
      write: async (v) => {
        if (fail) throw Error("disk");
        root = v;
      },
    },
  };
  const store = createStore({ ...options, sdk });
  await store.load();
  store.update((v) => ({ ...v, count: 42 }));
  await store.flush();
  assert.equal(store.getSnapshot().phase, "save-error");
  assert.equal(store.getSnapshot().value.count, 42);
  fail = false;
  await store.retry();
  assert.equal(root.test.count, 42);
  assert.equal(store.getSnapshot().phase, "ready");
});
test("standalone storage supports repeated saves and read retries without the SDK", async () => {
  let raw,
    fail = true;
  const storage = {
    getItem() {
      if (fail) throw Error("blocked");
      return raw;
    },
    setItem(k, v) {
      raw = v;
    },
  };
  const store = createStore({ ...options, sdk: null, storage: () => storage });
  await store.load();
  assert.equal(store.getSnapshot().phase, "load-error");
  fail = false;
  await store.retry();
  store.update((v) => ({ ...v, count: 1 }));
  await store.flush();
  store.update((v) => ({ ...v, count: 2, lang: "zh-CN" }));
  await store.flush();
  const second = createStore({ ...options, sdk: null, storage: () => storage });
  await second.load();
  assert.equal(second.getSnapshot().value.count, 2);
  assert.equal(second.getSnapshot().value.lang, "zh-CN");
});
test("local calendar arithmetic crosses leap days and month boundaries", () => {
  assert.equal(shiftDay("2028-02-28", 1), "2028-02-29");
  assert.equal(shiftDay("2028-03-01", -1), "2028-02-29");
  assert.equal(dayDistance("2028-03-01", "2028-02-28"), 2);
  assert.equal(dateKey(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
});
