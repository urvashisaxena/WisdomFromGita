/* Wisdom from the Gita — flashcard logic.
   A Fisher–Yates-shuffled deck of all verses is kept in localStorage,
   so every visit (and every shuffle) deals a fresh verse with no
   repeats until the whole Gita has been seen; then it reshuffles.
   A verse can be shared to socials via the Web Share API (mobile
   share sheet), share-intent links, a generated card image, or a
   deep link (?verse=2.47) that opens that exact verse. */

(function () {
  "use strict";

  const DECK_KEY = "gita-deck-v1";
  const POS_KEY = "gita-deck-pos-v1";

  const card = document.getElementById("flashcard");
  const refFront = document.getElementById("refFront");
  const refBack = document.getElementById("refBack");
  const sanskritEl = document.getElementById("sanskritText");
  const translitEl = document.getElementById("translitText");
  const englishEl = document.getElementById("englishText");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const deckNote = document.getElementById("deckNote");
  const shareBtn = document.getElementById("shareBtn");
  const shareMenu = document.getElementById("shareMenu");
  const shareToast = document.getElementById("shareToast");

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
  let currentVerse = null;

  function nextVerse() {
    if (state.pos >= state.deck.length) {
      state = { deck: fisherYates(GITA_VERSES.length), pos: 0 };
    }
    const verse = GITA_VERSES[state.deck[state.pos]];
    state.pos += 1;
    saveDeck(state);
    return verse;
  }

  function renderVerse(verse, fromDeck) {
    currentVerse = verse;
    refFront.textContent =
      "अध्याय " + toDevanagari(verse.c) + " · श्लोक " + toDevanagari(verse.v);
    refBack.textContent = "Chapter " + verse.c + " · Verse " + verse.v;

    sanskritEl.textContent = verse.sa;
    translitEl.textContent = verse.tr;
    englishEl.textContent = verse.en;

    sanskritEl.classList.toggle("long", verse.sa.length > 220);
    englishEl.classList.toggle("long", verse.en.length > 320);

    if (fromDeck) {
      const seen = ((state.pos - 1) % GITA_VERSES.length) + 1;
      deckNote.textContent =
        "Verse " + seen + " of " + GITA_VERSES.length + " in this shuffle";
    } else {
      deckNote.textContent = "A verse shared with you";
    }
  }

  function flip() {
    card.classList.toggle("is-flipped");
  }

  let swapping = false;

  function shuffleNewVerse() {
    if (swapping) return;
    swapping = true;
    closeShareMenu();

    // once the reader shuffles, leave the shared deep link behind
    if (location.search) {
      history.replaceState(null, "", location.pathname);
    }

    card.classList.remove("is-flipped", "is-entering");
    card.classList.add("is-leaving");

    setTimeout(() => {
      renderVerse(nextVerse(), true);
      card.classList.remove("is-leaving");
      card.classList.add("is-entering");
      setTimeout(() => {
        card.classList.remove("is-entering");
        swapping = false;
      }, 520);
    }, 300);
  }

  /* ————————————— sharing ————————————— */

  function verseUrl(verse) {
    return (
      location.origin + location.pathname + "?verse=" + verse.c + "." + verse.v
    );
  }

  function shareText(verse) {
    return (
      "“" + verse.en + "”\n— Bhagavad Gita " + verse.c + "." + verse.v
    );
  }

  let toastTimer = null;
  function toast(msg) {
    shareToast.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (shareToast.textContent = ""), 3500);
  }

  function closeShareMenu() {
    shareMenu.hidden = true;
    shareBtn.setAttribute("aria-expanded", "false");
  }

  function toggleShareMenu() {
    const open = shareMenu.hidden;
    shareMenu.hidden = !open;
    shareBtn.setAttribute("aria-expanded", String(open));
  }

  /* Draws the verse as a portrait share card (1080×1350) in the site's
     palette, so it can be posted as an image on Instagram & friends. */
  async function makeShareImage(verse) {
    const W = 1080;
    const H = 1350;

    const sanskritFont = '"Tiro Devanagari Sanskrit", serif';
    const englishFont = '"Cormorant Garamond", Georgia, serif';
    const capsFont = '"Marcellus", serif';
    try {
      await Promise.all([
        document.fonts.load("64px " + sanskritFont, verse.sa),
        document.fonts.load("48px " + englishFont, verse.en),
        document.fonts.load("32px " + capsFont, "CHAPTER"),
      ]);
    } catch (e) {
      /* fonts unavailable — canvas falls back to system serif */
    }

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // sandalwood background with soft glows
    ctx.fillStyle = "#f8f1e4";
    ctx.fillRect(0, 0, W, H);
    let g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * 0.6);
    g.addColorStop(0, "rgba(217,142,50,0.14)");
    g.addColorStop(1, "rgba(217,142,50,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, H * 0.6);
    g.addColorStop(0, "rgba(31,111,107,0.12)");
    g.addColorStop(1, "rgba(31,111,107,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // double gold frame
    ctx.strokeStyle = "#b98a2e";
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = "rgba(185,138,46,0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(58, 58, W - 116, H - 116);

    ctx.textAlign = "center";

    // wraps a paragraph into lines that fit, honouring existing newlines
    function wrapLines(text, font, maxWidth) {
      ctx.font = font;
      const out = [];
      for (const raw of text.split("\n")) {
        const words = raw.trim().split(/\s+/);
        let line = "";
        for (const word of words) {
          const probe = line ? line + " " + word : word;
          if (ctx.measureText(probe).width > maxWidth && line) {
            out.push(line);
            line = word;
          } else {
            line = probe;
          }
        }
        if (line) out.push(line);
      }
      return out;
    }

    // choose the largest size (within a range) whose lines fit the width
    function fitLines(text, family, maxSize, minSize, maxWidth) {
      for (let size = maxSize; size >= minSize; size -= 4) {
        const font = size + "px " + family;
        const lines = wrapLines(text, font, maxWidth);
        const widest = Math.max(
          ...lines.map((l) => ctx.measureText(l).width)
        );
        if (widest <= maxWidth) return { font, size, lines };
      }
      const font = minSize + "px " + family;
      return { font, size: minSize, lines: wrapLines(text, font, maxWidth) };
    }

    const maxWidth = W - 220;
    const sa = fitLines(verse.sa, sanskritFont, 60, 34, maxWidth);
    const en = fitLines("“" + verse.en + "”", englishFont, 46, 30, maxWidth);

    const saLineH = sa.size * 1.75;
    const enLineH = en.size * 1.55;
    const blockH =
      sa.lines.length * saLineH + 90 /* divider */ + en.lines.length * enLineH;
    let y = Math.max(300, (H - blockH) / 2 + 40);

    // om + reference header
    ctx.fillStyle = "#d98e32";
    ctx.font = "88px " + sanskritFont;
    ctx.fillText("ॐ", W / 2, 170);
    ctx.fillStyle = "#1f6f6b";
    ctx.font = "30px " + capsFont;
    ctx.fillText(
      "B H A G A V A D  G I T A   ·   " + verse.c + " . " + verse.v,
      W / 2,
      240
    );

    // sanskrit
    ctx.fillStyle = "#5b2333";
    ctx.font = sa.font;
    for (const line of sa.lines) {
      ctx.fillText(line, W / 2, y);
      y += saLineH;
    }

    // lotus divider
    y += 10;
    ctx.strokeStyle = "#b98a2e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 160, y);
    ctx.lineTo(W / 2 - 40, y);
    ctx.moveTo(W / 2 + 40, y);
    ctx.lineTo(W / 2 + 160, y);
    ctx.stroke();
    ctx.font = "34px serif";
    ctx.fillStyle = "#d98e32";
    ctx.fillText("✿", W / 2, y + 12);
    y += 80;

    // english
    ctx.fillStyle = "#3e2723";
    ctx.font = en.font;
    for (const line of en.lines) {
      ctx.fillText(line, W / 2, y);
      y += enLineH;
    }

    // footer
    ctx.fillStyle = "#7a3b4a";
    ctx.font = "italic 26px " + englishFont;
    ctx.fillText("translation by Swami Sivananda", W / 2, H - 150);
    ctx.fillStyle = "#1f6f6b";
    ctx.font = "26px " + capsFont;
    ctx.fillText(location.host + location.pathname, W / 2, H - 100);

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("no image"))),
        "image/png"
      );
    });
  }

  async function shareNative(verse) {
    const data = { title: "Wisdom from the Gita", text: shareText(verse), url: verseUrl(verse) };
    try {
      const blob = await makeShareImage(verse);
      const file = new File(
        [blob],
        "gita-" + verse.c + "-" + verse.v + ".png",
        { type: "image/png" }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        data.files = [file];
      }
    } catch (e) {
      /* image failed — share text + link only */
    }
    try {
      await navigator.share(data);
    } catch (e) {
      /* user closed the share sheet */
    }
  }

  async function downloadImage(verse) {
    try {
      const blob = await makeShareImage(verse);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "gita-" + verse.c + "-" + verse.v + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("Card image saved — ready to post 🪷");
    } catch (e) {
      toast("Couldn't create the image in this browser.");
    }
  }

  async function copyVerse(verse) {
    const text = shareText(verse) + "\n" + verseUrl(verse);
    try {
      await navigator.clipboard.writeText(text);
      toast("Verse & link copied — paste it anywhere 🪷");
    } catch (e) {
      toast("Copying isn't available in this browser.");
    }
  }

  function openIntent(kind, verse) {
    const text = shareText(verse);
    const url = verseUrl(verse);
    let intent;
    if (kind === "x") {
      intent =
        "https://twitter.com/intent/tweet?text=" +
        encodeURIComponent(text) +
        "&url=" +
        encodeURIComponent(url);
    } else if (kind === "whatsapp") {
      intent = "https://wa.me/?text=" + encodeURIComponent(text + "\n" + url);
    } else {
      intent =
        "https://www.facebook.com/sharer/sharer.php?u=" +
        encodeURIComponent(url) +
        "&quote=" +
        encodeURIComponent(text);
    }
    window.open(intent, "_blank", "noopener,width=600,height=650");
  }

  function handleShareAction(kind) {
    if (!currentVerse) return;
    if (kind === "native") shareNative(currentVerse);
    else if (kind === "image") downloadImage(currentVerse);
    else if (kind === "copy") copyVerse(currentVerse);
    else openIntent(kind, currentVerse);
    closeShareMenu();
  }

  /* ————————————— wiring ————————————— */

  card.addEventListener("click", flip);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flip();
    }
  });
  shuffleBtn.addEventListener("click", shuffleNewVerse);

  const nativeItem = shareMenu.querySelector('[data-share="native"]');
  if (navigator.share) nativeItem.hidden = false;

  shareBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleShareMenu();
  });

  shareMenu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-share]");
    if (item) handleShareAction(item.dataset.share);
  });

  document.addEventListener("click", (e) => {
    if (!shareMenu.hidden && !e.target.closest(".share-wrap")) closeShareMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeShareMenu();
  });

  /* ————————————— first render ————————————— */

  // a shared deep link (?verse=2.47) opens that exact verse;
  // otherwise every visit deals a fresh verse from the deck
  const ref = new URLSearchParams(location.search).get("verse");
  let opened = false;
  if (ref) {
    const m = ref.match(/^(\d{1,2})\.(\d{1,2})$/);
    if (m) {
      const found = GITA_VERSES.find(
        (x) => x.c === +m[1] && x.v === +m[2]
      );
      if (found) {
        renderVerse(found, false);
        opened = true;
      }
    }
  }
  if (!opened) renderVerse(nextVerse(), true);
})();
