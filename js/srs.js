// Leitner spaced repetition: 5 boxes. Right → up a box, wrong → back to box 1.
import { decks } from "./content.js";
import { get, save, today, markPractised } from "./store.js";

// Days until next review once a card reaches each box (index = box - 1).
export const INTERVALS = [0, 1, 3, 7, 16];
export const DIRS = ["mi2en", "en2mi"];

export const key = (cardId, dir) => `${cardId}|${dir}`;

export function allItems(deckId) {
  const list = deckId ? decks.filter((d) => d.id === deckId) : decks;
  const items = [];
  for (const deck of list) {
    for (const card of deck.cards) {
      for (const dir of DIRS) items.push({ deck, card, dir, key: key(card.id, dir) });
    }
  }
  return items;
}

export function status(item) {
  return get().cards[item.key];
}

export function isDue(item) {
  const s = status(item);
  return !!s && s.due <= today();
}

export function dueItems(deckId) {
  return allItems(deckId).filter(isDue);
}

export function newItems(deckId) {
  return allItems(deckId).filter((i) => !status(i));
}

export function deckStats(deckId) {
  const items = allItems(deckId);
  let due = 0, fresh = 0, learned = 0;
  for (const i of items) {
    const s = status(i);
    if (!s) fresh++;
    else {
      if (s.due <= today()) due++;
      if (s.box >= 4) learned++;
    }
  }
  return { total: items.length, due, fresh, learned };
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A study session: everything due, then some new cards.
// New cards show Māori → English first; English → Māori is introduced once
// you've seen the Māori side.
export function buildSession(deckId, { newLimit } = {}) {
  const limit = newLimit ?? get().settings.newPerSession;
  const due = shuffle(dueItems(deckId));
  let fresh = newItems(deckId);
  const seenMi = new Set(
    allItems(deckId).filter((i) => i.dir === "mi2en" && status(i)).map((i) => i.card.id)
  );
  fresh = fresh.filter((i) => i.dir === "mi2en" || seenMi.has(i.card.id));
  return [...due, ...fresh.slice(0, limit)];
}

export function grade(item, correct) {
  const cards = get().cards;
  const s = cards[item.key] || { box: 0, seen: 0, right: 0, wrong: 0 };
  s.seen++;
  if (correct) {
    s.right++;
    s.box = Math.min(5, Math.max(1, s.box + 1));
  } else {
    s.wrong++;
    s.box = 1;
  }
  s.due = today(INTERVALS[s.box - 1]);
  cards[item.key] = s;
  markPractised();
  save();
  return s;
}
