import { translate, gaps, builds, qa } from "../content.js";
import { get, recordDrill } from "../store.js";
import { esc, shuffle, sample, check, macronBar, setTitle } from "../util.js";

const ROUNDS = 10;

const types = {
  translate: { title: "Translate", desc: "Pick the right meaning — both directions", make: makeTranslate },
  gap: { title: "Pick the word", desc: "Pronouns, tōku/tāku, kei hea, numbers", make: makeGap },
  build: { title: "Build the sentence", desc: "Tap the words into the right order", make: makeBuild },
  qa: { title: "Answer the pātai", desc: "Type your answer in te reo (macron keys provided)", make: makeQa },
};

export function renderList(el) {
  setTitle("Whakaharatau");
  const stats = get().drills;
  el.innerHTML = `<p class="muted pad">${ROUNDS} questions each. Every answer comes with a tip from class.</p>
    <div class="list">
    ${Object.entries(types)
      .map(([id, t]) => {
        const s = stats[id];
        return `<a class="row" href="#/drill/${id}">
          <div><b>${t.title}</b><small>${t.desc}</small></div>
          <span class="pill">${s ? `best ${s.best}%` : "›"}</span></a>`;
      })
      .join("")}
    </div>`;
}

export function renderDrill(el, type) {
  const t = types[type];
  if (!t) { location.hash = "#/drills"; return; }
  setTitle(t.title, "#/drills");
  const questions = t.make();
  let i = 0, score = 0;

  function next() {
    if (i >= questions.length) return finish();
    const q = questions[i];
    el.innerHTML = `
      <div class="progress"><i style="width:${(i / questions.length) * 100}%"></i></div>
      <p class="dir">Question ${i + 1} of ${questions.length}</p>
      <div class="q"></div>
      <div class="feedback" hidden></div>`;
    q(el.querySelector(".q"), (result, answerText, tip) => {
      if (result === "right") score++;
      else if (result === "macron") score += 0.5;
      const fb = el.querySelector(".feedback");
      fb.hidden = false;
      fb.className = "feedback " + result;
      fb.innerHTML = `
        <p class="verdict">${
          result === "right" ? "✓ Tika!" : result === "macron" ? "≈ Nearly — watch the macrons" : "✗ Not quite"
        }</p>
        ${result !== "right" ? `<p>Answer: <b class="mi">${esc(answerText)}</b></p>` : ""}
        ${tip ? `<p class="tip">💡 ${esc(tip)}</p>` : ""}
        <button class="btn primary" id="next">${i + 1 < questions.length ? "Next ›" : "Finish"}</button>`;
      const nb = fb.querySelector("#next");
      nb.onclick = () => { i++; next(); };
      nb.focus();
      fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function finish() {
    const total = questions.length;
    recordDrill(type, score, total);
    const pct = Math.round((score / total) * 100);
    el.innerHTML = `<div class="empty">
      <p class="big-emoji">${pct >= 80 ? "🌟" : pct >= 50 ? "👍" : "💪"}</p>
      <p><b>${score} / ${total}</b> (${pct}%)</p>
      <p class="muted">${pct >= 80 ? "Ka rawe! Excellent." : pct >= 50 ? "Ka pai! Keep going." : "Kia kaha — practice makes progress."}</p>
      <div class="row-btns">
        <a class="btn" href="#/drills">Drills</a>
        <button class="btn primary" id="again">Again</button>
      </div></div>`;
    el.querySelector("#again").onclick = () => renderDrill(el, type);
  }

  next();
}

// ---- multiple choice helper ----
function choices(container, options, correct, done) {
  const box = document.createElement("div");
  box.className = "choices";
  for (const opt of options) {
    const b = document.createElement("button");
    b.className = "btn choice";
    b.textContent = opt;
    b.onclick = () => {
      box.querySelectorAll("button").forEach((x) => {
        x.disabled = true;
        if (x.textContent === correct) x.classList.add("right");
      });
      if (opt !== correct) b.classList.add("wrong");
      done(opt === correct ? "right" : "wrong");
    };
    box.appendChild(b);
  }
  container.appendChild(box);
}

// ---- 1. translate ----
function makeTranslate() {
  return sample(translate, ROUNDS).map((item) => (el, done) => {
    const toEn = Math.random() < 0.5;
    const prompt = toEn ? item.mi : item.en;
    const correct = toEn ? item.en : item.mi;
    const others = sample(translate.filter((x) => x !== item), 3).map((x) => (toEn ? x.en : x.mi));
    el.innerHTML = `<p class="label">${toEn ? "What does this mean?" : "How do you say this in te reo?"}</p>
      <p class="prompt ${toEn ? "mi" : ""}">${esc(prompt)}</p>`;
    choices(el, shuffle([correct, ...others]), correct, (r) => done(r, correct));
  });
}

// ---- 2. fill the gap ----
function makeGap() {
  return sample(gaps, ROUNDS).map((item) => (el, done) => {
    const html = esc(item.mi).replace("___", '<span class="gap">___</span>');
    el.innerHTML = `<p class="label">Fill the gap</p>
      <p class="prompt mi">${html}</p>
      <p class="en">${esc(item.en)}</p>`;
    choices(el, shuffle(item.options), item.answer, (r) => {
      el.querySelector(".gap").textContent = item.answer;
      done(r, item.mi.replace("___", item.answer), item.tip);
    });
  });
}

// ---- 3. sentence builder ----
function makeBuild() {
  return sample(builds, ROUNDS).map((item) => (el, done) => {
    const words = item.mi.split(" ");
    const tiles = shuffle([...words, ...(item.extra || [])]);
    el.innerHTML = `<p class="label">Build this in te reo</p>
      <p class="prompt">${esc(item.en)}</p>
      <div class="answer-line" id="ans"><span class="muted placeholder">Tap the words below</span></div>
      <div class="tiles" id="pool"></div>
      <button class="btn primary" id="check" disabled>Check</button>`;
    const ans = el.querySelector("#ans");
    const pool = el.querySelector("#pool");
    const checkBtn = el.querySelector("#check");
    let locked = false;

    function update() {
      ans.querySelector(".placeholder").hidden = ans.querySelectorAll(".tile").length > 0;
      checkBtn.disabled = ans.querySelectorAll(".tile").length === 0;
    }
    for (const w of tiles) {
      const t = document.createElement("button");
      t.className = "tile";
      t.textContent = w;
      t.onclick = () => {
        if (locked) return;
        (t.parentElement === pool ? ans : pool).appendChild(t);
        update();
      };
      pool.appendChild(t);
    }
    checkBtn.onclick = () => {
      locked = true;
      checkBtn.hidden = true;
      const built = [...ans.querySelectorAll(".tile")].map((t) => t.textContent).join(" ");
      done(built === item.mi ? "right" : "wrong", item.mi, null);
    };
  });
}

// ---- 4. question & answer (typed) ----
function makeQa() {
  return sample(qa, ROUNDS).map((item) => (el, done) => {
    el.innerHTML = `<p class="label">Answer the pātai in te reo</p>
      <p class="prompt mi">${esc(item.q)}</p>
      <p class="en">Say: “${esc(item.say)}”</p>
      <form id="f"><input id="inp" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Type your answer…">
      <div class="bar-slot"></div>
      <button class="btn primary" id="check">Check</button></form>`;
    const inp = el.querySelector("#inp");
    el.querySelector(".bar-slot").appendChild(macronBar(inp));
    el.querySelector("#f").onsubmit = (e) => {
      e.preventDefault();
      if (!inp.value.trim()) return;
      inp.disabled = true;
      el.querySelector("#check").hidden = true;
      el.querySelector(".macrons").hidden = true;
      done(check(inp.value, item.answers), item.answers[0], item.tip);
    };
    setTimeout(() => inp.focus(), 50);
  });
}
