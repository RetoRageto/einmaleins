// Brainstack: Welten mit eigenen Themen → Münzen und Packs → Sammelalbum (BrainDex).
// Rechnen, Zeitbalken und Münzen kommen aus core/. Welten und Namen stehen in welten.js.
(function () {
  'use strict';
  const C = window.Core, L = C.L, D = window.Deck, A = window.Aufgaben;

  // ---------- Stellschrauben ----------
  const CFG = {
    // Abgestimmt per Simulation: bei etwa 30 Minuten pro Tag ist die Sammlung nach rund 50 Spielstunden komplett.
    PACK_PRICE: 500,                      // Standard-Pack (Karten aus allen offenen Welten): beste Chance auf neue Karten
    WORLD_PACK_PRICE: 750,               // Welten-Pack (nur Karten einer Welt): gezielt, dafür teurer
    GLANZ: 1 / 200,                        // Chance je Karte auf die Glanzversion
    PITY_R: 'UR',                          // Garantie: Ultra Rare oder besser …
    PITY_L: 30,                            // … spätestens im 30. Pack ohne eine solche …
    PITY_L_MIN: 5,                         // … gegen Ende der Sammlung schon nach 5 Packs
    NEW_BONUS: 0.1,                        // Chance je Karte, gezielt eine noch fehlende zu ziehen: am Anfang 10 % …
    NEW_BONUS_MAX: 0.9,                    // … steigt mit der Sammlung bis 90 %, damit die letzten Karten nicht ewig fehlen
    NEW_RARE_FROM: 'RR',                   // ab Double Rare …
    NEW_RARE_X: 1,                         // … kein Extra-Bonus mehr (seltene Karten sollen die letzten sein)
    NEW_COMMON_X: 1.5,                     // Common und Uncommon: Neu-Bonus 1,5-fach, damit sie zuerst komplett sind
    PITY_MISSING_FROM: 0.8,                // Garantie-Karte ist erst ab 80 % der Sammlung eine fehlende
    DUST: { C: 5, U: 10, R: 20, RR: 50, UR: 150, HR: 400 }, // Sternenstaub für eine doppelte Karte
    STORE_SIZE: 5,
    STORE_PRICE: { R: { dust: 80, coins: 1000 }, RR: { dust: 250, coins: 2500 }, UR: { dust: 600, coins: 7500 }, HR: { dust: 1500, coins: 15000 } },
    STORE_LATE_L: 0.8,                     // ab 80 % der Sammlung bietet der Karten-Shop täglich eine fehlende …
    STORE_LATE_R: ['HR', 'UR'],            // … Hyper Rare an (oder, wenn keine mehr fehlt, eine Ultra Rare)
    STORE_MISSING: ['R', 'RR'],            // sonst bevorzugt der Shop fehlende Karten nur bei Rare und Double Rare
    REROLL: [50, 100, 200, 400],
    // Ränge: Punkte in Welten mit Rechen-Aufgaben; im 1×1 zählt der Anteil gemeisterter Rechnungen
    RANKS: ['Bronze', 'Silber', 'Gold', 'Platin', 'Diamant', 'Meister'],
    RANK_POINTS: [0, 900, 3000, 6000, 9600, 15000],
    RANK_1x1: [0, 0.2, 0.4, 0.65, 0.85, 1],
    UNLOCK_RANK: 2,                        // ab diesem Rang (2 = Gold) öffnet sich die nächste Welt (etwa alle 2 bis 3 Spielstunden)
    WELCOME_PACKS: 2,                      // Gratis-Welten-Packs beim Freischalten einer Welt
    START_PACKS: 3,                        // Willkommens-Packs der ersten Welt zum Start
    RANG_PACKS: [2, 4, 5],                 // Rang-Pack bei Gold, Diamant und Meister
    MEISTER_EVERY: 6,                      // 1×1: ein Meister-Pack je 6 gemeisterte Rechnungen
    STEP: 1500,                            // alle 1500 Punkte (erstmals erreicht) ein Welten-Pack
    PAID_ROUNDS_PER_WORLD: 3,              // volle Münzen für die ersten 3 Runden pro Welt und Tag, danach die Hälfte
    MEISTER_FACTOR: 0.5,                   // Münz-Faktor sinkt auf die Hälfte, wenn eine Welt Rang Meister hat (1×1: gemeisterte Rechnung)
    FOCUS_FACTOR: 1.5,                     // Fokus-Welt (Eltern): zusätzlicher Münz-Faktor
    QUEST_ROUNDS: 2,                       // Tagesaufgabe: so viele Runden in der Fokus-Welt → Welten-Pack
    POINTS: { fastBase: 3, slow: 1, wrong: -4 },  // schnell richtig: 3 + Stufe der Aufgabe
    // Schwierigkeit: ab diesen Punkten einer Welt kommen schwerere Aufgaben (Stufen 1–5)
    DIFF_POINTS: [0, 150, 500, 1100, 2000],
    LEVELS_BY_DIFF: [[1, 1, 2], [1, 2, 2, 3], [2, 3, 3, 4], [3, 4, 4, 5], [4, 5, 5]],
    ODDS: {
      normal: { C: 72, U: 26, R: 1.7, RR: 0.25, UR: 0.04, HR: 0.01 },
      rare:   { U: 44.5, R: 45.4, RR: 7.2, UR: 1.8, HR: 1.1 },
      luck:   { C: 46, U: 37.8, R: 11, RR: 3.7, UR: 1.15, HR: 0.35 },
      epic:   { RR: 86, UR: 11, HR: 3 },
      top:    { RR: 62, UR: 30, HR: 8 },
      store:  { R: 55, RR: 33, UR: 10, HR: 2 }
    },
    PACKS: {
      standard:   { name: 'Standard-Pack',      slots: ['normal', 'normal', 'normal', 'rare', 'luck'], tag: '5 Karten aus allen offenen Welten' },
      welt:       { name: 'Welten-Pack',        slots: ['normal', 'normal', 'normal', 'rare', 'luck'], tag: '5 Karten aus einer Welt' },
      tag:        { name: 'Tages-Pack',         slots: ['normal', 'normal', 'luck'], tag: '3 Karten für die erste Runde des Tages' },
      willkommen: { name: 'Willkommens-Pack',   slots: ['normal', 'normal', 'normal', 'rare', 'luck'], tag: 'Neue Welt freigeschaltet' },
      stufe:      { name: 'Welten-Pack',        slots: ['normal', 'normal', 'normal', 'rare', 'luck'], tag: 'Für je 1500 Punkte in einer Welt' },
      level:      { name: 'Aufstiegs-Pack',     slots: ['normal', 'normal', 'normal', 'rare', 'luck'], tag: 'Neue Schwierigkeitsstufe erreicht' },
      meister:    { name: 'Meister-Pack',       slots: ['normal', 'normal', 'normal', 'rare', 'rare', 'luck'], tag: '6 Karten' },
      rang:       { name: 'Rang-Pack',          slots: ['normal', 'normal', 'normal', 'rare', 'rare', 'luck'], tag: '6 Karten' },
      reihe:      { name: 'Reihen-Pack',        slots: ['normal', 'normal', 'rare', 'rare', 'rare', 'luck', 'epic'], tag: '7 Karten · mind. 1 Double Rare' },
      quest:      { name: 'Fokus-Pack',         slots: ['normal', 'normal', 'luck'], tag: '3 Karten für die Tagesaufgabe' },
      komplett:   { name: 'Champion-Pack',      slots: ['normal', 'normal', 'rare', 'rare', 'rare', 'luck', 'epic'], tag: 'Welt komplett! 7 Karten aus allen Welten' }
    }
  };
  const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const RANK = r => D.RARITY[r].rank;

  // ---------- Welten ----------
  const WORLDS = [...new Set(D.CONFIG.map(w => w.nr).concat(D.SETS))].sort((a, b) => a - b);
  const topic = w => D.worldTopic(w);
  const wname = w => C.esc(D.worldName(w));
  const W1x1 = WORLDS.find(w => topic(w) === 'einmaleins') || null;
  const playable = w => topic(w) === 'einmaleins' || !!A.THEMEN[topic(w)];
  const topicName = w => A.NAMES[topic(w)] || 'nur Sammelkarten';

  // ---------- Zusatzteil im Spielstand ----------
  // dev[gerät] = { v: Version, k: Packs, p: Packs seit der letzten Ultra Rare oder besser, c/g/x: Karten normal/Glanz/eingeschmolzen,
  //               de/ds: Staub erhalten/ausgegeben, wp/wm: Punkte je Welt plus/minus, wr: Runden je Welt }
  // Jedes Gerät schreibt nur seinen eigenen Eintrag; beim Abgleich gewinnt die höhere Version.
  const emptyCol = () => ({ dev: {}, grants: {}, opened: {}, gp: {}, unlocked: {}, focus: { w: 0, t: 0 }, fav: { v: [], t: 0 }, store: { day: '', rolls: 0, offer: [], bought: {} } });
  const sorted = o => Object.keys(o).sort().reduce((a, k) => (a[k] = o[k], a), {});
  function normalize(s) {
    s.app = 'kx';
    const c = Object.assign(emptyCol(), s.col && typeof s.col === 'object' ? s.col : {});
    ['dev', 'grants', 'opened', 'gp', 'unlocked'].forEach(k => { if (!c[k] || typeof c[k] !== 'object') c[k] = {}; });
    if (!c.fav || !Array.isArray(c.fav.v)) c.fav = { v: [], t: 0 };
    if (!c.focus || typeof c.focus !== 'object') c.focus = { w: 0, t: 0 };
    if (!c.store || !Array.isArray(c.store.offer)) c.store = emptyCol().store;
    s.col = c;
    return s;
  }
  function merge(out, a, b) {
    const A1 = a.col, B = b.col, m = out.col;
    const dev = Object.assign({}, A1.dev);
    Object.entries(B.dev).forEach(([id, r]) => { if (!dev[id] || (r.v || 0) > (dev[id].v || 0)) dev[id] = r; });
    m.dev = sorted(dev);
    ['grants', 'opened', 'unlocked'].forEach(k => {
      const o = Object.assign({}, A1[k]);
      Object.entries(B[k]).forEach(([id, t]) => { o[id] = o[id] ? Math.min(o[id], t) : t; });
      m[k] = sorted(o);
    });
    // Inhalt eines Gratis-Packs zählt nur einmal, auch wenn es auf zwei Geräten geöffnet wurde: das frühere gilt
    const gp = Object.assign({}, A1.gp);
    Object.entries(B.gp).forEach(([id, r]) => { const o = gp[id]; if (!o || r.t < o.t || (r.t === o.t && String(r.d) < String(o.d))) gp[id] = r; });
    m.gp = sorted(gp);
    m.fav = (B.fav.t || 0) > (A1.fav.t || 0) ? B.fav : A1.fav;
    m.focus = (B.focus.t || 0) > (A1.focus.t || 0) ? B.focus : A1.focus;
    const sa = A1.store, sb = B.store;
    if (sa.day !== sb.day) m.store = sa.day > sb.day ? sa : sb;
    else if (sa.rolls !== sb.rolls) m.store = sa.rolls > sb.rolls ? sa : sb;
    else {
      const ja = JSON.stringify(sa.offer), jb = JSON.stringify(sb.offer);
      const base = ja <= jb ? sa : sb;
      m.store = Object.assign({}, base, { bought: ja === jb ? sorted(Object.assign({}, sa.bought, sb.bought)) : base.bought });
    }
  }

  // ---------- Bestand ----------
  const st = () => C.state, col = () => C.state.col;
  function me() {
    const d = col().dev, id = C.deviceId;
    if (!d[id]) d[id] = { v: 0, k: 0, p: 0, c: {}, g: {}, x: {}, de: 0, ds: 0 };
    ['wp', 'wm', 'wr', 'hp'].forEach(k => { if (!d[id][k]) d[id][k] = {}; });
    return d[id];
  }
  const bump = () => { me().v++; };
  // Runden heute in einer Welt (alle Geräte zusammen)
  const dayNow = () => L.dayKey(nowSwiss());
  const roundsToday = w => Object.values(col().dev).reduce((a, r) => a + (r.dd && r.dd.d === dayNow() ? r.dd.c[w] || 0 : 0), 0);
  const paidLeft = w => Math.max(0, CFG.PAID_ROUNDS_PER_WORLD - roundsToday(w));
  function inv() {
    const count = {}, glanz = {};
    let dust = 0;
    Object.values(col().dev).forEach(r => {
      Object.entries(r.c || {}).forEach(([n, v]) => { count[n] = (count[n] || 0) + v; });
      Object.entries(r.x || {}).forEach(([n, v]) => { count[n] = (count[n] || 0) - v; });
      Object.entries(r.g || {}).forEach(([n, v]) => { glanz[n] = (glanz[n] || 0) + v; });
      dust += (r.de || 0) - (r.ds || 0);
    });
    Object.values(col().gp).forEach(p => {
      (p.c || []).forEach(n => { count[n] = (count[n] || 0) + 1; });
      (p.g || []).forEach(n => { glanz[n] = (glanz[n] || 0) + 1; });
    });
    const has = n => (count[n] || 0) + (glanz[n] || 0) > 0;
    return { count, glanz, dust, has, owned: D.CARDS.filter(c => has(c.n)).length, shiny: D.CARDS.filter(c => glanz[c.n]).length };
  }
  const dupes = (I, n) => Math.max(0, (I.count[n] || 0) - 1);
  const coins = () => Object.values(st().dev).reduce((a, d) => a + (d.earned || 0) - (d.spent || 0), 0);
  function spend(n) {
    if (coins() < n) return false;
    const d = st().dev[C.deviceId] || (st().dev[C.deviceId] = { earned: 0, spent: 0 });
    d.spent += n; return true;
  }
  const fmtC = n => n < 0 ? '−' + -n : String(n);

  // ---------- Geprüfte Uhrzeit ----------
  // Das Datum kommt vom Server (Date-Kopfzeile von GitHub Pages), nicht von der Geräte-Uhr.
  // Gemessen wird mit performance.now(), das sich durch Umstellen der Uhr nicht verändert.
  // Tag = Kalendertag in der Schweiz, damit auch eine andere Zeitzone keinen Extra-Tag bringt.
  const clock = { srv: 0, perf: 0 };
  async function checkClock() {
    if (window.KX_DEVICE_CLOCK) return;
    try {
      const r = await fetch('./manifest.webmanifest?uhr=' + Date.now(), { cache: 'no-store' });
      // Ohne Date-Kopfzeile (sollte bei GitHub und Cloudflare nicht vorkommen) gilt ausnahmsweise die Geräte-Uhr
      const d = Date.parse(r.headers.get('Date') || '') || (r.ok ? Date.now() : 0);
      if (d) { const had = !!clock.srv; clock.srv = d; clock.perf = performance.now(); if (!had && C.screen === 'home') home(); }
    } catch (e) { /* offline: Tagesbelohnungen warten */ }
  }
  const trusted = () => window.KX_DEVICE_CLOCK ? new Date() : clock.srv ? new Date(clock.srv + performance.now() - clock.perf) : null;
  function swiss(t) {
    try {
      const p = {};
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
        .formatToParts(t).forEach(x => { p[x.type] = x.value; });
      return new Date(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    } catch (e) { return t; }
  }
  const nowSwiss = () => swiss(trusted() || new Date());
  const today = () => { const t = trusted(); return t ? L.dayKey(swiss(t)) : null; };
  const pct = (a, b) => b ? Math.floor(a / b * 100) : 0;
  const setCards = set => D.CARDS.filter(c => c.set === set);

  // ---------- Punkte, Ränge, Freischalten ----------
  const sumDev = (k, w) => Object.values(col().dev).reduce((a, r) => a + ((r[k] || {})[w] || 0), 0);
  const points = w => Math.max(0, sumDev('wp', w) - sumDev('wm', w));
  const rounds = w => sumDev('wr', w);
  // höchster je erreichter Punktestand einer Welt: bestimmt die Schwierigkeit und sinkt nie
  const hiPoints = w => Math.max(points(w), ...Object.values(col().dev).map(r => (r.hp || {})[w] || 0));
  function rankInfo(w) {
    if (topic(w) === 'einmaleins') {
      const total = L.FACTS.length, have = L.FACTS.filter(k => L.factOf(st(), k).m).length, f = have / total;
      let i = 0;
      CFG.RANK_1x1.forEach((t, j) => { if (f >= t) i = j; });
      const next = CFG.RANK_1x1[i + 1];
      return { i, name: CFG.RANKS[i], now: have, goal: next != null ? Math.ceil(next * total) : null, unit: '★', frac: next != null ? (f - CFG.RANK_1x1[i]) / (next - CFG.RANK_1x1[i]) : 1 };
    }
    const p = points(w);
    let i = 0;
    CFG.RANK_POINTS.forEach((t, j) => { if (p >= t) i = j; });
    const next = CFG.RANK_POINTS[i + 1];
    return { i, name: CFG.RANKS[i], now: p, goal: next != null ? next : null, unit: 'Punkte', frac: next != null ? (p - CFG.RANK_POINTS[i]) / (next - CFG.RANK_POINTS[i]) : 1 };
  }
  const rankBadge = r => `<span class="rank rk-${r.i}">${r.name}</span>`;
  const isOpen = w => w === WORLDS[0] || !!col().unlocked[w];
  const openSets = () => WORLDS.filter(w => isOpen(w) && setCards(w).length);
  const focusW = () => { const w = col().focus.w; return WORLDS.includes(w) && isOpen(w) && playable(w) ? w : 0; };
  const baseFactor = w => Number((D.CONFIG.find(x => x.nr === w) || {}).faktor) || 1;
  // Münz-Faktor einer Welt: Grundfaktor × Fokus × (halb ab Rang Meister; im 1×1 halb für gemeisterte Rechnungen)
  const worldFactor = w => baseFactor(w) * (focusW() === w ? CFG.FOCUS_FACTOR : 1) * (topic(w) !== 'einmaleins' && rankInfo(w).i >= 5 ? CFG.MEISTER_FACTOR : 1);
  const fmtF = v => '×' + String(Math.round(v * 100) / 100).replace('.', ',');
  const complete = (w, I) => { const cs = setCards(w); return cs.length > 0 && cs.every(c => I.has(c.n)); };
  const questDone = () => Object.values(col().dev).reduce((a, r) => a + (r.qd && r.qd.d === today() && r.qd.w === focusW() ? r.qd.n : 0), 0);
  function grant(id) { if (col().grants[id]) return false; col().grants[id] = Date.now(); return true; }
  // Merker ohne Pack (Rang ohne Rang-Pack, Punktestufe, für die es schon das Rang-Pack gibt): gilt sofort als geöffnet
  const isMarker = id => {
    const [t, , k] = id.split(':');
    // stufe:… = ältere Spielstände (damals alle 3000 Punkte), pkt:… = Welten-Pack bei k Punkten
    return t === 'rangx' || (t === 'stufe' && CFG.RANK_POINTS.includes(Number(k) * 3000)) || (t === 'pkt' && CFG.RANK_POINTS.includes(Number(k)));
  };
  function mark(id) { if (!grant(id)) return false; col().opened[id] = col().grants[id]; return true; }
  // Welt freischalten (durch Rang oder Eltern) samt Willkommens-Packs
  function unlock(w) {
    if (isOpen(w)) return false;
    col().unlocked[w] = Date.now();
    if (setCards(w).length) for (let i = 1; i <= CFG.WELCOME_PACKS; i++) grant(`willkommen:${w}:${i}`);
    return true;
  }
  // Prüft Freischaltungen, Rang- und Stufen-Packs; liefert Meldungen
  function checkProgress() {
    const msgs = [], I = inv();
    // ältere Spielstände: Merker, die noch als wartendes Pack gespeichert sind, nachträglich als geöffnet markieren
    let fixed = false;
    Object.keys(col().grants).forEach(id => { if (isMarker(id) && !col().opened[id]) { col().opened[id] = col().grants[id]; fixed = true; } });
    if (fixed) C.changed();
    if (setCards(WORLDS[0]).length) for (let i = 1; i <= CFG.START_PACKS; i++) grant(`willkommen:${WORLDS[0]}:${i}`);
    const td = today();
    if (td && L.roundsOn(st(), td) > 0 && grant('tag:' + td)) msgs.push('🎁 Tages-Pack');
    WORLDS.forEach(w => { if (complete(w, I) && grant(`komplett:${w}`)) msgs.push(`🏆 ${wname(w)} komplett! Champion-Pack`); });
    WORLDS.forEach((w, i) => {
      if (!isOpen(w)) return;
      const r = rankInfo(w);
      for (let k = 1; k <= r.i; k++) {
        if (CFG.RANG_PACKS.includes(k)) { if (grant(`rang:${w}:${k}`) && setCards(w).length) msgs.push(`🏅 ${wname(w)}: Rang ${CFG.RANKS[k]} erreicht! Rang-Pack`); }
        else if (mark(`rangx:${w}:${k}`)) msgs.push(`🏅 ${wname(w)}: Rang ${CFG.RANKS[k]} erreicht!`);
      }
      if (topic(w) !== 'einmaleins') for (let k = 1; k <= Math.floor(points(w) / CFG.STEP); k++) {
        if (CFG.RANK_POINTS.includes(k * CFG.STEP)) { mark(`pkt:${w}:${k * CFG.STEP}`); continue; }   // dafür gibt es schon das Rang-Pack
        if (grant(`pkt:${w}:${k * CFG.STEP}`) && setCards(w).length) msgs.push(`🎁 ${wname(w)}: ${k * CFG.STEP} Punkte! Welten-Pack`);
      }
      // Aufstiegs-Pack für jede neue Schwierigkeitsstufe (2 bis 5) in den Rechen-Welten
      if (topic(w) !== 'einmaleins') CFG.DIFF_POINTS.forEach((t, j) => {
        if (j > 0 && hiPoints(w) >= t && grant(`level:${w}:${j + 1}`) && setCards(w).length) msgs.push(`⬆️ ${wname(w)}: Schwierigkeit Stufe ${j + 1}! Aufstiegs-Pack`);
      });
      const nextW = WORLDS[i + 1];
      if (nextW && r.i >= CFG.UNLOCK_RANK && unlock(nextW)) msgs.push(`🔓 Neue Welt: ${wname(nextW)} (${topicName(nextW)})${setCards(nextW).length ? ` · ${CFG.WELCOME_PACKS} Willkommens-Packs` : ''}`);
    });
    return msgs;
  }

  // ---------- Packs ziehen ----------
  function roll(odds) {
    const total = Object.values(odds).reduce((a, b) => a + b, 0);
    let x = Math.random() * total;
    for (const [r, w] of Object.entries(odds)) { x -= w; if (x < 0) return r; }
    return Object.keys(odds)[0];
  }
  // force: auf jeden Fall eine fehlende Karte (Garantie)
  function pickCard(r, sets, exclude, I, force) {
    const share = I ? I.owned / D.CARDS.length : 0;
    const base = CFG.NEW_BONUS + (CFG.NEW_BONUS_MAX - CFG.NEW_BONUS) * share * share;
    // gewünschte Seltenheit, sonst die nächstniedrigere, zuletzt die nächsthöhere
    const T = D.TIERS, i0 = Math.max(0, T.indexOf(r));
    for (const rr of T.slice(0, i0 + 1).reverse().concat(T.slice(i0 + 1))) {
      let pool = D.CARDS.filter(c => c.r === rr && sets.includes(c.set) && !(exclude && exclude.has(c.n)));
      const chance = force ? 1 : Math.min(1, base * (RANK(rr) >= RANK(CFG.NEW_RARE_FROM) ? CFG.NEW_RARE_X : RANK(rr) <= 1 ? CFG.NEW_COMMON_X : 1));
      if (I && Math.random() < chance) { const miss = pool.filter(c => !I.has(c.n)); if (miss.length) pool = miss; }
      if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
    }
    return D.CARDS[Math.floor(Math.random() * D.CARDS.length)];
  }
  // Pack-Art und Welt aus der Kennung eines Gratis-Packs
  function grantInfo(id) {
    const [t, a] = id.split(':');
    if (t === 'tag') return { type: 'tag', world: null };
    if (t === 'pkt') return { type: 'stufe', world: Number(a) };
    if (t === 'komplett') return { type: 'komplett', world: null };
    if (t === 'quest') return { type: 'quest', world: Number(id.split(':')[2]) };
    if (t === 'meister' || t === 'reihe') return { type: t, world: W1x1 && setCards(W1x1).length ? W1x1 : null };
    return { type: t, world: Number(a) };
  }
  const waiting = () => Object.keys(col().grants).filter(id => !col().opened[id] && !isMarker(id) && CFG.PACKS[grantInfo(id).type] && (grantInfo(id).world == null || setCards(grantInfo(id).world).length))
    .sort((a, b) => col().grants[a] - col().grants[b]);

  function openPack(type, grantId, world) {
    const def = CFG.PACKS[type], I = inv(), m = me();
    const sets = world && setCards(world).length ? [world] : openSets();
    const rs = def.slots.map(s => roll(CFG.ODDS[s]));
    let pity = false;
    const top = rs.some(r => RANK(r) >= RANK(CFG.PITY_R));
    if (!top && m.p + 1 >= pityNow(I)) { rs[rs.length - 1] = CFG.PITY_R; pity = true; }
    m.p = top || pity ? 0 : m.p + 1;
    m.k++;
    const seenNow = new Set(), rec = grantId ? { t: Date.now(), d: C.deviceId, c: [], g: [] } : null;
    const pulls = rs.map((r, i) => {
      const c = pickCard(r, sets, null, I, pity && i === rs.length - 1 && I.owned / D.CARDS.length >= CFG.PITY_MISSING_FROM);
      const glanz = Math.random() < CFG.GLANZ;
      const fresh = !I.has(c.n) && !seenNow.has(c.n);
      seenNow.add(c.n);
      if (rec) (glanz ? rec.g : rec.c).push(c.n);
      else if (glanz) m.g[c.n] = (m.g[c.n] || 0) + 1; else m.c[c.n] = (m.c[c.n] || 0) + 1;
      return { c, glanz, fresh };
    });
    if (grantId) { col().opened[grantId] = Date.now(); col().gp[grantId] = rec; }
    bump(); C.changed();
    pulls.sort((a, b) => (RANK(a.c.r) + (a.glanz ? 10 : 0)) - (RANK(b.c.r) + (b.glanz ? 10 : 0)));
    return { pulls, type, world: world && setCards(world).length ? world : null };
  }
  function pityNow(I) { const sh = I.owned / D.CARDS.length; return Math.round(CFG.PITY_L - (CFG.PITY_L - CFG.PITY_L_MIN) * sh * sh); }
  const openGrant = id => { const g = grantInfo(id); return openPack(g.type, id, g.world); };
  const rowKeys = r => ROWS.map(n => Math.min(r, n) + 'x' + Math.max(r, n));
  const fmtKey = k => k.replace('x', ' × ');

  // ---------- Startseite ----------
  const lastWorld = () => { const w = Number(C.store.get('kx-last')); return WORLDS.includes(w) && isOpen(w) && playable(w) ? w : WORLDS.find(x => isOpen(x) && playable(x)); };
  function home() {
    const state = st(), now = nowSwiss(), I = inv(), td = today();
    if (checkProgress().length) C.changed();
    const done = td ? L.roundsOn(state, td) : 0, w = waiting().length, lw = lastWorld(), fw = focusW();
    const favs = col().fav.v.filter(n => D.BY_N[n] && I.has(n)).slice(0, 3);
    const slots = [0, 1, 2].map(i => favs[i]
      ? `<button class="vit" data-card="${favs[i]}">${D.cardHtml(D.BY_N[favs[i]], { mini: true, glanz: !!I.glanz[favs[i]] })}</button>`
      : `<button class="vit empty" data-go="album"><span>+</span><small>Lieblingskarte</small></button>`).join('');
    const lines = [];
    if (lw) lines.push(`zuletzt: ${wname(lw)} · ${CFG.RANKS[rankInfo(lw).i]}`);
    if (fw) lines.push(`🎯 Tagesaufgabe ${wname(fw)} ${Math.min(questDone(), CFG.QUEST_ROUNDS)}/${CFG.QUEST_ROUNDS}`);
    if (!td) lines.push('📡 Tages-Pack & Tagesaufgabe gibt es, sobald du online bist');
    else if (!done) lines.push('🎁 Tages-Pack für die erste Runde');
    const newOffer = !!td && C.store.get('kx-seen') !== td;
    C.show('home', `
      <div class="top"><span class="pill">🔥 ${L.streak(state, now)}</span><span class="pills"><span class="pill">✦ ${I.dust}</span><span class="pill">🪙 ${fmtC(coins())}</span></span></div>
      <h1 class="logo" aria-label="Brainstack"><span class="a">BRAIN</span><span class="b">STACK</span></h1>
      <div class="vitrine">${slots}</div>
      <button class="primary letsgo" data-go="worlds">Los geht's!${lines.map(l => `<small>${l}</small>`).join('')}</button>
      <div class="big3">
        <button data-go="mypacks" class="${w ? 'has' : ''}"><span class="ico">🎁</span>Meine Packs<small>${w ? (w === 1 ? '1 Pack wartet' : w + ' Packs warten') : 'keine neuen'}</small>${w ? `<span class="count">${w}</span>` : ''}</button>
        <button data-go="shops" class="${newOffer ? 'fresh' : ''}"><span class="ico">🛒</span>Shops<small>${newOffer ? '<em class="newo">✨ Neues Angebot</em>' : 'Packs & Karten'}</small></button>
        <button data-go="album"><span class="ico">📒</span>BrainDex<small>${I.owned} / ${D.CARDS.length}${I.shiny ? ' · ✨' + I.shiny : ''}</small></button>
      </div>
      <div class="minis">
        ${W1x1 ? '<button class="small linkish" data-go="map">🗺️ 1×1-Karte</button>' : ''}
        <button class="small linkish" data-go="parents">🔒 Eltern</button>
        <button class="small linkish" data-go="help">❔ So funktioniert's</button>
      </div>
      <p class="top" style="justify-content:center;font-weight:400;font-size:.85rem">${C.syncLine()}</p>`);
    C.on('[data-go]', el => go(el.dataset.go));
    C.on('[data-card]', el => detail(Number(el.dataset.card), home));
  }

  // ---------- Welten-Auswahl ----------
  function worlds() {
    const I = inv(), fw = focusW(), lw = lastWorld();
    const first = [fw, lw].filter((x, i, a) => x && a.indexOf(x) === i);
    const open = WORLDS.filter(x => isOpen(x) && !first.includes(x)), locked = WORLDS.filter(x => !isOpen(x));
    const card = x => worldCard(x, WORLDS.indexOf(x), I);
    C.show('worlds', `
      ${C.header('Welt wählen')}
      ${first.length ? `<div class="worlds hi">${first.map(x => card(x).replace('class="world', `class="world pick${x === lw ? ' last' : ''}`)).join('')}</div>` : ''}
      ${open.length ? `<h3 class="sub">Weitere Welten</h3><div class="worlds">${open.map(card).join('')}</div>` : ''}
      ${locked.length ? `<h3 class="sub">Gesperrt</h3><div class="worlds">${card(locked[0])}</div>
        ${locked.length > 1 ? `<details class="more"><summary>${locked.length - 1} weitere ${locked.length === 2 ? 'Welt' : 'Welten'}</summary><div class="worlds">${locked.slice(1).map(card).join('')}</div></details>` : ''}` : ''}`);
    C.on('[data-home]', C.goHome);
    C.on('[data-play]', el => playWorld(Number(el.dataset.play)));
  }

  // ---------- Shops (Übersicht) ----------
  function shops() {
    const td = today(), S = col().store, fresh = !!td && C.store.get('kx-seen') !== td;
    const left = S && (S.day === td || !td) ? S.offer.filter(n => !S.bought[n]).length : CFG.STORE_SIZE;
    C.show('shops', `
      ${C.header('Shops')}
      <div class="tiles">
        <button class="tile" data-go="shop"><span class="ico">🛒</span><b>Pack-Shop</b><small>Standard-Pack ${CFG.PACK_PRICE} 🪙<br>Welten-Pack ${CFG.WORLD_PACK_PRICE} 🪙</small></button>
        <button class="tile${fresh ? ' fresh' : ''}" data-go="store"><span class="ico">💎</span><b>Karten-Shop</b><small>${fresh ? '<em class="newo">✨ Neues Angebot</em><br>' : ''}${left} ${left === 1 ? 'Karte' : 'Karten'} heute · neu um Mitternacht</small></button>
      </div>`);
    C.on('[data-home]', C.goHome);
    C.on('[data-go]', el => go(el.dataset.go));
  }
  function worldCard(w, i, I) {
    const cards = setCards(w), have = cards.filter(c => I.has(c.n)).length;
    if (!isOpen(w)) {
      const prev = WORLDS[i - 1];
      return `<div class="world locked"><div class="wtop"><b>🔒 ${wname(w)}</b><span class="muted">${topicName(w)}</span></div>
        <span class="muted">Öffnet mit Rang ${CFG.RANKS[CFG.UNLOCK_RANK]} in ${wname(prev)} oder über die Eltern.</span></div>`;
    }
    const r = rankInfo(w), fx = worldFactor(w), foc = focusW() === w, done = complete(w, I);
    return `<div class="world${foc ? ' focus' : ''}"><div class="wtop"><b>${done ? '🏆 ' : ''}${wname(w)}</b><span class="muted">${topicName(w)}</span>${rankBadge(r)}</div>
      <div class="wmeta"><span class="fx">🪙 ${fmtF(fx)}</span><span class="fx${paidLeft(w) ? '' : ' half'}">${paidLeft(w) ? `heute noch ${paidLeft(w)} ${paidLeft(w) === 1 ? 'Runde' : 'Runden'} volle Münzen` : 'heute halbe Münzen'}</span>${foc ? `<span class="fx foc">🎯 Fokus · heute ${Math.min(questDone(), CFG.QUEST_ROUNDS)}/${CFG.QUEST_ROUNDS} Runden</span>` : ''}</div>
      <div class="bar rankbar"><i style="width:${Math.min(1, r.frac) * 100}%"></i></div>
      <div class="row"><span class="muted">${r.goal != null ? `${r.now} / ${r.goal} ${r.unit} bis ${CFG.RANKS[r.i + 1]}` : 'Höchster Rang erreicht'}${cards.length ? ` · ${have}/${cards.length} Karten` : ''}</span>
        ${playable(w) ? `<button class="small go" data-play="${w}">Spielen</button>` : ''}</div></div>`;
  }
  function go(where) {
    ({ worlds: () => worlds(), shops: () => shops(), mypacks: () => myPacks(), shop: () => shop(), album: () => album(), store: () => store(), map: C.map, parents: () => C.parents(), help }[where])();
  }

  // ---------- Üben ----------
  const praise = i => (i.newlyMastered ? '⭐ Gemeistert!' : i.full === 5 ? '⚡ Perfekt!' : i.full >= 3 ? 'Stark!' : 'Richtig.') + (i.gain ? ' +' + i.gain + ' 🪙' : '');
  function playWorld(w) {
    C.store.set('kx-last', String(w));
    const before = rankInfo(w);
    const f = worldFactor(w);
    const reduced = paidLeft(w) === 0;
    if (topic(w) === 'einmaleins') return C.play({ praise, reduced, done: (s, info) => done(w, s, info, before),
      factor: item => f * (L.factOf(st(), item.key).m ? CFG.MEISTER_FACTOR : 1) });
    const factor = st().settings.barSec / 5;
    let d = 0;
    CFG.DIFF_POINTS.forEach((t, j) => { if (hiPoints(w) >= t) d = j; });
    const tasks = A.round(topic(w), st().settings.roundLen, CFG.LEVELS_BY_DIFF[d], factor);
    C.play({
      tasks, reduced, minus: true, comma: topic(w) === 'prozent', praise, factor: () => f,
      grade: (t, ok, ms) => {
        const m = me(), P = CFG.POINTS;
        // Punkte: richtig = 3 + Stufe; der Zeitanteil (tw) davon nur, wenn innerhalb des Zeitbalkens
        const tw = t.tw != null ? t.tw : 1;
        const d = ok ? Math.max(P.slow, Math.round((P.fastBase + t.lvl) * ((1 - tw) + (ms <= t.bar * 1000 ? tw : 0)))) : P.wrong;
        if (d > 0) m.wp[w] = (m.wp[w] || 0) + d; else m.wm[w] = (m.wm[w] || 0) - d;
        m.hp[w] = Math.max(m.hp[w] || 0, points(w));
        bump();
        return {};
      },
      done: (s, info) => done(w, s, info, before)
    });
  }
  function done(w, stats, info, before) {
    const m = me(); m.wr[w] = (m.wr[w] || 0) + 1;
    if (!m.dd || m.dd.d !== dayNow()) m.dd = { d: dayNow(), c: {} };
    m.dd.c[w] = (m.dd.c[w] || 0) + 1;
    const got = [];
    const td = today();
    if (td && w === focusW()) {
      if (!m.qd || m.qd.d !== td || m.qd.w !== w) m.qd = { d: td, w, n: 0 };
      m.qd.n++;
      if (questDone() >= CFG.QUEST_ROUNDS && grant(`quest:${td}:${w}`)) got.push(`🎯 Tagesaufgabe geschafft! Fokus-Pack ${wname(w)}`);
    }
    bump();
    const nm = L.FACTS.filter(k => L.factOf(st(), k).m).length;
    for (let k = 1; k <= Math.floor(nm / CFG.MEISTER_EVERY); k++) if (grant('meister:' + k)) got.push(`🎁 Meister-Pack für ${k * CFG.MEISTER_EVERY} gemeisterte Rechnungen`);
    if (topic(w) === 'einmaleins') ROWS.forEach(r => { if (rowKeys(r).every(k => L.factOf(st(), k).m) && grant('reihe:' + r)) got.push(`🏆 Reihen-Pack: alle ${r}er gemeistert!`); });
    got.push(...checkProgress());
    C.changed();
    const after = rankInfo(w), diff = after.now - before.now;
    const wc = waiting().length, canBuy = coins() >= CFG.PACK_PRICE;
    C.show('done', `
      <h1>Runde <b>geschafft</b></h1>
      <div class="card center">
        <span class="muted">${wname(w)} · ${topicName(w)}</span>
        <h2>${stats.right} von ${stats.total} richtig</h2>
        <p class="feedback good">+${stats.coins} 🪙</p>
        <p>${rankBadge(after)} ${topic(w) === 'einmaleins' ? `${after.now} ★` : `${after.now} Punkte <span class="${diff >= 0 ? 'good' : 'bad'}">(${diff >= 0 ? '+' : '−'}${Math.abs(diff)})</span>`}</p>
        ${info.firstToday ? '<p>Tagesbonus kassiert 🔥</p>' : ''}
        ${stats.stars ? `<p>⭐ ${stats.stars} neu gemeistert</p>` : ''}
        ${info.reduced ? `<p class="muted">Bonusrunde: nach ${CFG.PAID_ROUNDS_PER_WORLD} Runden pro Welt und Tag gibt es die halbe Menge Münzen. In einer anderen Welt gibt es wieder volle Münzen.</p>` : ''}
        ${got.map(g => `<p class="gift">${g}</p>`).join('')}
      </div>
      ${wc ? `<button class="primary" data-go="mypacks">🎁 Packs öffnen (${wc})</button>` : canBuy ? `<button class="primary" data-go="shop">🛒 Pack kaufen</button>` : ''}
      <div class="row2"><button data-again>Noch eine Runde</button><button data-go="worlds">Andere Welt</button></div>
      <button data-home>Zum Start</button>`);
    C.on('[data-go]', el => go(el.dataset.go));
    C.on('[data-again]', () => playWorld(w));
    C.on('[data-home]', C.goHome);
  }

  // ---------- Packs ----------
  const packArt = (type, world) => `<div class="pack pk-${type}${world ? ' pk-w' + (WORLDS.indexOf(world) % 6) : ''}"><span class="pk-top"></span><b>BRAIN</b><small>STACK</small><em>${world ? wname(world) : CFG.PACKS[type].name}</em></div>`;
  function grantLabel(id) {
    const g = grantInfo(id), [t, a] = id.split(':');
    const extra = t === 'meister' ? (/x/.test(a) ? 'für ' + fmtKey(a) : 'für ' + Number(a) * CFG.MEISTER_EVERY + ' gemeisterte Rechnungen') : t === 'reihe' ? 'alle ' + a + 'er gemeistert' : t === 'rang' ? 'Rang ' + CFG.RANKS[Number(id.split(':')[2])] : t === 'komplett' ? wname(Number(a)) + ' komplett' : t === 'level' ? 'Stufe ' + id.split(':')[2] : t === 'stufe' ? Number(id.split(':')[2]) * 3000 + ' Punkte' : t === 'pkt' ? id.split(':')[2] + ' Punkte' : '';
    return `<b>${CFG.PACKS[g.type].name}${g.world ? ' · ' + wname(g.world) : ''}</b><span class="muted">${extra ? extra + '<br>' : ''}${CFG.PACKS[g.type].tag}</span>`;
  }
  // ---------- Meine Packs (Gratis-Packs öffnen) ----------
  function myPacks() {
    const w = waiting();
    C.show('mypacks', `
      ${C.header('Meine Packs')}
      ${w.length ? `<div class="card"><h2>${w.length === 1 ? '1 Pack wartet' : w.length + ' Packs warten'}</h2><div class="plist">${w.slice(0, 20).map(id => {
        const g = grantInfo(id);
        return `<div class="pitem">${packArt(g.type, g.world)}<div>${grantLabel(id)}<button class="small go" data-open="${id}">Öffnen</button></div></div>`;
      }).join('')}</div>${w.length > 20 ? `<p class="muted">… und ${w.length - 20} weitere</p>` : ''}</div>`
      : `<div class="card center"><p class="muted">Gerade wartet kein Pack. Gratis-Packs gibt es für die erste Runde des Tages, die Tagesaufgabe, neue Ränge, gemeisterte Rechnungen und neue Welten.</p></div>
         <button class="primary" data-go="shop">🛒 Zum Pack-Shop</button>`}`);
    C.on('[data-home]', C.goHome);
    C.on('[data-go]', el => go(el.dataset.go));
    C.on('[data-open]', el => opening(openGrant(el.dataset.open)));
  }

  // ---------- Pack-Shop ----------
  function shop() {
    const m = me(), have = coins();
    const left = Math.max(1, pityNow(inv()) - m.p);
    const oddsRow = s => Object.entries(CFG.ODDS[s]).map(([r, p]) => `${D.RARITY[r].name} ${p} %`).join(' · ');
    const worldShop = openSets(), I0 = inv(), missingIn = x => setCards(x).filter(c => !I0.has(c.n)).length;
    const most = worldShop.slice().sort((a, b) => missingIn(b) - missingIn(a))[0];
    C.show('shop', `
      ${C.header('Pack-Shop')}
      <div class="card"><div class="plist">
        <div class="pitem">${packArt('standard')}<div><b>Standard-Pack</b><span class="muted">${CFG.PACKS.standard.tag}<br><span class="best">★ beste Chance auf neue Karten</span></span>
          <button class="small go" data-buy="0" ${have >= CFG.PACK_PRICE ? '' : 'disabled'}>Kaufen · ${CFG.PACK_PRICE} 🪙</button></div></div>
        ${worldShop.length > 1 ? worldShop.map(x => `<div class="pitem">${packArt('welt', x)}<div><b>Welten-Pack ${wname(x)}</b><span class="muted">nur Karten aus ${wname(x)} · ${!missingIn(x) ? 'komplett 🏆' : x === most ? 'hier fehlen dir am meisten' : `${missingIn(x)} fehlen dir`}</span>
          <button class="small go" data-buy="${x}" ${have >= CFG.WORLD_PACK_PRICE ? '' : 'disabled'}>Kaufen · ${CFG.WORLD_PACK_PRICE} 🪙</button></div></div>`).join('') : ''}
        </div>
        <p class="muted">${D.RARITY[CFG.PITY_R].name} oder besser spätestens in ${left} ${left === 1 ? 'Pack' : 'Packs'}. Jede Karte kann mit einer Chance von 1 zu ${Math.round(1 / CFG.GLANZ)} als ✨ Glanzkarte kommen.</p>
        <details><summary>Wahrscheinlichkeiten</summary><p class="muted">Platz 1–3: ${oddsRow('normal')}<br>Platz 4: ${oddsRow('rare')}<br>Platz 5: ${oddsRow('luck')}<br>
          Meister- und Rang-Pack: 3× wie Platz 1–3, 2× wie Platz 4, 1 Glücksplatz<br>Reihen- und Champion-Pack: zusätzlich ein Platz mit ${oddsRow('epic')}<br>
          Neu-Bonus: Bei ${Math.round(CFG.NEW_BONUS * 100)} % der Karten (später bis ${Math.round(CFG.NEW_BONUS_MAX * 100)} %) kommt gezielt eine, die dir noch fehlt. Seltene Karten sind meist die letzten, die dir fehlen.</p></details></div>
      ${waiting().length ? `<button data-go="mypacks">🎁 ${waiting().length} Gratis-${waiting().length === 1 ? 'Pack wartet' : 'Packs warten'}</button>` : ''}`);
    C.on('[data-home]', shops);
    C.on('[data-go]', el => go(el.dataset.go));
    C.on('[data-buy]', el => {
      const x = Number(el.dataset.buy), price = x ? CFG.WORLD_PACK_PRICE : CFG.PACK_PRICE;
      if (!C.sure(el)) return;
      if (!spend(price)) return;
      opening(x ? openPack('welt', null, x) : openPack('standard'));
    });
  }

  // Öffnen: obere Kante mit dem Finger aufreissen, Karten einzeln nach oben herausziehen, Übersicht
  function opening(res) {
    const { pulls, type, world } = res;
    const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* egal */ } };
    const T = 12;                                   // Reisslinie in % der Pack-Höhe
    const zig = (a, b) => {                          // Zickzack-Punkte von x=a nach x=b (in %)
      const pts = [], dir = a <= b ? 1 : -1, yAt = x => T + ((Math.round(x / 4) % 2) ? 1.3 : -1.3);
      pts.push(`${a}% ${yAt(a)}%`);
      for (let x = Math.ceil(Math.min(a, b) / 4) * 4; x <= Math.max(a, b); x += 4) pts.push(`${x}% ${yAt(x)}%`);
      if (dir < 0) pts.reverse();
      pts.push(`${b}% ${yAt(b)}%`);
      return pts;
    };
    const art = packArt(type, world);
    C.show('opening', `<div class="opening">
      <div class="op" id="op">
        <div class="cards" id="cards">${pulls.map((p, k) => `<div class="pc" style="z-index:${50 - k};--k:${Math.min(k, 6)}">${D.backHtml('')}</div>`).join('')}</div>
        <div class="pk3"><div class="pk-body">${art}</div><div class="pk-sb">${art}</div><div class="pk-sa">${art}</div></div>
        <div class="finger f-tear" id="finger">👆</div>
        <div class="rvl" id="rvl"></div>
      </div>
      <p class="muted center" id="hint">Pack mit dem Finger oben links packen und nach rechts aufreissen</p>
      <div class="opbar"><span class="muted" id="count"></span><button class="small skip" data-skip>Alle aufdecken</button></div></div>`);
    const op = C.app.querySelector('#op'), hint = C.app.querySelector('#hint'), count = C.app.querySelector('#count');
    const pk3 = op.querySelector('.pk3'), body = op.querySelector('.pk-body'), sa = op.querySelector('.pk-sa'), sb = op.querySelector('.pk-sb');
    const cardsEl = op.querySelector('#cards'), rvl = op.querySelector('#rvl'), finger = op.querySelector('#finger');
    const stack = [...cardsEl.children];
    body.style.clipPath = `polygon(${zig(0, 100).join(',')},100% 100%,0% 100%)`;
    let phase = 'tear', p = 0, lastBuzz = 0, i = 0, taps = 0;

    // --- Aufreissen ---
    function setTear(v) {
      p = Math.max(0, Math.min(1, v));
      const x = p * 100;
      sa.style.clipPath = `polygon(0% 0%,${x}% 0%,${zig(x, 0).join(',')})`;
      sb.style.clipPath = `polygon(${x}% 0%,100% 0%,${zig(100, x).join(',')})`;
      sa.style.transformOrigin = `${x}% ${T}%`;
      sa.style.transform = p > 0 ? `translateY(${-p * 4}%) rotate(${-(6 + p * 22)}deg)` : '';
      if (Math.floor(p * 10) > lastBuzz) { lastBuzz = Math.floor(p * 10); buzz(6); }
      if (p === 0) lastBuzz = 0;
    }
    setTear(0);
    function tween(to, ms, done) {
      const from = p, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / ms); setTear(from + (to - from) * (1 - Math.pow(1 - k, 2))); if (k < 1) requestAnimationFrame(step); else if (done) done(); };
      requestAnimationFrame(step);
    }
    function finishTear() {
      phase = 'busy';
      tween(1, 140, () => {
        buzz(35);
        sa.style.transition = 'transform .6s cubic-bezier(.2,.7,.3,1), opacity .6s';
        sa.style.transform = `translate(45%,-140%) rotate(-55deg)`;
        sa.style.opacity = '0';
        sb.remove();
        pk3.classList.add('torn');
        setTimeout(() => { sa.remove(); cardsEl.classList.add('up'); setTimeout(readyCard, 380); }, 260);
      });
    }

    // --- Karten ---
    const hintOf = p => p.glanz ? 'X' : RANK(p.c.r) >= RANK('R') ? p.c.r : '';
    function readyCard() {
      const front = stack[i];
      front.innerHTML = D.backHtml(hintOf(pulls[i]));
      if (hintOf(pulls[i])) buzz([20, 60, 20]);
      finger.className = 'finger f-pull';
      count.textContent = `Karte ${i + 1} von ${pulls.length}`;
      hint.textContent = 'Zieh die Karte nach oben aus dem Pack';
      phase = 'pull';
    }
    function pullOut(fromRect) {
      phase = 'busy';
      const front = stack[i], pl = pulls[i], oR = op.getBoundingClientRect();
      const fr = fromRect || front.getBoundingClientRect();
      front.remove();
      rvl.innerHTML = `<div class="rv"><div class="flipper noanim r-${pl.c.r}${pl.glanz ? ' isglanz' : ''}"><div class="face front">${D.backHtml(hintOf(pl))}</div>
        <div class="face rear">${D.cardHtml(pl.c, { glanz: pl.glanz, fresh: pl.fresh })}<div class="label">${pl.glanz ? '✨ GLANZ · ' : ''}${D.RARITY[pl.c.r].name}${pl.fresh ? ' · NEU' : ' · doppelt'}</div></div></div></div>`;
      const rv = rvl.firstChild, to = rv.getBoundingClientRect();
      rv.style.transformOrigin = '0 0';
      rv.style.transform = `translate(${fr.left - to.left}px,${fr.top - to.top}px) scale(${fr.width / to.width})`;
      rv.getBoundingClientRect();
      rv.style.transition = 'transform .42s cubic-bezier(.2,.8,.3,1.1)';
      rv.style.transform = '';
      op.classList.add('showing');
      buzz(15);
      setTimeout(() => {
        rv.querySelector('.flipper').classList.add('turned');
        const big = ['RR', 'UR', 'HR'].includes(pl.c.r) || pl.glanz;
        setTimeout(() => buzz(big ? [40, 50, 80] : 12), 250);
        if (big) rv.classList.add('boom');
        hint.textContent = i < pulls.length - 1 ? 'Tippe für die nächste Karte' : 'Tippe für die Übersicht';
        phase = 'shown';
      }, 430);
      void oR;
    }
    function dismiss() {
      phase = 'busy';
      const rv = rvl.firstChild;
      rv.style.transition = 'transform .35s ease-in, opacity .35s';
      rv.style.transform = 'translate(-130%,-10%) rotate(-18deg)';
      rv.style.opacity = '0';
      i++;
      setTimeout(() => {
        rvl.innerHTML = '';
        if (i >= pulls.length) return summary();
        op.classList.remove('showing');
        setTimeout(readyCard, 250);
      }, 300);
    }

    // --- Finger-Steuerung ---
    let drag = null;
    op.addEventListener('pointerdown', e => {
      if (phase === 'busy') return;
      op.setPointerCapture(e.pointerId);
      finger.classList.add('gone');
      const pr = pk3.getBoundingClientRect();
      drag = { x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false, pr, inTop: e.clientY < pr.top + pr.height * 0.4 };
      if (phase === 'pull') { stack[i].style.transition = 'none'; drag.base = stack[i].style.transform; drag.rect = stack[i].getBoundingClientRect(); }
    });
    op.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (phase === 'tear' && drag.inTop && drag.moved) setTear((e.clientX - drag.pr.left) / drag.pr.width);
      if (phase === 'pull' && drag.moved) {
        const up = Math.min(0, dy), h = drag.rect.height;
        drag.up = up; drag.vy = up / Math.max(1, performance.now() - drag.t0);
        stack[i].style.transform = `translate(${dx * 0.25}px,${up}px) rotate(${dx * 0.04}deg)`;
        if (-up > h * 0.62) { const r = stack[i].getBoundingClientRect(); drag = null; pullOut(r); }
      }
    });
    const end = e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (phase === 'tear') {
        if (d.moved && d.inTop) { if (p >= 0.6) finishTear(); else tween(0, 220); }
        else if (!d.moved) { taps++; if (taps >= 2) { phase = 'busy'; tween(1, 450, finishTear); } else { hint.classList.remove('nudge'); void hint.offsetWidth; hint.classList.add('nudge'); finger.classList.remove('gone'); } }
      } else if (phase === 'pull') {
        const el = stack[i];
        if (!d.moved) { el.style.transition = 'transform .3s ease-in'; el.style.transform = 'translateY(-70%)'; setTimeout(() => pullOut(), 280); return; }
        const h = d.rect.height;
        if (-(d.up || 0) > h * 0.3 || (d.vy || 0) < -0.9) { pullOut(el.getBoundingClientRect()); return; }
        el.style.transition = 'transform .3s cubic-bezier(.3,1.5,.5,1)'; el.style.transform = d.base;
      } else if (phase === 'shown') dismiss();
    };
    op.addEventListener('pointerup', end);
    op.addEventListener('pointercancel', end);

    function next() {
      if (phase === 'tear') { phase = 'busy'; finger.classList.add('gone'); tween(1, 450, finishTear); }
      else if (phase === 'pull') { stack[i].style.transition = 'transform .3s ease-in'; stack[i].style.transform = 'translateY(-70%)'; phase = 'busy'; setTimeout(() => pullOut(), 280); }
      else if (phase === 'shown') dismiss();
    }
    function summary() {
      phase = 'done';
      const fresh = pulls.filter(p => p.fresh).length, msgs = checkProgress();
      if (msgs.length) { C.changed(); setTimeout(() => C.toast(msgs.join(' · ').replace(/<[^>]+>/g, '')), 300); }
      C.show('opened', `${C.header(world ? wname(world) : CFG.PACKS[type].name)}
        <div class="pulls">${pulls.map(p => `<button class="pull" data-card="${p.c.n}">${D.cardHtml(p.c, { mini: true, glanz: p.glanz, fresh: p.fresh })}</button>`).join('')}</div>
        <p class="muted center">${fresh} neue ${fresh === 1 ? 'Karte' : 'Karten'} · Sammlung ${inv().owned} / ${D.CARDS.length}</p>
        ${waiting().length ? `<button class="primary" data-more>Nächstes Pack (${waiting().length})</button>` : ''}
        <div class="grid2"><button data-go="${waiting().length ? 'mypacks' : 'shop'}">${waiting().length ? '🎁 Meine Packs' : '🛒 Pack-Shop'}</button><button data-album>📒 BrainDex</button></div>
        <button data-home>Zum Start</button>`);
      C.on('[data-home]', C.goHome);
      C.on('[data-album]', () => album(world || null));
      C.on('[data-go]', el => go(el.dataset.go));
      C.on('[data-more]', () => opening(openGrant(waiting()[0])));
      C.on('[data-card]', el => detail(Number(el.dataset.card), summary));
    }
    C.on('[data-skip]', () => summary());
    C.setKeyHandler(e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); } });
  }

  // ---------- Album ----------
  let albumSet = null, albumFilter = 'all';
  function album(set, filter) {
    const I = inv();
    albumSet = set || albumSet || D.SETS[0];
    albumFilter = filter || albumFilter;
    const total = setCards(albumSet).length, have = setCards(albumSet).filter(c => I.has(c.n)).length;
    let cards = setCards(albumSet);
    if (albumFilter === 'missing') cards = cards.filter(c => !I.has(c.n));
    if (albumFilter === 'dupes') cards = cards.filter(c => dupes(I, c.n));
    if (albumFilter === 'glanz') cards = cards.filter(c => I.glanz[c.n]);
    // Sortierung: Nummer (Standard) oder Seltenheit (seltenste zuerst, sonst nach Nummer); wird auf dem Gerät gemerkt
    const sortBy = C.store.get('kx-sort') === 'rar' ? 'rar' : 'nr';
    if (sortBy === 'rar') cards = cards.slice().sort((a, b) => RANK(b.r) - RANK(a.r) || a.n - b.n);
    const allDupes = D.CARDS.reduce((a, c) => a + dupes(I, c.n) * CFG.DUST[c.r], 0);
    const prev = WORLDS[WORLDS.indexOf(albumSet) - 1];
    const scroll = window.scrollY, same = C.screen === 'album';
    C.show('album', `
      ${C.header('BrainDex')}
      <div class="sets">${D.SETS.map(x => { const t = setCards(x), h = t.filter(c => I.has(c.n)).length;
        return `<button class="small" data-set="${x}" aria-pressed="${x === albumSet}">${isOpen(x) ? (h === t.length ? '🏆 ' : '') : '🔒 '}${wname(x)}<small>${pct(h, t.length)} %</small></button>`; }).join('')}</div>
      <div class="card"><div class="row"><b>${wname(albumSet)} <span class="muted">· ${topicName(albumSet)}</span></b><span>${have} / ${total}</span></div>
        <div class="bar"><i style="width:${total ? have / total * 100 : 0}%"></i></div>
        ${isOpen(albumSet) ? '' : `<p class="muted">🔒 Öffnet mit Rang ${CFG.RANKS[CFG.UNLOCK_RANK]} in ${prev ? wname(prev) : 'der vorigen Welt'} oder über die Eltern. Bis dahin kommen keine Karten aus dieser Welt.</p>`}
        <div class="tabs">${[['all', 'Alle'], ['missing', 'Fehlende'], ['dupes', 'Doppelte'], ['glanz', '✨ Glanz']].map(([k, t]) =>
          `<button class="small" data-filter="${k}" aria-pressed="${albumFilter === k}">${t}</button>`).join('')}</div>
        <div class="tabs sortby"><span class="muted">Sortieren:</span>${[['nr', 'Nummer'], ['rar', 'Seltenheit']].map(([k, t]) =>
          `<button class="small" data-sort="${k}" aria-pressed="${sortBy === k}">${t}</button>`).join('')}</div></div>
      <div class="albumgrid">${cards.map(c => I.has(c.n)
        ? `<button class="slot" data-card="${c.n}">${D.cardHtml(c, { mini: true, glanz: !!I.glanz[c.n], count: (I.count[c.n] || 0) + (I.glanz[c.n] || 0) })}</button>`
        : `<div class="slot empty r-${c.r}"><span>${D.no(c.n)}</span><i></i></div>`).join('') || '<p class="muted">Keine Karten in dieser Auswahl.</p>'}</div>
      <div class="card"><div class="row"><span>✦ Sternenstaub: <b>${I.dust}</b></span>
        <button class="small" data-melt ${allDupes ? '' : 'disabled'}>Alle Doppelten einschmelzen (+${allDupes} ✦)</button></div>
        <p class="muted">Von jeder Karte bleibt eine. Glanzkarten werden nie eingeschmolzen. Mit Staub kaufst du im Karten-Shop.</p></div>`);
    if (same) window.scrollTo(0, scroll);
    C.on('[data-home]', C.goHome);
    C.on('[data-set]', el => album(Number(el.dataset.set)));
    C.on('[data-filter]', el => album(null, el.dataset.filter));
    C.on('[data-sort]', el => { C.store.set('kx-sort', el.dataset.sort); album(); });
    C.on('[data-card]', el => detail(Number(el.dataset.card), () => album()));
    C.on('[data-melt]', el => {
      if (!C.sure(el)) return;
      const J = inv(), m = me();
      let gain = 0;
      D.CARDS.forEach(c => { const d = dupes(J, c.n); if (d) { m.x[c.n] = (m.x[c.n] || 0) + d; gain += d * CFG.DUST[c.r]; } });
      m.de += gain; bump(); C.changed(); album(); C.toast(`+${gain} ✦ Sternenstaub`);
    });
  }

  function detail(n, back, showGlanz) {
    const c = D.BY_N[n], I = inv(), cnt = I.count[n] || 0, gl = I.glanz[n] || 0;
    const glanz = showGlanz != null ? showGlanz : !cnt && gl > 0;
    const isFav = col().fav.v.includes(n), d = dupes(I, n);
    C.show('detail', `
      ${C.header(D.no(n))}
      <div class="bigcard" id="big">${D.cardHtml(c, { glanz })}</div>
      <div class="card"><div class="row"><span>${wname(c.set)} · <b style="color:${D.RARITY[c.r].color}">${D.RARITY[c.r].name}</b></span><span>${cnt ? cnt + '×' : ''}${gl ? ` ✨ ${gl}× Glanz` : ''}</span></div>
        <div class="grid2"><button class="small" data-fav>${isFav ? '★ In der Vitrine' : '☆ In die Vitrine'}</button>
          ${gl && cnt ? `<button class="small" data-gl>${glanz ? 'Normal zeigen' : '✨ Glanz zeigen'}</button>` : ''}
          ${d ? `<button class="small" data-melt>${d} doppelte einschmelzen (+${d * CFG.DUST[c.r]} ✦)</button>` : ''}</div></div>`);
    D.tilt(C.app.querySelector('#big .tc'));
    C.on('[data-home]', back);
    C.on('[data-gl]', () => detail(n, back, !glanz));
    C.on('[data-fav]', () => {
      let v = col().fav.v.filter(x => x !== n);
      if (!isFav) { v.unshift(n); v = v.slice(0, 3); }
      col().fav = { v, t: Date.now() }; C.changed(); detail(n, back, glanz);
      if (!isFav) C.toast('In der Vitrine auf der Startseite');
    });
    C.on('[data-melt]', el => {
      if (!C.sure(el)) return;
      const m = me(); m.x[n] = (m.x[n] || 0) + d; m.de += d * CFG.DUST[c.r]; bump(); C.changed(); detail(n, back, glanz);
    });
  }

  // ---------- Karten-Shop (Spezial-Angebot des Tages) ----------
  function makeOffer() {
    const I = inv(), sets = openSets(), taken = new Set(), offer = [];
    const rs = Array.from({ length: CFG.STORE_SIZE }, () => roll(CFG.ODDS.store));
    const low = D.TIERS.find(t => CFG.ODDS.store[t]);
    if (!rs.some(r => r !== low)) rs[0] = D.TIERS[D.TIERS.indexOf(low) + 1];   // mindestens eine bessere Karte
    let late = null;
    if (I.owned / D.CARDS.length >= CFG.STORE_LATE_L) {
      late = CFG.STORE_LATE_R.find(t => D.CARDS.some(c => c.r === t && sets.includes(c.set) && !I.has(c.n)));
      if (late) rs[0] = late;
    }
    rs.forEach((r, i) => {
      const any = D.CARDS.filter(c => c.r === r && sets.includes(c.set) && !taken.has(c.n));
      const missing = any.filter(c => !I.has(c.n));
      const preferMissing = CFG.STORE_MISSING.includes(r) || (late && i === 0);
      const from = preferMissing && missing.length ? missing : any;
      const c = from.length ? from[Math.floor(Math.random() * from.length)] : pickCard(r, sets, taken);
      taken.add(c.n); offer.push(c.n);
    });
    return offer.sort((a, b) => RANK(D.BY_N[a].r) - RANK(D.BY_N[b].r) || a - b);
  }
  function store() {
    const td = today(), s = col().store;
    if (td) C.store.set('kx-seen', td);
    if (td && s.day !== td) { col().store = { day: td, rolls: 0, offer: makeOffer(), bought: {} }; C.changed(); }
    const S = col().store, I = inv(), cost = CFG.REROLL[Math.min(S.rolls, CFG.REROLL.length - 1)];
    C.show('store', `
      ${C.header('Karten-Shop')}
      <div class="card"><div class="row"><span>Heute im Angebot</span><span class="pill">✦ ${I.dust}</span></div>
        <p class="muted">Jeden Tag 5 neue Karten ab Rare aus deinen offenen Welten, wenn möglich solche, die dir fehlen. Bezahlen mit Sternenstaub oder Münzen. Neues Angebot um Mitternacht.</p></div>
      ${!td ? `<p class="muted center">${S.offer.length ? 'Das ist noch das letzte Angebot. ' : ''}Das neue Tagesangebot kommt, sobald du online bist.</p>` : ''}
      <div class="offers">${S.offer.filter(n => D.BY_N[n]).map(n => {
        const c = D.BY_N[n], p = CFG.STORE_PRICE[c.r] || CFG.STORE_PRICE.R, sold = S.bought[n];
        return `<div class="offer">${D.cardHtml(c, { mini: true })}
          <span class="tagline">${I.has(n) ? `hast du (${(I.count[n] || 0) + (I.glanz[n] || 0)}×)` : '<b class="miss">fehlt dir</b>'}</span>
          ${sold ? '<span class="sold">Gekauft ✓</span>' : `<button class="small" data-dust="${n}" ${I.dust >= p.dust ? '' : 'disabled'}>${p.dust} ✦</button>
          <button class="small" data-coin="${n}" ${coins() >= p.coins ? '' : 'disabled'}>${p.coins} 🪙</button>`}</div>`;
      }).join('')}</div>
      <button data-reroll ${coins() >= cost && S.offer.length ? '' : 'disabled'}>🔄 Neu mischen · ${cost} 🪙</button>`);
    C.on('[data-home]', shops);
    const buy = (n, how) => {
      const c = D.BY_N[n], p = CFG.STORE_PRICE[c.r] || CFG.STORE_PRICE.R, m = me();
      if (col().store.bought[n]) return;
      if (how === 'dust') { if (inv().dust < p.dust) return; m.ds += p.dust; }
      else if (!spend(p.coins)) return;
      m.c[n] = (m.c[n] || 0) + 1; bump();
      col().store.bought[n] = Date.now(); C.changed();
      C.toast(`${D.no(n)} gehört dir!`); store();
    };
    C.on('[data-dust]', el => { if (C.sure(el)) buy(Number(el.dataset.dust), 'dust'); });
    C.on('[data-coin]', el => { if (C.sure(el)) buy(Number(el.dataset.coin), 'coins'); });
    C.on('[data-reroll]', el => {
      if (!C.sure(el) || !spend(cost)) return;
      col().store = { day: S.day, rolls: S.rolls + 1, offer: makeOffer(), bought: {} }; C.changed(); store();
    });
  }

  // ---------- Infos ----------
  function help() {
    C.show('help', `${C.header('So funktioniert’s')}
      <div class="card"><h2>Welten</h2><p class="muted">Jede Welt hat ihr eigenes Mathe-Thema und ihre eigenen Karten: ${WORLDS.map(w => `${wname(w)} (${topicName(w)})`).join(', ')}.
        Die nächste Welt öffnet sich mit Rang ${CFG.RANKS[CFG.UNLOCK_RANK]} in der vorigen. Dann gibt es ${CFG.WELCOME_PACKS} Willkommens-Packs.</p></div>
      <div class="card"><h2>Ränge</h2><p class="muted">${CFG.RANKS.map((r, i) => `<span class="rank rk-${i}">${r}</span>`).join(' ')}<br>
        In den Rechen-Welten gibt es Punkte: richtig ${CFG.POINTS.fastBase + 1} bis ${CFG.POINTS.fastBase + 5} (je schwerer, desto mehr), falsch ${CFG.POINTS.wrong}.
        Bei Denkaufgaben wie Gleichungen zählt das richtige Resultat am meisten: Wer länger braucht, bekommt trotzdem 60 bis 75 % der Münzen und Punkte. Beim Drillen (1×1, negative Zahlen) zählt das Tempo stärker.
        Mit mehr Punkten werden die Aufgaben schwerer. Ränge ab ${CFG.RANK_POINTS.slice(1).map((p, i) => CFG.RANKS[i + 1] + ' ' + p).join(', ')} Punkten. Im 1×1 zählt, wie viele Rechnungen gemeistert sind.
        Rang-Pack bei ${CFG.RANG_PACKS.map(i => CFG.RANKS[i]).join(', ')}, alle ${CFG.STEP} Punkte ein Welten-Pack.</p></div>
      <div class="card"><h2>Münz-Faktor</h2><p class="muted">Schwere Welten bringen mehr Münzen pro Antwort: ${WORLDS.map(w => `${wname(w)} ${fmtF(baseFactor(w))}`).join(' · ')}.
        In der 🎯 Fokus-Welt (von den Eltern gewählt) gibt es zusätzlich ${fmtF(CFG.FOCUS_FACTOR)} und täglich ein Fokus-Pack für ${CFG.QUEST_ROUNDS} Runden.
        Ab Rang Meister halbiert sich der Faktor einer Welt, im 1×1 bringen gemeisterte Rechnungen nur die Hälfte.
        Volle Münzen gibt es für die ersten ${CFG.PAID_ROUNDS_PER_WORLD} Runden pro Welt und Tag, danach die Hälfte. Eine andere Welt bringt wieder volle Münzen.</p></div>
      <div class="card"><h2>Münzen &amp; Packs</h2><p class="muted">Jede richtige Antwort bringt Münzen, je schneller, desto mehr. Standard-Pack ${CFG.PACK_PRICE} 🪙 (alle offenen Welten), Welten-Pack ${CFG.WORLD_PACK_PRICE} 🪙 (nur eine Welt).
        Gratis: Tages-Pack (3 Karten) für die erste Runde des Tages, Meister-Pack für je ${CFG.MEISTER_EVERY} gemeisterte 1×1-Rechnungen, Reihen-Pack für jede ganz gemeisterte Reihe. In den anderen Welten: Aufstiegs-Pack für jede neue Schwierigkeitsstufe, Welten-Pack alle ${CFG.STEP} Punkte. Champion-Pack für jede komplette Welt.</p></div>
      <div class="card"><h2>Seltenheit</h2><p class="muted">${Object.values(D.RARITY).map(r => `<b style="color:${r.color}">${r.name}</b>`).join(' · ')}<br>
        ✨ Glanzkarten sind die absolute Ausnahme: etwa 1 von ${Math.round(1 / CFG.GLANZ)} Karten.</p></div>
      <div class="card"><h2>Sternenstaub ✦ &amp; Karten-Shop</h2><p class="muted">Doppelte Karten kannst du im BrainDex einschmelzen: ${Object.entries(CFG.DUST).map(([r, v]) => `${D.RARITY[r].name} ${v}`).join(' · ')} ✦.
        Im Karten-Shop gibt es jeden Tag 5 Karten ab Rare, meist solche, die dir fehlen. Neu mischen kostet Münzen.</p></div>`);
    C.on('[data-home]', C.goHome);
  }

  // ---------- Elternbereich ----------
  function parentsInfo() {
    const I = inv();
    return `<p class="muted">Karten: ${I.owned} / ${D.CARDS.length} · Glanz: ${I.shiny} · Wartende Packs: ${waiting().length}${D.PLACEHOLDER ? ' · (Platzhalter-Karten)' : ''}</p>
      <h2>Welten</h2><div class="wtable">${WORLDS.map(w => {
        const r = rankInfo(w);
        return `<div class="row"><span><b>${wname(w)}</b> <span class="muted">${topicName(w)}</span><br><span class="muted">${isOpen(w) ? `${r.name} · ${topic(w) === 'einmaleins' ? r.now + ' ★' : r.now + ' Punkte'} · ${rounds(w)} Runden` : 'gesperrt'}</span></span>
          ${!isOpen(w) ? `<button class="small" data-unlockw="${w}">Freischalten</button>` : playable(w) ? `<button class="small${focusW() === w ? ' go' : ''}" data-focus="${w}">${focusW() === w ? '🎯 Fokus' : 'Als Fokus'}</button>` : '<span class="muted">offen ✓</span>'}</div>`;
      }).join('')}</div>
      <p class="muted">Freischalten gibt auch die ${CFG.WELCOME_PACKS} Willkommens-Packs. Fokus-Welt: das aktuelle Schulthema. Dort gibt es ${fmtF(CFG.FOCUS_FACTOR)} Münzen und täglich ein Fokus-Pack für ${CFG.QUEST_ROUNDS} Runden. Nochmals tippen hebt den Fokus auf. Namen, Themen und Münz-Faktoren: Datei karten/welten.js.</p>`;
  }
  function parentsBind(rerender) {
    C.on('[data-unlockw]', el => { if (!C.sure(el)) return; unlock(Number(el.dataset.unlockw)); C.changed(); rerender(); C.toast('Welt freigeschaltet'); });
    C.on('[data-focus]', el => { const w = Number(el.dataset.focus); col().focus = { w: focusW() === w ? 0 : w, t: Date.now() }; C.changed(); rerender(); });
  }

  C.boot({
    key: 'kx', title: 'Brainstack', home, normalize, merge, parentsInfo, parentsBind,
    now: () => trusted() && nowSwiss(), coins: () => fmtC(coins()), joinReplaces: true,
    codeHint: 'Dieser Code gilt nur für Brainstack. Das 1×1 Studio hat seinen eigenen. Achtung: Ein Gerät, das sich mit einem bestehenden Code verbindet, übernimmt den Familien-Stand. Was es vorher allein gesammelt hat, verfällt.',
    resetText: 'Löscht Fortschritt, Münzen, Punkte, Karten und Staub auf allen verbundenen Geräten.'
  });
  checkClock();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkClock(); });
  setInterval(checkClock, 10 * 60 * 1000);
})();
