import { decks } from "../content.js";
import { buildSession, grade, deckStats, allItems, status } from "../srs.js";
import * as audio from "../audio.js";
import { esc, setTitle } from "../util.js";

// ---------- deck list ----------
export function renderList(el) {
  setTitle("Kāri");
  el.innerHTML = `
    <p class="muted pad">Tap a deck to study. Cards you get wrong come back sooner.</p>
    <div class="list">
      ${decks
        .map((d) => {
          const t = deckStats(d.id);
          const pct = Math.round((t.learned / t.total) * 100);
          return `<div class="deck">
            <a class="row" href="#/study/${d.id}">
              <div><b>${d.title}</b><small>${d.subtitle}</small>
                <div class="bar"><i style="width:${pct}%"></i></div></div>
              <span class="pill">${t.due ? `${t.due} due` : t.fresh ? `${t.fresh} new` : "✓"}</span>
            </a>
            <a class="browse" href="#/browse/${d.id}">List & record audio</a>
          </div>`;
        })
        .join("")}
    </div>`;
}

// ---------- audio controls for a card ----------
function audioControls(cardId) {
  const wrap = document.createElement("div");
  wrap.className = "audio";
  const playBtn = button("▶ Play", "ghost");
  const recBtn = button("🎙 Record", "ghost");
  const delBtn = button("🗑", "ghost small");

  async function refresh() {
    const has = await audio.has(cardId);
    playBtn.hidden = !has;
    delBtn.hidden = !has;
    recBtn.textContent = has ? "🎙 Re-record" : "🎙 Record";
  }

  playBtn.onclick = (e) => { e.stopPropagation(); audio.play(cardId); };
  delBtn.onclick = async (e) => {
    e.stopPropagation();
    if (confirm("Delete this recording?")) { await audio.remove(cardId); refresh(); }
  };
  recBtn.onclick = async (e) => {
    e.stopPropagation();
    if (audio.isRecording()) { audio.stop(); return; }
    try {
      await audio.record(cardId, () => {
        recBtn.textContent = "⏹ Stop";
        recBtn.classList.add("rec");
      });
    } catch (err) {
      alert("Couldn't use the microphone: " + err.message);
    }
    recBtn.classList.remove("rec");
    refresh();
  };

  if (audio.canRecord()) wrap.append(playBtn, recBtn, delBtn);
  else wrap.append(playBtn);
  refresh();
  return wrap;
}

function button(text, cls) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn " + cls;
  b.textContent = text;
  return b;
}

// ---------- study session ----------
export function renderStudy(el, deckId) {
  const isAll = deckId === "all";
  const deck = decks.find((d) => d.id === deckId);
  if (!isAll && !deck) { location.hash = "#/decks"; return; }
  setTitle(isAll ? "Review" : deck.title, isAll ? "#/" : "#/decks");

  const queue = buildSession(isAll ? null : deckId, isAll ? { newLimit: 0 } : {});
  const total = queue.length;
  const retried = new Set();
  let done = 0, right = 0;

  if (!total) {
    el.innerHTML = `<div class="empty">
      <p class="big-emoji">🎉</p>
      <p>Ka pai! Nothing to study here right now.</p>
      <p class="muted">Come back tomorrow, or try a different deck.</p>
      <a class="btn primary" href="#/decks">Decks</a></div>`;
    return;
  }

  function show() {
    const item = queue.shift();
    if (!item) return finish();
    const { card, dir } = item;
    const front = dir === "mi2en" ? card.mi : card.en;
    const back = dir === "mi2en" ? card.en : card.mi;
    const s = status(item);
    const isNew = !s;

    el.innerHTML = `
      <div class="progress"><i style="width:${(done / total) * 100}%"></i></div>
      <p class="dir">${dir === "mi2en" ? "Māori → English" : "English → Māori"}
        ${isNew ? '<span class="pill new">new</span>' : `<span class="pill">box ${s.box}</span>`}
        ${isAll ? `<span class="muted"> · ${esc(item.deck.title)}</span>` : ""}</p>
      <div class="card" id="card">
        <div class="front ${dir === "mi2en" ? "mi" : ""}">${esc(front)}</div>
        <div class="reveal" hidden>
          <hr>
          <div class="back ${dir === "en2mi" ? "mi" : ""}">${esc(back)}</div>
          ${card.note ? `<p class="note">${esc(card.note)}</p>` : ""}
        </div>
        <p class="tap muted">Tap to show the answer</p>
      </div>
      <div class="audio-slot"></div>
      <div class="grade" hidden>
        <button class="btn wrong" id="no">Kāo — again</button>
        <button class="btn right" id="yes">Āe — got it</button>
      </div>`;

    const cardEl = el.querySelector("#card");
    const slot = el.querySelector(".audio-slot");
    // On Māori → English, you can hear the Māori before revealing.
    if (dir === "mi2en") slot.appendChild(audioControls(card.id));

    function reveal() {
      if (!cardEl.querySelector(".reveal").hidden) return;
      cardEl.querySelector(".reveal").hidden = false;
      cardEl.querySelector(".tap").hidden = true;
      el.querySelector(".grade").hidden = false;
      if (dir === "en2mi") slot.appendChild(audioControls(card.id));
    }
    cardEl.onclick = reveal;

    el.querySelector("#yes").onclick = () => { grade(item, true); done++; right++; show(); };
    el.querySelector("#no").onclick = () => {
      grade(item, false);
      // See a missed card once more at the end of this session.
      if (!retried.has(item.key)) { retried.add(item.key); queue.push(item); }
      else done++;
      show();
    };
  }

  function finish() {
    el.innerHTML = `<div class="empty">
      <p class="big-emoji">⭐</p>
      <p><b>Ka pai tō mahi!</b></p>
      <p>${total} card${total === 1 ? "" : "s"} studied${retried.size ? `, ${retried.size} to practise again soon` : ""}.</p>
      <div class="row-btns">
        <a class="btn" href="#/decks">Decks</a>
        <a class="btn primary" href="#/drills">Try a drill</a>
      </div></div>`;
  }

  show();
}

// ---------- browse a deck: see every card, record audio ----------
export function renderBrowse(el, deckId) {
  const deck = decks.find((d) => d.id === deckId);
  if (!deck) { location.hash = "#/decks"; return; }
  setTitle(deck.title, "#/decks");
  const boxes = {};
  for (const i of allItems(deckId)) {
    const s = status(i);
    boxes[i.card.id] = Math.max(boxes[i.card.id] || 0, s ? s.box : 0);
  }
  el.innerHTML = `<p class="muted pad">${esc(deck.subtitle)}. Record yourself (or your kaiako) saying each kupu.</p>
    <a class="btn primary pad-x" href="#/study/${deck.id}">Study this deck</a>
    <div class="list" id="cards"></div>`;
  const list = el.querySelector("#cards");
  for (const card of deck.cards) {
    const row = document.createElement("div");
    row.className = "row browse-row";
    row.innerHTML = `<div><b class="mi">${esc(card.mi)}</b><small>${esc(card.en)}</small>
      ${card.note ? `<small class="note">${esc(card.note)}</small>` : ""}</div>
      <span class="pill">${boxes[card.id] ? "box " + boxes[card.id] : "new"}</span>`;
    row.appendChild(audioControls(card.id));
    list.appendChild(row);
  }
}
