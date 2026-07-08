# Wisdom from the Gita 🪷

A calm, spiritual flashcard website that shows a random verse from the
Bhagavad Gita on every visit.

- **Front of the card** — the verse in its original Sanskrit (Devanagari),
  with an IAST transliteration.
- **Back of the card** — the English meaning. Tap or click the card to flip it.
- **Shuffle** — the "Shuffle — new verse" button deals a fresh verse.
- **Share** — post a verse that speaks to you straight to your socials:
  the native share sheet on mobile (Instagram, WhatsApp, X, …), X /
  WhatsApp / Facebook links on desktop, a downloadable share-card image
  in the site's aesthetic, or copy the verse with a deep link
  (`?verse=2.47`) that opens that exact verse for whoever taps it.

## Authentic text, real shuffle

All **701 verses** of the Bhagavad Gita are included — nothing is generated
or paraphrased. The Sanskrit text and transliteration come from the
open-source [Gita project](https://github.com/gita/gita), and the English
translation is by **Swami Sivananda**.

Shuffling uses a Fisher–Yates-shuffled deck stored in your browser's
localStorage: every visit and every shuffle deals the next card from the
deck, so you never see a repeat until you've been dealt the entire Gita —
then the deck reshuffles.

## Running it

It's a fully static site — no build step, no dependencies.

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` in a browser, or host the folder on any static
host (GitHub Pages, Netlify, etc.).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure — header, flashcard, shuffle button |
| `styles.css` | Indian spiritual aesthetic — sandalwood, maroon, saffron, gold, peacock teal; mandala & jaali patterns |
| `app.js` | Flip interaction, deck shuffling, verse rendering |
| `verses.js` | All 701 verses: Sanskrit, transliteration, English |
