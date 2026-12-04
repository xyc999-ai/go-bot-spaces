// The upstream game expects synchronous Storage. Space exposes asynchronous JSON.
// Hydrate before importing the game; keep a synchronous working copy thereafter.
export class MemoryStorage {
  constructor(value = {}, onChange = () => {}) {
    this.values = new Map(
      Object.entries(value).filter(([, v]) => typeof v === "string"),
    );
    this.onChange = onChange;
  }
  get length() {
    return this.values.size;
  }
  key(i) {
    return [...this.values.keys()][i] ?? null;
  }
  getItem(key) {
    return this.values.get(String(key)) ?? null;
  }
  setItem(key, value) {
    key = String(key);
    value = String(value);
    if (this.values.get(key) === value) return;
    this.values.set(key, value);
    this.onChange();
  }
  removeItem(key) {
    if (this.values.delete(String(key))) this.onChange();
  }
  clear() {
    if (this.length) {
      this.values.clear();
      this.onChange();
    }
  }
  snapshot() {
    return Object.fromEntries(this.values);
  }
}

export async function connectStorage({
  sdk,
  browserStorage,
  onStatus = () => {},
}) {
  const key = "skate-park:save";
  const namespace = "skatePark";
  // A read failure must not turn into an empty save that overwrites existing data.
  const initial = sdk
    ? ((await sdk.data.read()).value?.[namespace]?.storage ?? {})
    : JSON.parse(browserStorage.getItem(key) ?? "{}");
  let revision = 0,
    saved = 0,
    timer,
    active;
  const storage = new MemoryStorage(initial, () => {
    revision++;
    onStatus("dirty");
    clearTimeout(timer);
    timer = setTimeout(() => flush().catch(() => {}), 400);
  });
  async function flush() {
    clearTimeout(timer);
    if (active) {
      await active;
      if (revision === saved) return;
    }
    if (revision === saved) return;
    active = (async () => {
      while (saved < revision) {
        const target = revision,
          snapshot = storage.snapshot();
        onStatus("saving");
        try {
          if (sdk) {
            const current = (await sdk.data.read()).value;
            await sdk.data.write({
              ...current,
              [namespace]: { ...current?.[namespace], storage: snapshot },
            });
          } else browserStorage.setItem(key, JSON.stringify(snapshot));
          saved = target;
          onStatus("saved");
        } catch (error) {
          onStatus("error", error);
          throw error;
        }
      }
    })();
    try {
      await active;
    } finally {
      active = undefined;
    }
  }
  return { storage, flush, mode: sdk ? "space" : "local" };
}
