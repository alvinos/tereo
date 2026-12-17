// Small shared helpers.

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample(arr, n) {
  return shuffle(arr).slice(0, n);
}

// Lower-case, drop punctuation, collapse spaces.
export function normalise(s) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,?!;:"“”‘’'()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripMacrons(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC");
}

// Returns "right", "macron" (right apart from macrons) or "wrong".
export function check(input, answers) {
  const n = normalise(input);
  if (answers.some((a) => normalise(a) === n)) return "right";
  const bare = stripMacrons(n);
  if (answers.some((a) => stripMacrons(normalise(a)) === bare)) return "macron";
  return "wrong";
}

// Macron key bar that inserts into the given input.
export function macronBar(input) {
  const bar = document.createElement("div");
  bar.className = "macrons";
  for (const ch of ["ā", "ē", "ī", "ō", "ū"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = ch;
    b.addEventListener("pointerdown", (e) => e.preventDefault()); // keep keyboard open
    b.addEventListener("click", () => {
      const { selectionStart: s, selectionEnd: e, value } = input;
      input.value = value.slice(0, s) + ch + value.slice(e);
      input.selectionStart = input.selectionEnd = s + 1;
      input.focus();
    });
    bar.appendChild(b);
  }
  return bar;
}

// back: hash to go to when the ‹ button is pressed (e.g. "#/decks"), or null.
export function setTitle(text, back = null) {
  document.getElementById("title").textContent = text;
  document.title = text === "Te Reo" ? "Te Reo" : `${text} · Te Reo`;
  const b = document.getElementById("back");
  b.hidden = !back;
  b.dataset.href = back || "";
}
