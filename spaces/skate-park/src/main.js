import "./application.css";
import "./World.css";
import "./Game.css";
import "./VirtualShadows.css";
import "./style.css";
import { connectStorage, MemoryStorage } from "./storage.js";
import { createSinglePlayer } from "./single-player.js";
const start = document.querySelector("#start"),
  screen = document.querySelector("#start-screen"),
  playIcon = document.querySelector(".start-play"),
  loading = document.querySelector(".start-loading"),
  percent = document.querySelector("#loading-percent"),
  ring = document.querySelector(".loading-progress"),
  loadingLabel = document.querySelector("#loading-label"),
  status = document.querySelector("#save-status"),
  retry = document.querySelector("#retry-save");
let persistence,
  game,
  failed = false,
  wantsPlay = false;
function showStatus(state) {
  status.textContent =
    { error: "存档失败 · 点击重试", saving: "正在保存…" }[state] ?? "";
  retry.hidden = state !== "error";
}
retry.onclick = () => persistence?.flush().catch(() => {});
function updateLoading(state) {
  const active = wantsPlay && state.stage !== "ready";
  start.dataset.loading = active ? "true" : "";
  playIcon.toggleAttribute("hidden", active);
  loading.hidden = !active;
  loadingLabel.hidden = !active;
  if (active) {
    const progress = Math.max(0, Math.min(99, Math.round(state.pct || 0)));
    percent.textContent = String(progress);
    ring.style.strokeDashoffset = String(100 - progress);
    start.setAttribute("aria-label", `正在加载 ${progress}%`);
  }
  if (wantsPlay && state.stage === "ready") screen.remove();
}
function play() {
  if (failed) {
    window.location.reload();
    return;
  }
  wantsPlay = true;
  start.disabled = true;
  updateLoading(game?.s.getState() ?? { stage: "loading", pct: 0 });
  if (!game) return;
  game.o();
  updateLoading(game.s.getState());
}
start.onclick = play;
async function boot() {
  if (window.__goBotSpaceMedia?.preview) {
    screen.remove();
    const image = new Image();
    image.src = new URL("preview.jpg", document.baseURI).href;
    image.style.cssText = "width:100%;height:100%;object-fit:cover";
    document.querySelector("#root").append(image);
    return;
  }
  const sdk = window.goBotSpace;
  persistence = await connectStorage({
    sdk,
    browserStorage: sdk ? undefined : window.localStorage,
    onStatus: showStatus,
  });
  window.__spaceStorage = persistence.storage;
  window.__spaceSessionStorage = new MemoryStorage();
  window.__createLocalRoom = createSinglePlayer;
  window.__spaceView = "skate";
  game = await import("./application.js");
  window.__skatePark = { persistence, game };
  game.s.subscribe(updateLoading);
  // Escape uses the existing game mode; the app owns its minimal resume screen.
  game.P.subscribe(({ mode }) => {
    if (!wantsPlay) return;
    if (mode === "menu") {
      start.disabled = false;
      updateLoading({ stage: "ready", pct: 100 });
      start.setAttribute("aria-label", "继续滑行");
      document.body.append(screen);
    } else if (game.s.getState().stage === "ready") screen.remove();
  });
  if (wantsPlay) play();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) persistence.flush().catch(() => {});
  });
  window.addEventListener("message", ({ data }) => {
    if (data?.channel === "go-bot-space-pause") {
      window.dispatchEvent(new Event("blur"));
      persistence.flush().catch(() => {});
    }
  });
}
boot().catch((error) => {
  failed = true;
  wantsPlay = false;
  start.disabled = false;
  updateLoading({ stage: "idle", pct: 0 });
  loadingLabel.hidden = false;
  loadingLabel.textContent = "加载失败，点击重试";
  start.setAttribute("aria-label", "重新加载");
  console.error(error);
});
