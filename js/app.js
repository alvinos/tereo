import * as home from "./views/home.js";
import * as flashcards from "./views/flashcards.js";
import * as drills from "./views/drills.js";
import * as settings from "./views/settings.js";
import { stop as stopRecording } from "./audio.js";

// route pattern → [view module, tab to highlight]
const routes = [
  [/^\/$/, home.render, "home"],
  [/^\/decks$/, flashcards.renderList, "decks"],
  [/^\/study\/(all|[\w-]+)$/, flashcards.renderStudy, "decks"],
  [/^\/browse\/([\w-]+)$/, flashcards.renderBrowse, "decks"],
  [/^\/drills$/, drills.renderList, "drills"],
  [/^\/drill\/(\w+)$/, drills.renderDrill, "drills"],
  [/^\/settings$/, settings.render, "settings"],
];

const view = document.getElementById("view");
document.getElementById("back").addEventListener("click", (e) => {
  location.hash = e.currentTarget.dataset.href || "#/";
});

function router() {
  stopRecording();
  const path = location.hash.replace(/^#/, "") || "/";
  for (const [re, render, tab] of routes) {
    const m = path.match(re);
    if (m) {
      document.querySelectorAll(".tabs a").forEach((a) =>
        a.classList.toggle("active", a.dataset.tab === tab)
      );
      view.innerHTML = "";
      view.scrollTop = 0;
      window.scrollTo(0, 0);
      render(view, ...m.slice(1));
      return;
    }
  }
  location.hash = "#/";
}

window.addEventListener("hashchange", router);
router();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((e) => console.warn("SW failed", e));
  });
}
