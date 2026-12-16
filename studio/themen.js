// Weitere Übungsthemen neben dem 1×1 und den Massen: Grundrechenarten, Grosses Einmaleins, Brüche.
// Jedes Thema hat dieselbe Schnittstelle wie masse.js: KEYS (Aufgabenarten, leicht vor schwer), CATS/CAT_ORDER (Bereiche im Menü),
// keysOf(cat), make(key, rnd) -> { key, cat, text, [html], unit, [pre], answer, shown, [solution] }, isRight(typed, answer), BAR_SEC, ROUND_LEN.
// NEUES THEMA: Modul wie unten bauen, in TOPICS eintragen und in houses.js einem Zimmer als topic geben.
(function (root) {
  'use strict';
  const Masse = root.Masse || (typeof require !== 'undefined' ? require('./masse.js') : null);

  const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  const hash = k => [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 10007, 7) * 7919 % 10007;
  const sortKeys = (list, INFO) => list.sort((x, y) => INFO[x].diff - INFO[y].diff || hash(x) - hash(y));
  const fmtInt = n => { const s = String(n); return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '’') : s; };
  const pow10 = n => Math.pow(10, n);
  const digitsOf = n => String(n).split('').map(Number);
  const numOf = ds => ds.reduce((a, d) => a * 10 + d, 0);
  const common = { parse: Masse.parse, isRight: Masse.isRight, decimalChar: () => ',' };

  // ---------- Grundrechenarten ----------
  // Schlüssel "plus|3|c": Rechenart, Stellenzahl, Art (r = runde Zahlen, n = ohne Übertrag, c = mit Übertrag)
  const G_OPS = {
    plus:  { name: 'Plus',    icon: '➕', sym: '+', digits: [2, 3, 4, 5] },
    minus: { name: 'Minus',   icon: '➖', sym: '−', digits: [2, 3, 4, 5] },
    mal:   { name: 'Mal',     icon: '✖️', sym: '×', digits: [2, 3, 4] },
    durch: { name: 'Geteilt', icon: '➗', sym: ':', digits: [2, 3, 4] }
  };
  const G_ORDER = ['plus', 'minus', 'mal', 'durch'], G_VAR = ['r', 'n', 'c'];
  const G_INFO = {};
  const G_KEYS = (() => {
    const list = [];
    G_ORDER.forEach((op, oi) => G_OPS[op].digits.forEach((d, di) => G_VAR.forEach((v, vi) => {
      const key = `${op}|${d}|${v}`;
      G_INFO[key] = { cat: op, op, d, v, diff: di * 3 + vi + (op === 'plus' ? 0 : op === 'minus' ? 1 : op === 'mal' ? 3 : 4) * 0.4 };
      list.push(key);
    })));
    return sortKeys(list, G_INFO);
  })();
  const gBar = key => { const { op, d, v } = G_INFO[key]; const base = op === 'plus' || op === 'minus' ? [0, 0, 8, 14, 20, 26][d] : [0, 0, 12, 18, 26][d]; return base + (v === 'c' ? 4 : 0); };
  const hasCarry = (a, b) => { let c = 0; while (a > 0 || b > 0) { if (a % 10 + b % 10 + c >= 10) return true; a = Math.floor(a / 10); b = Math.floor(b / 10); c = 0; } return false; };
  const hasBorrow = (a, b) => { let br = 0; while (a > 0 || b > 0) { const x = a % 10 - br, y = b % 10; if (x < y) return true; br = 0; a = Math.floor(a / 10); b = Math.floor(b / 10); } return false; };
  const carryMul = (a, b) => { for (let x = a; x > 0; x = Math.floor(x / 10)) if ((x % 10) * b >= 10) return true; return false; };
  const stepOf = d => d === 2 ? 10 : d === 3 ? 50 : d === 4 ? 500 : 5000;

  function gMake(key, rnd) {
    rnd = rnd || Math.random;
    const info = G_INFO[key]; if (!info) throw new Error('unbekannter Schluessel ' + key);
    const { op, d, v } = info, lim = pow10(d), lo = pow10(d - 1), step = stepOf(d);
    let a, b, answer;
    if (op === 'plus') {
      if (v === 'r') { const ka = ri(rnd, 1, lim / step - 1), kb = ri(rnd, 1, lim / step - ka); a = ka * step; b = kb * step; }
      else if (v === 'n') {
        const da = [], db = [];
        for (let i = 0; i < d; i++) { const x = i === 0 ? ri(rnd, 1, 8) : ri(rnd, 0, 9); da.push(x); db.push(ri(rnd, i === 0 ? 1 : 0, 9 - x)); }
        a = numOf(da); b = numOf(db);
        if (a % 10 === 0 && b % 10 === 0) return gMake(key, rnd);
      } else { do { a = ri(rnd, lo, lim - 1); b = ri(rnd, lo, lim - 1); } while (a + b >= lim || !hasCarry(a, b) || (a % 10 === 0 && b % 10 === 0)); }
      answer = a + b;
    } else if (op === 'minus') {
      if (v === 'r') { const ka = ri(rnd, 2, lim / step - 1), kb = ri(rnd, 1, ka - 1); a = ka * step; b = kb * step; }
      else if (v === 'n') {
        const da = [], db = [];
        for (let i = 0; i < d; i++) { const x = i === 0 ? ri(rnd, 2, 9) : ri(rnd, 0, 9); da.push(x); db.push(ri(rnd, i === 0 ? 1 : 0, x)); }
        a = numOf(da); b = numOf(db);
        if (a === b || (a % 10 === 0 && b % 10 === 0)) return gMake(key, rnd);
      } else { do { a = ri(rnd, lo, lim - 1); b = ri(rnd, Math.max(10, lo / 10), a - 1); } while (!(a > b) || !hasBorrow(a, b) || (a % 10 === 0 && b % 10 === 0)); }
      answer = a - b;
    } else if (op === 'mal') {
      if (v === 'r') { a = ri(rnd, 2, 9) * lo; b = ri(rnd, 2, 9); }
      else if (v === 'n') {
        b = ri(rnd, 2, 4); const mx = Math.floor(9 / b), da = [];
        for (let i = 0; i < d; i++) da.push(ri(rnd, i === 0 ? 1 : 0, mx));
        a = numOf(da); if (a % 10 === 0) return gMake(key, rnd);
      } else { do { a = ri(rnd, lo, lim - 1); b = ri(rnd, 3, 9); } while (a % 10 === 0 || !carryMul(a, b)); }
      answer = a * b;
    } else {                                                 // durch: a : b geht auf, a hat d Stellen
      b = ri(rnd, 2, 9); let q;
      if (v === 'r') { do { q = ri(rnd, 2, 9) * pow10(Math.max(0, d - 2)); a = q * b; } while (a < lo || a >= lim); }
      else if (v === 'n') {
        const mx = Math.floor(9 / b), dq = [];
        for (let i = 0; i < d; i++) dq.push(ri(rnd, i === 0 ? 1 : 0, mx));
        q = numOf(dq); a = q * b; if (q % 10 === 0 || a < lo || a >= lim) return gMake(key, rnd);
        if (b === 9 && mx === 1) { /* nur Ziffern 0 und 1: erlaubt */ }
      } else { do { q = ri(rnd, 2, Math.ceil(lim / b) - 1); a = q * b; } while (a < lo || a >= lim || q % 10 === 0 || !carryMul(q, b)); }
      answer = q;
    }
    return { key, cat: op, a, b, text: `${fmtInt(a)} ${G_OPS[op].sym} ${fmtInt(b)}`, unit: '', answer, shown: fmtInt(answer) };
  }
  const Grund = Object.assign({
    CATS: G_OPS, CAT_ORDER: G_ORDER, KEYS: G_KEYS, INFO: G_INFO, noDecimal: true,
    keysOf: cat => cat ? G_KEYS.filter(k => G_INFO[k].cat === cat) : G_KEYS.slice(), make: gMake, barSecOf: gBar, BAR_SEC: 14, ROUND_LEN: 12
  }, common);

  // ---------- Grosses Einmaleins (Reihen 11 bis 20) ----------
  const GM_A = [20, 10, 15, 12, 11, 14, 16, 13, 18, 17, 19].filter(a => a >= 11), GM_B = [2, 5, 10, 4, 3, 6, 8, 7, 9];
  const GM_GROUPS = { g1: { name: 'Reihen 11 bis 13', icon: '🔢', from: 11, to: 13 }, g2: { name: 'Reihen 14 bis 16', icon: '🔢', from: 14, to: 16 }, g3: { name: 'Reihen 17 bis 20', icon: '🔢', from: 17, to: 20 } };
  const GM_INFO = {};
  const GM_KEYS = (() => {
    const list = [];
    for (let a = 11; a <= 20; a++) for (let b = 2; b <= 10; b++) {
      const key = `gm|${a}x${b}`, cat = a <= 13 ? 'g1' : a <= 16 ? 'g2' : 'g3';
      GM_INFO[key] = { cat, a, b, diff: GM_A.indexOf(a) + GM_B.indexOf(b) };
      list.push(key);
    }
    return sortKeys(list, GM_INFO);
  })();
  function gmMake(key, rnd) {
    rnd = rnd || Math.random;
    const info = GM_INFO[key]; if (!info) throw new Error('unbekannter Schluessel ' + key);
    const { a, b } = info, swap = rnd() < 0.4, answer = a * b;
    return { key, cat: info.cat, a, b, text: swap ? `${b} × ${a}` : `${a} × ${b}`, unit: '', answer, shown: String(answer) };
  }
  const Gross = Object.assign({
    CATS: GM_GROUPS, CAT_ORDER: ['g1', 'g2', 'g3'], KEYS: GM_KEYS, INFO: GM_INFO, noDecimal: true,
    keysOf: cat => cat ? GM_KEYS.filter(k => GM_INFO[k].cat === cat) : GM_KEYS.slice(), make: gmMake, BAR_SEC: 12, ROUND_LEN: 12
  }, common);

  // ---------- Brüche ----------
  const B_CATS = { teil: { name: 'Bruchteile', icon: '🍕' }, erw: { name: 'Erweitern und Kürzen', icon: '✂️' }, dez: { name: 'Dezimalzahlen', icon: '🔟' }, rech: { name: 'Rechnen mit Brüchen', icon: '➕' } };
  const frac = (n, d) => `<span class="frac"><i>${n}</i><b>${d}</b></span>`;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const TEIL = ['1/2', '1/3', '1/4', '2/3', '1/5', '3/4', '1/10', '2/5', '1/6', '3/5', '4/5', '3/10', '5/6', '1/8', '7/10', '3/8', '5/8', '9/10', '7/8'];
  const GANZ = ['1/2', '1/4', '1/3', '1/5', '1/10', '3/4', '2/3'];
  const BASES = ['1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '1/6', '5/6'];
  const DEZ = { '1/2': 0.5, '1/4': 0.25, '3/4': 0.75, '1/5': 0.2, '2/5': 0.4, '3/5': 0.6, '4/5': 0.8, '1/10': 0.1, '3/10': 0.3, '7/10': 0.7, '9/10': 0.9, '1/8': 0.125, '3/8': 0.375, '5/8': 0.625, '1/20': 0.05 };
  const B_INFO = {};
  const B_KEYS = (() => {
    const list = [], add = (key, info) => { B_INFO[key] = info; list.push(key); };
    TEIL.forEach((f, i) => { const [n, d] = f.split('/').map(Number); add(`teil|${f}`, { cat: 'teil', f, n, d, diff: i * 0.5 + (n > 1 ? 2 : 0) }); });
    GANZ.forEach((f, i) => { const [n, d] = f.split('/').map(Number); add(`ganz|${f}`, { cat: 'teil', f, n, d, diff: 7 + i }); });
    BASES.forEach(f => { const [n, d] = f.split('/').map(Number);
      for (let k = 2; k <= 5; k++) if (d * k <= 20) {
        add(`erw|${f}|${k}`, { cat: 'erw', f, n, d, k, diff: 3 + k + d * 0.4 });
        if (k <= 4) add(`kuerz|${f}|${k}`, { cat: 'erw', f, n, d, k, diff: 5 + k + d * 0.4 });
      } });
    Object.keys(DEZ).forEach((f, i) => { const [n, d] = f.split('/').map(Number); add(`dez|${f}`, { cat: 'dez', f, n, d, diff: 4 + i * 0.5 }); });
    for (let d = 3; d <= 12; d++) { add(`add|${d}`, { cat: 'rech', d, diff: 6 + d * 0.5 }); add(`sub|${d}`, { cat: 'rech', d, diff: 7 + d * 0.5 }); }
    for (let d = 2; d <= 9; d++) add(`gem|${d}`, { cat: 'rech', d, diff: 8 + d * 0.5 });
    return sortKeys(list, B_INFO);
  })();
  function bMake(key, rnd) {
    rnd = rnd || Math.random;
    const info = B_INFO[key]; if (!info) throw new Error('unbekannter Schluessel ' + key);
    const kind = key.split('|')[0], cat = info.cat;
    if (kind === 'teil') {
      const { n, d } = info, k = ri(rnd, 2, Math.min(12, Math.floor(120 / d))), w = d * k, answer = n * k;
      return { key, cat, text: `${n}/${d} von ${w}`, html: `${frac(n, d)} von ${w}`, unit: '', answer, shown: String(answer) };
    }
    if (kind === 'ganz') {
      const { n, d } = info, k = ri(rnd, 2, 12), part = n * k, answer = d * k;
      return { key, cat, text: `${n}/${d} von ? = ${part}`, html: `${frac(n, d)} von <b class="q">?</b> = ${part}`, unit: '', answer, shown: String(answer), solution: `${n}/${d} von ${answer} = ${part}` };
    }
    if (kind === 'erw') {
      const { n, d, k } = info, D = d * k, answer = n * k;
      return { key, cat, text: `${n}/${d} = ?/${D}`, html: `${frac(n, d)} = ${frac('?', D)}`, unit: '/' + D, answer, shown: String(answer), solution: `${n}/${d} = ${answer}/${D}` };
    }
    if (kind === 'kuerz') {
      const { n, d, k } = info, N = n * k, D = d * k;
      return { key, cat, text: `${N}/${D} = ?/${d}`, html: `${frac(N, D)} = ${frac('?', d)}`, unit: '/' + d, answer: n, shown: String(n), solution: `${N}/${D} = ${n}/${d}` };
    }
    if (kind === 'dez') {
      const { n, d, f } = info, v = DEZ[f], shown = String(v).replace('.', ',');
      return { key, cat, text: `${n}/${d}`, html: frac(n, d), unit: '', answer: v, shown, solution: `${n}/${d} = ${shown}` };
    }
    if (kind === 'add' || kind === 'sub') {
      const d = info.d;
      let x, y;
      if (kind === 'add') { x = ri(rnd, 1, d - 2); y = ri(rnd, 1, d - 1 - x); } else { x = ri(rnd, 2, d - 1); y = ri(rnd, 1, x - 1); }
      const answer = kind === 'add' ? x + y : x - y, sym = kind === 'add' ? '+' : '−';
      return { key, cat, text: `${x}/${d} ${sym} ${y}/${d}`, html: `${frac(x, d)} ${sym} ${frac(y, d)}`, unit: '/' + d, answer, shown: String(answer), solution: `${x}/${d} ${sym} ${y}/${d} = ${answer}/${d}` };
    }
    // gem: Bruch grösser als 1 als gemischte Zahl
    const d = info.d, w = ri(rnd, 1, 3), r = ri(rnd, 1, d - 1), N = w * d + r;
    return { key, cat, text: `${N}/${d} = ${w} und ?/${d}`, html: `${frac(N, d)}`, pre: `${w} und`, unit: '/' + d, answer: r, shown: String(r), solution: `${N}/${d} = ${w} und ${r}/${d}` };
  }
  const Brueche = Object.assign({
    CATS: B_CATS, CAT_ORDER: ['teil', 'erw', 'dez', 'rech'], KEYS: B_KEYS, INFO: B_INFO,
    keysOf: cat => cat ? B_KEYS.filter(k => B_INFO[k].cat === cat) : B_KEYS.slice(), make: bMake, BAR_SEC: 14, ROUND_LEN: 12
  }, common);

  // ---------- Verzeichnis aller Themen ----------
  // Das 1×1 ('einmaleins') läuft über play() in app.js und steht deshalb nicht hier.
  const TOPICS = {
    masse:   { id: 'masse',   name: 'Masse',            icon: '📏', mod: Masse,   hint: 'Zum Beispiel: wie viele km sind 3600 m?' },
    grund:   { id: 'grund',   name: 'Grundrechenarten', icon: '🧮', mod: Grund,   hint: 'Plus, Minus, Mal und Geteilt, mit immer grösseren Zahlen.' },
    gross:   { id: 'gross',   name: 'Grosses Einmaleins', icon: '🔢', mod: Gross, hint: 'Die Reihen 11 bis 20, zum Beispiel 14 × 7.' },
    brueche: { id: 'brueche', name: 'Brüche',           icon: '🍕', mod: Brueche, hint: 'Bruchteile, erweitern, kürzen und rechnen.' }
  };
  const ORDER = ['masse', 'grund', 'gross', 'brueche'];
  const keyMap = {}; ORDER.forEach(id => { keyMap[id] = TOPICS[id].mod.KEYS; });
  const api = { TOPICS, ORDER, keyMap, Grund, Gross, Brueche, frac, gcd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Themen = api;
})(typeof window !== 'undefined' ? window : this);
