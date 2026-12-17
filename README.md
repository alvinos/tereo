# Te Reo — flashcards & drills

A small offline app for practising te reo Māori from my night-course notes (REO201/202).
It is a Progressive Web App: open it once in Chrome on Android, choose **Install app**, and it works offline from the home screen.

## Features
- **Kāri (flashcards)** — 11 decks, both directions (Māori → English and English → Māori), with Leitner spaced repetition (boxes 1–5, reviewed after 0 / 1 / 3 / 7 / 16 days).
- **Record your own audio** for any card (🎙 on the card, or "List & record audio" under a deck). Stored on the phone only.
- **Whakaharatau (drills)** — Translate, Pick the word (pronouns, tōku/tāku, kei hea, numbers), Build the sentence (word tiles), Answer the pātai (typed, with macron keys; missing macrons count as "nearly").
- Pronunciation guide, progress backup/restore, dark mode.

## Adding content
Everything you learn lives in [js/content.js](js/content.js). Add cards to a deck, add a deck, or add drill items by copying an existing line.
Don't change the `id` of a card you've already studied, because your progress and recordings are linked to it.

Then **bump `CACHE_VERSION` in [sw.js](sw.js)** (e.g. `tereo-v1` → `tereo-v2`) so your phone downloads the new version.
If you add a new file, also add it to the `FILES` list in `sw.js`.

## Run on the computer
```
python -m http.server 8000
```
Then open http://localhost:8000 in your browser.

## Publish on GitHub Pages
1. Create an empty repository on github.com (e.g. `tereo`) and push this folder to it.
2. In the repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`** → Save.
3. After a minute the app is live at `https://<your-username>.github.io/tereo/`.
4. On your phone, open that link in Chrome → ⋮ menu → **Install app** (or *Add to Home screen*).

To update later: edit, bump `CACHE_VERSION`, then `git commit` and `git push`. Open the app once while online and it updates. Close and reopen it if you don't see the change.
