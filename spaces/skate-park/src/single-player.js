// The physics/gameplay code expects a room-shaped state container. This object
// has one local player and no transport, peers, heartbeat or cross-tab sharing.
export function createSinglePlayer() {
  const callbacks = new Map();
  const user = {
    id:
      globalThis.goBotSpace?.newId?.() ??
      crypto.randomUUID?.() ??
      Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join(""),
    country: "XX",
    state: {},
  };
  const users = new Map();
  const notify = (key, ...args) => {
    for (const fn of callbacks.get(key) ?? []) fn(...args);
  };
  return {
    users,
    user,
    roomId: "solo",
    status: "idle",
    connected: false,
    transport: null,
    on(key, fn) {
      if (!callbacks.has(key)) callbacks.set(key, new Set());
      callbacks.get(key).add(fn);
      return () => callbacks.get(key)?.delete(fn);
    },
    setUserState(value) {
      user.state = structuredClone(value);
    },
    async join() {
      if (this.connected) return;
      users.set(user.id, user);
      this.connected = true;
      this.status = "connected";
      notify("status", { status: this.status });
      notify("ready");
    },
    leave() {
      this.connected = false;
      this.status = "idle";
      users.clear();
      notify("status", { status: this.status });
    },
    emit() {
      return false;
    },
  };
}
