// Each app owns a JSON namespace. SDK data is private to the installed Space.
export function createStore({
  id,
  defaults,
  validate = () => true,
  sdk = globalThis.window?.goBotSpace,
  storage = () => globalThis.localStorage,
  delay = 300,
}) {
  let snapshot = { phase: "loading", value: null, error: null },
    root = {},
    listeners = new Set(),
    revision = 0,
    saved = 0,
    timer,
    running,
    loading;
  const emit = (patch) => {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((fn) => fn());
  };
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const api = {
    getSnapshot: () => snapshot,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    async load() {
      if (loading) return loading;
      emit({ phase: "loading", error: null });
      loading = Promise.resolve().then(async () => {
        try {
          if (sdk) root = (await sdk.data.read()).value ?? {};
          else {
            const raw = storage().getItem(id);
            root = raw ? JSON.parse(raw) : {};
          }
          const value = root[id] ?? defaults();
          if (!validate(value)) throw Error("Invalid saved data");
          emit({ phase: "ready", value: clone(value), error: null });
        } catch (error) {
          emit({ phase: "load-error", error });
        } finally {
          loading = null;
        }
      });
      return loading;
    },
    update(fn) {
      if (
        !snapshot.value ||
        snapshot.phase === "load-error" ||
        snapshot.phase === "loading"
      )
        throw Error("Data is not ready");
      const value = typeof fn === "function" ? fn(snapshot.value) : fn;
      if (!validate(value)) throw Error("Invalid application data");
      revision++;
      emit({ value, phase: "saving", error: null });
      clearTimeout(timer);
      timer = setTimeout(() => {
        void api.flush();
      }, delay);
    },
    async flush() {
      clearTimeout(timer);
      if (running) {
        await running;
        if (saved < revision && snapshot.phase !== "save-error")
          return api.flush();
        return;
      }
      if (saved >= revision || !snapshot.value) return;
      running = Promise.resolve().then(async () => {
        try {
          while (saved < revision) {
            const target = revision,
              value = clone(snapshot.value),
              next = { ...root, [id]: value };
            if (sdk) await sdk.data.write(next);
            else storage().setItem(id, JSON.stringify(next));
            root = next;
            saved = target;
          }
          emit({ phase: "ready", error: null });
        } catch (error) {
          emit({ phase: "save-error", error });
        } finally {
          running = null;
        }
      });
      return running;
    },
    retry() {
      if (snapshot.phase === "load-error") return api.load();
      emit({ phase: "saving", error: null });
      return api.flush();
    },
  };
  return api;
}
export function newId() {
  if (globalThis.window?.goBotSpace?.newId) return window.goBotSpace.newId();
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
}
// Avoid UTC day shifts: every calendar key denotes the user's local date.
export function dateKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function parseDay(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
export function shiftDay(key, count) {
  const date = parseDay(key);
  date.setDate(date.getDate() + count);
  return dateKey(date);
}
export function dayDistance(a, b) {
  return Math.round(
    (Date.UTC(...a.split("-").map((n, i) => +n - (i === 1 ? 1 : 0))) -
      Date.UTC(...b.split("-").map((n, i) => +n - (i === 1 ? 1 : 0)))) /
      86400000,
  );
}
