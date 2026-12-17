import { decks } from "../content.js";
import { dueItems, deckStats } from "../srs.js";
import { streak } from "../store.js";
import { setTitle } from "../util.js";

export function render(el) {
  setTitle("Te Reo");
  const due = dueItems().length;
  const s = streak();
  const totals = decks.map((d) => deckStats(d.id));
  const learned = totals.reduce((a, t) => a + t.learned, 0);
  const all = totals.reduce((a, t) => a + t.total, 0);

  el.innerHTML = `
    <section class="hero">
      <p class="greet">Kia ora!</p>
      <div class="stats">
        <div><b>${due}</b><span>due today</span></div>
        <div><b>${s}</b><span>day streak</span></div>
        <div><b>${learned}</b><span>of ${all} learned</span></div>
      </div>
      ${
        due
          ? `<a class="btn primary big" href="#/study/all">Review ${due} card${due === 1 ? "" : "s"}</a>`
          : `<p class="muted">Nothing due. Pick a deck to learn some new kupu.</p>`
      }
    </section>
    <h2>Kāri — flashcards</h2>
    <div class="list">
      ${decks
        .slice(0, 4)
        .map((d) => {
          const t = deckStats(d.id);
          return `<a class="row" href="#/study/${d.id}">
            <div><b>${d.title}</b><small>${d.subtitle}</small></div>
            <span class="pill">${t.due ? `${t.due} due` : t.fresh ? `${t.fresh} new` : "✓"}</span></a>`;
        })
        .join("")}
      <a class="row more" href="#/decks">All decks ›</a>
    </div>
    <h2>Whakaharatau — practice</h2>
    <div class="list">
      <a class="row" href="#/drill/gap"><div><b>Pick the word</b><small>Pronouns, tōku/tāku, kei hea…</small></div><span>›</span></a>
      <a class="row" href="#/drill/build"><div><b>Build the sentence</b><small>Tap the words into order</small></div><span>›</span></a>
      <a class="row more" href="#/drills">All drills ›</a>
    </div>`;
}
