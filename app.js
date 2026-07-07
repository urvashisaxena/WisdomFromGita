/* Wisdom from the Gita — flashcard logic.
   A Fisher–Yates-shuffled deck of all verses is kept in localStorage,
   so every visit (and every shuffle) deals a fresh verse with no
   repeats until the whole Gita has been seen; then it reshuffles. */

(function () {
  "use strict";

  const DECK_KEY = "gita-deck-v1";
  const POS_KEY = "gita-deck-pos-v1";

  const card = document.getElementById("flashcard");
  const inner = document.getElementById("cardInner");
  const refFront = document.getElementById("refFront");
  const refBack = document.getElementById("refBack");
  const sanskritEl = document.getElementById("sanskritText");
  const translitEl = document.getElementById("translitText");
  const englishEl = document.getElementById("englishText");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const deckNote = document.getElementById("deckNote");

  const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

  function toDevanagari(n) {
    return String(n).replace(/\d/g, (d) => DEVANAGARI_DIGITS[+d]);
  }

  function fisherYates(n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function loadDeck() {
    try {
      const deck = JSON.parse(localStorage.getItem(DECK_KEY));
      const pos = parseInt(localStorage.getItem(POS_KEY), 10);
      if (
        Array.isArray(deck) &&
        deck.length === GITA_VERSES.length &&
        Number.isInteger(pos) &&
        pos >= 0
      ) {
        return { deck, pos };
      }
    } catch (e) {
      /* corrupted storage — start fresh */
    }
    return { deck: fisherYates(GITA_VERSES.length), pos: 0 };
  }

  function saveDeck(state) {
    try {
      localStorage.setItem(DECK_KEY, JSON.stringify(state.deck));
      localStorage.setItem(POS_KEY, String(state.pos));
    } catch (e) {
      /* private browsing — shuffling still works within this visit */
    }
  }

  let state = loadDeck();

  function nextVerse() {
    if (state.pos >= state.deck.length) {
      state = { deck: fisherYates(GITA_VERSES.length), pos: 0 };
    }
    const verse = GITA_VERSES[state.deck[state.pos]];
    state.pos += 1;
    saveDeck(state);
    return verse;
  }

  function renderVerse(verse) {
    refFront.textContent =
      "अध्याय " + toDevanagari(verse.c) + " · श्लोक " + toDevanagari(verse.v);
    refBack.textContent = "Chapter " + verse.c + " · Verse " + verse.v;

    sanskritEl.textContent = verse.sa;
    translitEl.textContent = verse.tr;
    englishEl.textContent = verse.en;

    sanskritEl.classList.toggle("long", verse.sa.length > 220);
    englishEl.classList.toggle("long", verse.en.length > 320);

    const seen = ((state.pos - 1) % GITA_VERSES.length) + 1;
    deckNote.textContent =
      "Verse " + seen + " of " + GITA_VERSES.length + " in this shuffle";
  }

  function flip() {
    card.classList.toggle("is-flipped");
  }

  let swapping = false;

  function shuffleNewVerse() {
    if (swapping) return;
    swapping = true;

    card.classList.remove("is-flipped", "is-entering");
    card.classList.add("is-leaving");

    setTimeout(() => {
      renderVerse(nextVerse());
      card.classList.remove("is-leaving");
      card.classList.add("is-entering");
      setTimeout(() => {
        card.classList.remove("is-entering");
        swapping = false;
      }, 520);
    }, 300);
  }

  card.addEventListener("click", flip);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flip();
    }
  });
  shuffleBtn.addEventListener("click", shuffleNewVerse);

  // every visit opens on a fresh verse from the deck
  renderVerse(nextVerse());
})();
