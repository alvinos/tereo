import { pronunciation } from "../content.js";
import { get, save, replace, reset, audioStore } from "../store.js";
import { esc, setTitle } from "../util.js";
import { canRecord } from "../audio.js";

export async function render(el) {
  setTitle("Tautuhinga");
  const s = get();
  el.innerHTML = `
    <h2>Whakahua — pronunciation</h2>
    <div class="panel">
      <table class="vowels">${pronunciation.vowels
        .map(([v, d]) => `<tr><td class="mi">${v} / ${v.normalize("NFD")}̄</td><td>${esc(d)}</td></tr>`)
        .join("")}</table>
      <ul>${pronunciation.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
    </div>

    <h2>Study</h2>
    <div class="panel">
      <label class="field">New cards per session
        <select id="newPer">${[5, 10, 15, 20]
          .map((n) => `<option ${n === s.settings.newPerSession ? "selected" : ""}>${n}</option>`)
          .join("")}</select>
      </label>
    </div>

    <h2>Your data</h2>
    <div class="panel">
      <p class="muted">Progress and recordings are stored only on this phone. Back up your progress now and then.</p>
      <p id="rec-count" class="muted"></p>
      ${canRecord() ? "" : '<p class="muted">Recording needs the app opened over https (e.g. GitHub Pages).</p>'}
      <div class="row-btns wrap">
        <button class="btn" id="export">Back up progress</button>
        <label class="btn">Restore backup<input type="file" id="import" accept="application/json" hidden></label>
        <button class="btn wrong" id="reset">Reset progress</button>
      </div>
    </div>
    <p class="muted center small">Te Reo · flashcards & drills from your REO201 / 202 notes</p>`;

  audioStore.keys().then((k) => {
    el.querySelector("#rec-count").textContent = `${k.length} recording${k.length === 1 ? "" : "s"} saved.`;
  }).catch(() => {});

  el.querySelector("#newPer").onchange = (e) => {
    get().settings.newPerSession = Number(e.target.value);
    save();
  };

  el.querySelector("#export").onclick = () => {
    const blob = new Blob([JSON.stringify(get(), null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tereo-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  el.querySelector("#import").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data.cards) throw new Error("Not a Te Reo backup file");
      if (confirm("Replace your current progress with this backup?")) {
        replace(data);
        alert("Progress restored.");
        location.hash = "#/";
      }
    } catch (err) {
      alert("Couldn't restore: " + err.message);
    }
  };

  el.querySelector("#reset").onclick = () => {
    if (confirm("Reset ALL flashcard and drill progress? (Recordings are kept.)")) {
      reset();
      location.hash = "#/";
    }
  };
}
