import "./application.css";
import "./World.css";
import "./Game.css";
import "./VirtualShadows.css";
import "./style.css";
import { connectStorage, MemoryStorage } from "./storage.js";
import { createSinglePlayer } from "./single-player.js";
const start = document.querySelector("#start"),
  screen = document.querySelector("#start-screen"),
  status = document.querySelector("#save-status"),
  retry = document.querySelector("#retry-save");
let persistence,
  game,
  wantsPlay = false;
function showStatus(state) {
  status.textContent =
    { error: "存档失败 · 点击重试", saving: "正在保存…" }[state] ?? "";
  retry.hidden = state !== "error";
}
retry.onclick = () => persistence?.flush().catch(() => {});
function updateLoading(state) {
  start.dataset.loading = state.stage === "loading" ? "true" : "";
  if (wantsPlay && state.stage === "ready") screen.remove();
}
function play() {
  wantsPlay = true;
  start.disabled = true;
  start.dataset.loading = "true";
  start.setAttribute("aria-label", "正在载入");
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
      start.dataset.loading = "";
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
  status.textContent = "加载失败：" + error.message;
  console.error(error);
});
