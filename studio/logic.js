// Reine Spiellogik: keine Oberfläche, kein Netzwerk.
(function (root) {
  'use strict';

  // Reihenfolge, in der neue Rechnungen dazukommen: leicht vor schwer, aber gemischt.
  // Die sehr leichten 1er-Rechnungen sind einzeln eingestreut.
  const FACTS = (() => {
    const all = [];
    for (let a = 1; a <= 12; a++) for (let b = a; b <= 12; b++) all.push(a + 'x' + b);
    const nums = k => k.split('x').map(Number);
    const tier = k => nums(k).some(n => [2, 5, 10].includes(n)) ? 0 : nums(k).some(n => [3, 4, 9, 11].includes(n)) ? 1 : 2;
    // fester "Zufall", damit alle Geräte dieselbe Reihenfolge haben
    const mix = k => [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 10007, 7) * 7919 % 10007;
    const ones = all.filter(k => nums(k)[0] === 1).sort((x, y) => mix(x) - mix(y));
    const rest = all.filter(k => nums(k)[0] !== 1).sort((x, y) => tier(x) - tier(y) || mix(x) - mix(y));
    const out = [];
    rest.forEach((k, i) => { out.push(k); if (i % 5 === 4 && ones.length) out.push(ones.shift()); });
    return out.concat(ones);
  })();

  const DEFAULT_SETTINGS = { t: 0, barSec: 5, roundLen: 15, pin: '', rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };

  // Rechnungen, die zu mindestens einer gewählten Reihe gehören
  function activeFacts(state) {
    const rows = state.settings.rows;
    return FACTS.filter(k => k.split('x').some(n => rows.includes(Number(n))));
  }
  const PAID_ROUNDS_PER_DAY = 4;
  const MAX_POINTS = 5;

  // 5 Punkte im ersten Viertel des Balkens, dann 4, 3, 2; nach Ablauf noch 1
  // Nach den vollen Runden des Tages gibt es weiter Münzen, aber nur die halbe Menge (mindestens 1)
  function points(ms, barSec, reduced) {
    const rest = 1 - ms / (barSec * 1000);
    const p = rest <= 0 ? 1 : Math.min(MAX_POINTS, 1 + Math.ceil(rest * (MAX_POINTS - 1)));
    return reduced ? Math.max(1, Math.ceil(p / 2)) : p;
  }

  function emptyState() {
    return { v: 2, epoch: 0, facts: {}, units: {}, dev: {}, room: { owned: {}, place: {}, wall: { v: 'creme', t: 0 }, floor: { v: 'holz', t: 0 }, size: { n: 8, m: 8, t: 0 }, sets: {}, unlocked: {} },
             days: {}, settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) };
  }
  function normalize(s) {
    const e = emptyState();
    if (!s || typeof s !== 'object') return e;
    const out = Object.assign(e, JSON.parse(JSON.stringify(s)));
    out.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), out.settings);
    out.room = Object.assign(emptyState().room, out.room);
    // nie angepasste Einstellungen: immer die aktuellen Vorgaben
    if (!out.settings.t) out.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    return out;
  }

  function dayKey(date) {
    const p = n => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate());
  }

  // store: 'facts' (1x1, Standard) oder 'units' (Masse)
  function factOf(state, key, store) {
    return Object.assign({ l: 0, n: 0, ok: 0, t: 0, d: '', m: 0, s: 0, dn: 0 }, (state[store || 'facts'] || {})[key]);
  }

  // Bewertet eine Antwort und verändert den Stand der Rechnung.
  // Stufen: 0-2 am Lernen, 3 sitzt fast, 4-5 gemeistert.
  // Gemeistert = 3 schnelle richtige Antworten in Folge, verteilt auf mindestens 2 Tage.
  // s = schnelle Antworten in Folge, dn = Anzahl Tage innerhalb dieser Serie.
  // opts.store: Speicher der Aufgabe, opts.barSec: Zeit, unter der eine Antwort als schnell gilt
  function answer(state, key, correct, ms, now, opts) {
    const store = (opts && opts.store) || 'facts';
    const f = factOf(state, key, store);
    const today = dayKey(now);
    const fast = correct && ms < ((opts && opts.barSec) || state.settings.barSec) * 1000;
    const newDay = f.d !== today;
    f.n++; f.t = now.getTime();
    if (!correct) {
      f.l = f.l >= 3 ? 1 : 0; f.s = 0; f.dn = 0;
    } else {
      f.ok++;
      if (fast) {
        f.s++;
        if (newDay) { f.dn++; f.d = today; }
        if (f.l >= 4) { if (f.l < 5 && newDay) f.l = 5; }
        else f.l = Math.max(f.l, f.s >= 3 ? (f.dn >= 2 ? 4 : 3) : f.s);
      } else {
        // zu langsam: Serie beginnt von vorn
        f.s = 0; f.dn = 0;
        if (f.l < 2) f.l++;
        else if (f.l >= 4) f.l = 3;
        else if (f.l === 3) f.l = 2;
      }
    }
    let newlyMastered = false;
    if (f.l >= 4 && !f.m) { f.m = 1; newlyMastered = true; }
    (state[store] || (state[store] = {}))[key] = f;
    return { fast, newlyMastered };
  }

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ctx (für Masse): { keys, store, len }, sonst die gewählten 1x1-Reihen
  function buildRound(state, now, rnd, ctx) {
    rnd = rnd || Math.random;
    const today = dayKey(now);
    const len = (ctx && ctx.len) || state.settings.roundLen;
    const store = ctx && ctx.store;
    const factOf_ = (st, k) => factOf(st, k, store);
    const active = ctx && ctx.keys ? ctx.keys : activeFacts(state);
    const seen = active.filter(k => factOf_(state, k).n > 0);
    let learning = seen.filter(k => factOf_(state, k).l < 3).length;
    const pool = seen.slice();
    for (const k of active) {
      // mindestens 10 verschiedene Rechnungen, damit eine Runde abwechslungsreich ist
      if (learning >= 6 && pool.length >= 10) break;
      if (factOf_(state, k).n === 0) { pool.push(k); learning++; }
    }
    const weight = k => {
      const f = factOf_(state, k);
      if (f.l < 3) return 10;
      const doneToday = f.d === today;
      if (f.l === 3) return doneToday ? 0.7 : 3;
      if (f.l === 4) return doneToday ? 0.3 : 2;
      return doneToday ? 0.15 : 0.8;
    };
    const used = {};
    const round = [];
    while (round.length < len) {
      let c = pool.filter(k => (used[k] || 0) < 3 && k !== round[round.length - 1]);
      if (!c.length) c = pool.filter(k => k !== round[round.length - 1]);
      // zuerst mindestens 10 verschiedene Rechnungen; danach dürfen Rechnungen im Lernen
      // (noch nicht sicher) bis zu dreimal vorkommen, sichere nur einmal
      if (Object.keys(used).length < Math.min(10, pool.length)) {
        const unused = c.filter(k => !used[k]);
        if (unused.length) c = unused;
      } else {
        const once = c.filter(k => (used[k] || 0) < (factOf_(state, k).l < 3 ? 3 : 1));
        if (once.length) c = once;
      }
      const total = c.reduce((s, k) => s + weight(k), 0);
      let x = rnd() * total, pick = c[c.length - 1];
      for (const k of c) { x -= weight(k); if (x <= 0) { pick = k; break; } }
      used[pick] = (used[pick] || 0) + 1;
      round.push(pick);
    }
    // mischen und gleiche Rechnungen auseinanderziehen
    for (let attempt = 0; attempt < 50; attempt++) {
      shuffle(round, rnd);
      if (round.every((k, i) => k !== round[i - 1])) break;
    }
    return round;
  }

  function devOf(state, id) {
    return state.dev[id] || (state.dev[id] = { earned: 0, spent: 0 });
  }
  function earn(state, id, n) { devOf(state, id).earned += n; }
  function coins(state) {
    return Math.max(0, Object.values(state.dev).reduce((s, d) => s + d.earned - d.spent, 0));
  }
  function spend(state, id, n) {
    if (coins(state) < n) return false;
    devOf(state, id).spent += n;
    return true;
  }
  function roundsOn(state, day) {
    return Object.values(state.days[day] || {}).reduce((s, n) => s + n, 0);
  }
  function finishRound(state, id, now) {
    const day = dayKey(now);
    const before = roundsOn(state, day);
    state.days[day] = state.days[day] || {};
    state.days[day][id] = (state.days[day][id] || 0) + 1;
    let bonus = 0;
    bonus = before === 0 ? 15 : before < PAID_ROUNDS_PER_DAY ? 5 : 2;
    earn(state, id, bonus);
    return { bonus, firstToday: before === 0 };
  }
  function streak(state, now) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    if (!roundsOn(state, dayKey(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (roundsOn(state, dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // Führt zwei Stände zusammen (z. B. Handy und PC), ohne Fortschritt zu verlieren.
  function merge(a, b) {
    a = normalize(a); b = normalize(b);
    if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
    const out = normalize(a);
    for (const store of ['facts', 'units']) {
      out[store] = out[store] || {};
      for (const [k, f] of Object.entries(b[store] || {})) {
        const g = out[store][k];
        if (!g) out[store][k] = f;
        else {
          const newer = (f.t > g.t) ? f : g;
          out[store][k] = Object.assign({}, newer, { m: Math.max(f.m || 0, g.m || 0) });
        }
      }
    }
    for (const [id, d] of Object.entries(b.dev)) {
      const e = out.dev[id] || { earned: 0, spent: 0 };
      out.dev[id] = { earned: Math.max(e.earned, d.earned), spent: Math.max(e.spent, d.spent) };
    }
    // Zimmer: Gekauftes bleibt, bei Position und Farben gilt die neuste Änderung
    for (const [k, t] of Object.entries(b.room.owned)) out.room.owned[k] = out.room.owned[k] ? Math.min(out.room.owned[k], t) : t;
    for (const [k, p] of Object.entries(b.room.place)) if (!out.room.place[k] || p.t > out.room.place[k].t) out.room.place[k] = p;
    for (const k of ['wall', 'floor', 'size']) if (b.room[k] && (b.room[k].t || 0) > ((out.room[k] || {}).t || 0)) out.room[k] = b.room[k];
    // weitere Zimmer: Wand und Boden je Zimmer, die neuste Änderung gilt; Freigeschaltetes bleibt
    for (const [rid, set] of Object.entries(b.room.sets || {})) {
      const mine = out.room.sets[rid] = out.room.sets[rid] || {};
      for (const k of ['wall', 'floor']) if (set[k] && (set[k].t || 0) > ((mine[k] || {}).t || 0)) mine[k] = set[k];
    }
    for (const [rid, t] of Object.entries(b.room.unlocked || {})) out.room.unlocked[rid] = out.room.unlocked[rid] ? Math.min(out.room.unlocked[rid], t) : t;
    if (b.settings.t > out.settings.t) out.settings = b.settings;
    for (const [day, m] of Object.entries(b.days)) {
      out.days[day] = out.days[day] || {};
      for (const [id, n] of Object.entries(m)) out.days[day][id] = Math.max(out.days[day][id] || 0, n);
    }
    return out;
  }

  // ---------- Zimmer ----------
  // Der Grundriss (Zimmer, Flur, Türen) steht als Daten in houses.js. Das erste Zimmer der Wohnung ist immer offen,
  // die anderen öffnen, wenn im Thema des in need.from genannten Zimmers pct % gemeistert sind.
  const Houses = root.Houses || (typeof require !== 'undefined' ? require('./houses.js') : null);
  const HOUSE = Houses.build(Houses.HOUSES[0]);
  const ROOMS = HOUSE.rooms;
  const roomDef = id => ROOMS.find(r => r.id === id) || ROOMS[0];
  // Anteil (0..100) der Aufgaben eines Themas, die gemeistert sind.
  // keyMap: { Thema: [Schlüssel] } für alle Themen ausser dem 1×1 (die Listen kommen aus masse.js und themen.js). Eine blosse Liste gilt als Masse.
  function mastery(state, topic, keyMap) {
    const isOne = topic === 'einmaleins';
    const keys = isOne ? activeFacts(state) : (Array.isArray(keyMap) ? (topic === 'masse' ? keyMap : []) : ((keyMap || {})[topic] || []));
    const store = isOne ? 'facts' : 'units';
    if (!keys.length) return 0;
    const n = keys.filter(k => { const f = factOf(state, k, store); return f.m || f.l >= 4; }).length;
    return Math.round(n / keys.length * 100);
  }
  function unlocked(state, rid) { return rid === ROOMS[0].id || !!state.room.unlocked[rid]; }
  // Schaltet Zimmer frei, deren Bedingung erfüllt ist (bleibt danach offen). Gibt die neu geöffneten Zimmer zurück.
  function refreshUnlocks(state, keyMap, now) {
    const fresh = [];
    for (const r of ROOMS) {
      if (unlocked(state, r.id) || !r.need) continue;
      if (!unlocked(state, r.need.from)) continue;
      if (mastery(state, roomDef(r.need.from).topic, keyMap) >= r.need.pct) { state.room.unlocked[r.id] = (now || new Date()).getTime(); fresh.push(r.id); }
    }
    return fresh;
  }
  // Wandfarbe und Boden eines Zimmers (das erste Zimmer nutzt die ursprünglichen Felder)
  function lookOf(state, rid, kind) {
    if (rid === ROOMS[0].id) return state.room[kind];
    return ((state.room.sets[rid] || {})[kind]) || { v: kind === 'wall' ? 'creme' : 'holz', t: 0 };
  }
  function setLook(state, rid, kind, v, t) {
    if (rid === ROOMS[0].id) state.room[kind] = { v, t };
    else (state.room.sets[rid] = state.room.sets[rid] || {})[kind] = { v, t };
  }

  const api = { ROOMS, HOUSE, roomDef, mastery, unlocked, refreshUnlocks, lookOf, setLook, FACTS, PAID_ROUNDS_PER_DAY, activeFacts, emptyState, normalize, dayKey, factOf,
                points, answer, buildRound, earn, spend, coins, roundsOn, finishRound, streak, merge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(this);
