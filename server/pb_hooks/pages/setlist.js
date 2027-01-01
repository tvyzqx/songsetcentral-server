"use strict";
// Singing along (docs/PARTY-MODUS.md). The secret is in the address after #,
// so it is in no log. All texts are loaded once and stay in this page's
// memory only: without a connection guests go on by themselves. Where the
// leader is comes over PocketBase's realtime line; asking every now and then
// catches whatever got lost.
(() => {
  const { h, t } = SSC;
  const TEXTS = {
    de: {
      title: "Mitsingen", list: "Lieder", previous: "Voriges Lied", next: "Nächstes Lied", smaller: "Schrift kleiner", larger: "Schrift größer",
      back: "Zum aktuellen Lied", playing: "läuft gerade", close: "Schließen", position: (n, all) => `${n} von ${all}`,
      waiting: "Gleich geht es los", waitingText: "Das Lied erscheint hier von selbst. Unter „Lieder“ siehst du schon, was kommt.",
      pause: "Gleich geht es weiter", pauseText: "Zu diesem Lied gibt es hier keinen Text.",
      noText: "Zu diesem Lied gibt es keinen Text.",
      offline: "Keine Verbindung. Du kannst selbst weiterblättern.",
      loading: "Die Lieder werden geladen …", retrying: "Die Zentrale antwortet nicht. Neuer Versuch läuft …",
      ended: "Das Mitsingen ist beendet", endedText: "Diese Adresse gilt nicht mehr. Für eine neue Runde brauchst du den neuen QR-Code.",
      missing: "Die Adresse ist unvollständig", missingText: "Scanne den QR-Code noch einmal.",
      note: "Nur zum Mitsingen hier und heute. Bitte nicht speichern oder weitergeben.",
    },
    en: {
      title: "Sing along", list: "Songs", previous: "Previous song", next: "Next song", smaller: "Smaller text", larger: "Larger text",
      back: "To the current song", playing: "playing now", close: "Close", position: (n, all) => `${n} of ${all}`,
      waiting: "Starting soon", waitingText: "The song appears here by itself. “Songs” already shows what is coming.",
      pause: "We’ll be right back", pauseText: "There are no lyrics here for this song.",
      noText: "There are no lyrics for this song.",
      offline: "No connection. You can turn to the next song yourself.",
      loading: "Loading the songs …", retrying: "The server does not answer. Trying again …",
      ended: "The sing-along is over", endedText: "This address is no longer valid. For another round you need the new QR code.",
      missing: "The address is incomplete", missingText: "Scan the QR code again.",
      note: "For singing along here and now only. Please do not save or pass on.",
    },
    es: {
      title: "Cantar juntos", list: "Canciones", previous: "Canción anterior", next: "Canción siguiente", smaller: "Letra más pequeña", larger: "Letra más grande",
      back: "A la canción actual", playing: "suena ahora", close: "Cerrar", position: (n, all) => `${n} de ${all}`,
      waiting: "Empezamos enseguida", waitingText: "La canción aparece aquí por sí sola. En «Canciones» ya ves lo que viene.",
      pause: "Seguimos enseguida", pauseText: "De esta canción no hay letra aquí.",
      noText: "De esta canción no hay letra.",
      offline: "Sin conexión. Puedes pasar las canciones a mano.",
      loading: "Cargando las canciones …", retrying: "El servidor no responde. Nuevo intento en curso …",
      ended: "Hemos terminado de cantar", endedText: "Esta dirección ya no es válida. Para otra ronda necesitas el nuevo código QR.",
      missing: "La dirección está incompleta", missingText: "Escanea de nuevo el código QR.",
      note: "Solo para cantar aquí y hoy. No lo guardes ni lo compartas, por favor.",
    },
    fr: {
      title: "Chanter ensemble", list: "Chansons", previous: "Chanson précédente", next: "Chanson suivante", smaller: "Texte plus petit", larger: "Texte plus grand",
      back: "À la chanson en cours", playing: "en cours", close: "Fermer", position: (n, all) => `${n} sur ${all}`,
      waiting: "On commence tout de suite", waitingText: "La chanson s'affiche ici toute seule. Sous « Chansons », vous voyez déjà la suite.",
      pause: "On reprend tout de suite", pauseText: "Il n'y a pas de paroles ici pour cette chanson.",
      noText: "Il n'y a pas de paroles pour cette chanson.",
      offline: "Pas de connexion. Vous pouvez passer vous-même à la chanson suivante.",
      loading: "Chargement des chansons …", retrying: "Le serveur ne répond pas. Nouvel essai en cours …",
      ended: "C'est fini pour cette fois", endedText: "Cette adresse n'est plus valable. Pour une nouvelle séance, il vous faut le nouveau code QR.",
      missing: "L'adresse est incomplète", missingText: "Scannez encore une fois le code QR.",
      note: "Seulement pour chanter ici et aujourd'hui. Merci de ne pas enregistrer ni transmettre.",
    },
    it: {
      title: "Cantare insieme", list: "Canzoni", previous: "Canzone precedente", next: "Canzone successiva", smaller: "Testo più piccolo", larger: "Testo più grande",
      back: "Alla canzone in corso", playing: "in corso", close: "Chiudi", position: (n, all) => `${n} di ${all}`,
      waiting: "Si comincia tra poco", waitingText: "La canzone compare qui da sola. In «Canzoni» vedi già che cosa arriva.",
      pause: "Si riprende tra poco", pauseText: "Per questa canzone qui non c'è il testo.",
      noText: "Per questa canzone non c'è il testo.",
      offline: "Nessuna connessione. Puoi sfogliare le canzoni a mano.",
      loading: "Caricamento delle canzoni …", retrying: "Il server non risponde. Nuovo tentativo in corso …",
      ended: "Il canto è finito", endedText: "Questo indirizzo non vale più. Per un altro giro ti serve il nuovo codice QR.",
      missing: "L'indirizzo è incompleto", missingText: "Scansiona di nuovo il codice QR.",
      note: "Solo per cantare qui e oggi. Per favore non salvare e non inoltrare.",
    },
  };

  const token = location.hash.slice(1);
  let set = null; // {name, chords, songs, version, topic}
  let state = /^[A-Za-z0-9]{40}$/.test(token) ? "loading" : "missing"; // then "on" or "ended"
  let now = null; // where the leader is
  let deadline = 0;
  let offline = false;
  let at = -1; // the song shown; -1 = none yet
  let following = true;
  let byHand = false; // scrolled by hand: the place waits until the next song
  let main = null;
  let line = null;
  let lineOpen = false;
  let asked = 0;
  let asking = false;
  let again = false;

  let size = 1;
  try {
    size = Number(localStorage.getItem("ssc-guest-size")) || 1;
  } catch (_) {
    size = 1;
  }

  function resize(by) {
    size = Math.min(2.2, Math.max(0.7, Math.round((size + by) * 10) / 10));
    document.documentElement.style.setProperty("--size", String(size));
    try {
      localStorage.setItem("ssc-guest-size", String(size));
    } catch (_) {
      // Then only for now.
    }
  }

  // --- the page --------------------------------------------------------------

  const playing = () => (now && now.item && set ? set.songs.findIndex((s) => s.item === now.item) : -1);
  /// The leader is at a song that is not shown to guests.
  const hidden = () => !!now && playing() < 0;

  /// The words of a line, each with its chords: a line breaks between words.
  function words(parts) {
    const list = [[]];
    for (const [chord, text] of parts) {
      let first = true;
      for (const piece of text.match(/^\s+|\S+\s*/g) || [text]) {
        if (!first) list.push([]);
        list[list.length - 1].push([first ? chord : "", piece]);
        first = false;
      }
      if (/\s$/.test(text)) list.push([]);
    }
    return list.filter((w) => w.length > 0);
  }

  function drawLine(parts) {
    if (!set.chords || !parts.some(([chord]) => chord)) {
      return h("p.line", {}, parts.map(([, text]) => text).join("").trim());
    }
    return h("p.line", {}, words(parts).map((word) => h("span.word", {}, word.map(([chord, text]) =>
      h(`span.piece${text.trim() ? "" : text ? ".gap" : ".next"}`, {}, h("span.chord", {}, chord), text || " ")))));
  }

  function drawSong(song) {
    const useful = (line) => line.some(([chord, text]) => text.trim() || (set.chords && chord));
    const parts = song.sections.map((s) => ({ ...s, lines: s.lines.filter(useful) })).filter((s) => s.lines.length > 0 || s.label);
    return h("article.song", { id: "song", tabindex: "-1" },
      h("h1", {}, song.title), song.artist && h("p.artist", {}, song.artist),
      parts.some((s) => s.lines.length > 0)
        ? parts.map((s) => h(`section.part${s.kind === "chorus" ? ".chorus" : ""}`, {}, s.label && h("h2", {}, s.label), s.lines.map(drawLine)))
        : h("p.hint", {}, t().noText));
  }

  function message(title, text) {
    return h("div.wait", {}, h("h1", {}, title), h("p", {}, text));
  }

  function draw(target) {
    main = target || main;
    if (!main) return;
    document.querySelectorAll(".controls, dialog").forEach((el) => el.remove());
    if (state === "missing") return main.replaceChildren(message(t().missing, t().missingText));
    if (state === "ended") return main.replaceChildren(message(t().ended, t().endedText));
    if (state === "loading") return main.replaceChildren(message(offline ? t().retrying : t().loading, ""));
    const song = set.songs[at];
    main.replaceChildren(
      h("p.set", {}, set.name),
      h("p.news", { id: "news", role: "status", hidden: !offline }, t().offline),
      song && !(following && hidden()) ? drawSong(song)
        : now ? message(t().pause, t().pauseText) : message(t().waiting, t().waitingText),
      h("p.hint", {}, t().note));
    document.body.append(controls());
    if (following && song) place(false);
  }

  function controls() {
    const live = playing();
    const away = live >= 0 && (at !== live || byHand);
    const button = (label, sign, run, off) =>
      h("button.secondary.round", { type: "button", "aria-label": label, title: label, disabled: off, onclick: run }, sign);
    return h("nav.controls", { "aria-label": t().list }, h("div", {},
      h("button.back", { type: "button", id: "back", hidden: !away, onclick: back }, t().back),
      button(t().previous, "‹", () => turn(-1), at <= 0),
      button(t().smaller, "A−", () => resize(-0.1)),
      h("button.list", { type: "button", onclick: list }, t().list, at >= 0 && h("small", {}, t().position(at + 1, set.songs.length))),
      button(t().larger, "A+", () => resize(0.1)),
      button(t().next, "›", () => turn(1), at >= set.songs.length - 1)));
  }

  function list() {
    const live = playing();
    const close = () => box.close();
    const box = h("dialog", { "aria-label": t().list },
      h("h2", {}, t().list),
      h("ol", {}, set.songs.map((s, i) => h("li", {}, h("button", {
        type: "button", "aria-current": i === at ? "true" : null, onclick: () => { close(); open(i); },
      }, h("span.number", {}, String(i + 1)), h("span", {}, s.title, s.artist && h("small", {}, ` ${s.artist}`)), i === live && h("span.playing", {}, t().playing))))),
      h("button.secondary", { type: "button", onclick: close }, t().close));
    box.addEventListener("close", () => box.remove());
    document.body.append(box);
    box.showModal();
  }

  /// A song the guest chose; the one that is played means following again.
  function open(index) {
    following = index === playing();
    byHand = false;
    at = index;
    draw();
    if (!following) window.scrollTo(0, 0);
  }

  const turn = (by) => open(Math.min(set.songs.length - 1, Math.max(0, at + by)));

  function back() {
    following = true;
    byHand = false;
    at = playing();
    draw();
  }

  /// Where the leader is in the song, as far down as there.
  function place(smooth) {
    const song = document.getElementById("song");
    if (!song || byHand || !now || playing() !== at) return;
    const top = now.part > 0 ? song.getBoundingClientRect().top + window.scrollY + now.part * song.offsetHeight : 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: smooth && !still ? "smooth" : "auto" });
  }

  function scrolled(event) {
    if (event && event.target.closest && event.target.closest("dialog, .controls")) return;
    if (state !== "on" || byHand || !following || playing() < 0) return;
    byHand = true;
    const button = document.getElementById("back");
    if (button) button.hidden = false;
  }

  // --- the connection --------------------------------------------------------

  function connection(ok) {
    if (offline === !ok) return;
    offline = !ok;
    if (state === "loading") return draw();
    const news = document.getElementById("news");
    if (news) news.hidden = ok;
  }

  function end() {
    state = "ended";
    // Nothing stays in the page.
    set = null;
    now = null;
    at = -1;
    if (line) line.close();
    line = null;
    draw();
  }

  function moved(next) {
    // Late news about an earlier place.
    if (!next || (now && next.step < now.step)) return;
    const before = now;
    now = next;
    if (state !== "on") return;
    const same = before && before.item === next.item;
    if (same) return place(true);
    if (following) {
      byHand = false;
      if (playing() >= 0) at = playing();
    }
    draw();
  }

  function received(answer) {
    deadline = Date.now() + answer.seconds * 1000;
    if (answer.songs) {
      const shown = set && set.songs[at] ? set.songs[at].item : null;
      set = answer;
      at = shown ? set.songs.findIndex((s) => s.item === shown) : -1;
      state = "on";
      if (answer.now && !(now && now.step > answer.now.step)) now = answer.now;
      if (following && playing() >= 0) at = playing();
      draw();
    } else {
      moved(answer.now);
    }
  }

  async function ask() {
    if (state === "ended" || state === "missing") return;
    if (asking) {
      again = true;
      return;
    }
    asking = true;
    asked = Date.now();
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch(`/api/ssc/guest-set${set ? `?v=${set.version}` : ""}`, {
        cache: "no-store", signal: stop.signal, headers: { "X-SSC-Guest": token, "X-SSC-Version": "9999.0.0" },
      });
      if (r.status === 404) end();
      else if (r.ok) {
        const answer = await r.json();
        connection(true);
        received(answer);
        listen();
      } else connection(false);
    } catch (_) {
      connection(false);
    }
    clearTimeout(timer);
    asking = false;
    if (again) {
      again = false;
      ask();
    }
  }

  /// A moment that differs from guest to guest: they are all told at once.
  const soon = () => setTimeout(ask, Math.random() * 1500);

  function listen() {
    if (line || !set) return;
    const own = line = new EventSource("/api/realtime");
    own.addEventListener("PB_CONNECT", async (event) => {
      try {
        const r = await fetch("/api/realtime", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-SSC-Version": "9999.0.0" },
          body: JSON.stringify({ clientId: JSON.parse(event.data).clientId, subscriptions: [set.topic] }),
        });
        if (!r.ok) throw new Error(String(r.status));
        lineOpen = true;
        // What happened while nobody listened.
        ask();
      } catch (_) {
        drop(own);
      }
    });
    own.addEventListener(set.topic, (event) => {
      const news = JSON.parse(event.data);
      if (news.ended) end();
      else if (news.changed) soon();
      else moved(news.now);
    });
    own.onerror = () => {
      lineOpen = false;
      // The browser tries again by itself unless it was refused.
      if (own.readyState === EventSource.CLOSED) drop(own);
      // Ask, so that the guest learns whether there is a connection at all.
      if (Date.now() - asked > 1000) ask();
    };
  }

  function drop(own) {
    lineOpen = false;
    own.close();
    if (line === own) line = null;
  }

  const spread = 0.8 + Math.random() * 0.4;
  function tick() {
    if (state === "on" && Date.now() > deadline) return end();
    const wait = (lineOpen ? 30000 : 2500) * spread;
    if (Date.now() - asked > wait) ask();
  }

  /// The screen stays on, where the browser can do that.
  async function awake() {
    try {
      if (state !== "ended" && document.visibilityState === "visible") await navigator.wakeLock.request("screen");
    } catch (_) {
      // Not without https, not on every phone.
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    awake();
    ask();
  });
  window.addEventListener("online", ask);
  window.addEventListener("offline", () => connection(false));
  window.addEventListener("hashchange", () => location.reload());
  window.addEventListener("wheel", scrolled, { passive: true });
  window.addEventListener("touchmove", scrolled, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (state !== "on" || document.querySelector("dialog")) return;
    if (event.key === "ArrowLeft") turn(-1);
    else if (event.key === "ArrowRight") turn(1);
    else if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) scrolled();
  });

  document.documentElement.style.setProperty("--size", String(size));
  SSC.start(TEXTS, draw);
  awake();
  ask();
  setInterval(tick, 1000);
})();
