// Aufgaben zum Umrechnen von Massen: Länge, Gewicht, Hohlmasse, Geld. Reine Logik, keine Oberfläche.
(function (root) {
  'use strict';

  // Zehnerpotenz jeder Einheit, bezogen auf die kleinste (mm, mg, ml, Rp.)
  const CATS = {
    len:   { name: 'Länge',     icon: '📏', units: { mm: 0, cm: 1, dm: 2, m: 3, km: 6 }, maxDist: 4 },
    mass:  { name: 'Gewicht',   icon: '⚖️', units: { mg: 0, g: 3, kg: 6, t: 9 }, maxDist: 3 },
    vol:   { name: 'Hohlmasse', icon: '🥛', units: { ml: 0, cl: 1, dl: 2, l: 3, hl: 5 }, maxDist: 4 },
    money: { name: 'Geld',      icon: '💰', units: { 'Rp.': 0, 'Fr.': 2 }, maxDist: 2 }
  };
  const CAT_ORDER = ['len', 'mass', 'vol', 'money'];
  // Im Alltag und in der Schule besonders häufige Paare: kommen früher dran
  const FAMILIAR = new Set(['m-cm', 'km-m', 'cm-mm', 'kg-g', 'kg-t', 'dl-l', 'l-ml', 'cl-dl', 'hl-l', 'Fr.-Rp.']);
  // Mischaufgaben ("2 m 35 cm"): grosse und kleine Einheit
  const MIX = { len: [['km', 'm'], ['m', 'cm'], ['cm', 'mm']], mass: [['t', 'kg'], ['kg', 'g'], ['g', 'mg']],
                vol: [['hl', 'l'], ['l', 'dl'], ['l', 'ml']], money: [['Fr.', 'Rp.']] };

  const mixHash = k => [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 10007, 7) * 7919 % 10007;
  const pairName = (a, b, units) => units[a] < units[b] ? b + '-' + a : a + '-' + b;

  // Schlüssel: "len|m>cm|i" (Umrechnen, ganze Zahlen), "…|d" (mit Komma), "len|m+cm|s" (Mischaufgabe, Ergebnis in der
  // kleinen Einheit) oder "…|b" (Ergebnis in der grossen Einheit, mit Komma)
  const INFO = {};
  const KEYS = (() => {
    const list = [];
    for (const cat of CAT_ORDER) {
      const { units, maxDist } = CATS[cat];
      const names = Object.keys(units);
      for (const from of names) for (const to of names) {
        const dist = Math.abs(units[from] - units[to]);
        if (from === to || dist > maxDist) continue;
        for (const mode of ['i', 'd']) {
          const key = `${cat}|${from}>${to}|${mode}`;
          const fam = FAMILIAR.has(pairName(from, to, units)) ? 2 : 0;
          const diff = dist + (units[from] < units[to] ? 1 : 0) + (mode === 'd' ? 2 : 0) - fam;
          INFO[key] = { cat, from, to, mode, diff };
          list.push(key);
        }
      }
      if (cat === 'money') for (const op of ['plus', 'minus']) {
        const key = `money|${op}|x`;
        INFO[key] = { cat, op, mode: 'x', diff: op === 'plus' ? 3 : 4 };
        list.push(key);
      }
      for (const [big, small] of MIX[cat]) for (const mode of ['s', 'b']) {
        const key = `${cat}|${big}+${small}|${mode}`;
        const dist = units[big] - units[small];
        INFO[key] = { cat, big, small, mode, diff: dist + 2 + (mode === 'b' ? 1 : 0) - (FAMILIAR.has(pairName(big, small, units)) ? 1 : 0) };
        list.push(key);
      }
    }
    // leicht vor schwer, gemischt über die Bereiche
    return list.sort((x, y) => INFO[x].diff - INFO[y].diff || mixHash(x) - mixHash(y));
  })();

  const keysOf = cat => cat ? KEYS.filter(k => INFO[k].cat === cat) : KEYS.slice();
  const catOf = key => INFO[key].cat;

  const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pow10 = n => Math.pow(10, n);
  const clean = n => Number(n.toFixed(6));

  // Zahl für die Anzeige. Geld mit Punkt (Fr. 3.50), alles andere mit Komma. Grosse Zahlen mit Hochkomma (12'500)
  // asked = in der Aufgabe: ganze Franken ohne ,00
  function fmt(n, unit, asked) {
    n = clean(n);
    const money = unit === 'Fr.';
    let s = money && !(asked && Number.isInteger(n)) ? n.toFixed(2) : String(n);
    let [int, dec] = s.split('.');
    if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '’');
    return dec ? int + (money ? '.' : ',') + dec : int;
  }
  const decimalChar = unit => unit === 'Fr.' ? '.' : ',';

  // Eine Aufgabe zum Schlüssel erzeugen: { cat, text, unit, answer, shown }
  function make(key, rnd) {
    rnd = rnd || Math.random;
    const info = INFO[key];
    if (!info) throw new Error('unbekannter Schluessel ' + key);
    const units = CATS[info.cat].units;
    const money = info.cat === 'money';
    let value, from, to, text, answer;
    if (info.mode === 'x') {                              // Geld rechnen: Summe oder Rückgeld, in Schritten von 5 Rappen
      if (info.op === 'plus') {
        const a = ri(rnd, 20, 400) * 5, b = ri(rnd, 20, 400) * 5;
        return { key, cat: 'money', text: `${fmt(a / 100, 'Fr.', true)} Fr. + ${fmt(b / 100, 'Fr.', true)} Fr.`, unit: 'Fr.', answer: clean((a + b) / 100), shown: fmt((a + b) / 100, 'Fr.') };
      }
      const pay = [10, 20, 50, 100][ri(rnd, 0, 3)], price = ri(rnd, 5, pay * 20 - 1) * 5;
      return { key, cat: 'money', text: `${pay} Fr. − ${fmt(price / 100, 'Fr.', true)} Fr.`, unit: 'Fr.', answer: clean(pay - price / 100), shown: fmt(pay - price / 100, 'Fr.') };
    }
    if (info.mode === 's' || info.mode === 'b') {
      const e = units[info.big] - units[info.small];
      const v1 = ri(rnd, 1, e >= 3 ? 9 : 20);
      const v2 = money ? ri(rnd, 1, 19) * 5 : ri(rnd, 1, pow10(e) - 1);
      text = `${fmt(v1)} ${info.big} ${fmt(v2)} ${info.small}`;
      const small = v1 * pow10(e) + v2;
      if (info.mode === 's') return { key, cat: info.cat, text, unit: info.small, answer: small, shown: fmt(small, info.small) };
      const big = small / pow10(e);
      return { key, cat: info.cat, text, unit: info.big, answer: clean(big), shown: fmt(big, info.big) };
    }
    from = info.from; to = info.to;
    const e = units[from] - units[to];
    if (e > 0) {                                          // in eine kleinere Einheit
      if (info.mode === 'i') value = ri(rnd, 2, e >= 3 ? 9 : e === 2 ? 40 : 50);
      else {                                              // mit Komma: 2,5 kg → g
        const dd = e >= 2 && rnd() < 0.5 ? 2 : 1;
        let vi;
        do { vi = dd === 1 ? ri(rnd, 11, 99) : ri(rnd, 101, 999); } while (vi % 10 === 0);
        value = vi / pow10(dd);
      }
      answer = clean(value * pow10(e));
    } else {                                              // in eine grössere Einheit
      const n = -e;
      if (info.mode === 'i') {
        const r = ri(rnd, n >= 4 ? 1 : n === 3 ? 1 : 2, n >= 3 ? 9 : n === 2 ? 40 : 60);
        value = r * pow10(n); answer = r;
      } else {                                            // 3600 m → 3,6 km
        const dd = Math.min(n, rnd() < 0.5 ? 2 : 1);
        let r;
        do { r = dd === 1 ? ri(rnd, 11, money ? 300 : 99) / 10 : ri(rnd, 101, money ? 3000 : 999) / 100; } while (Number.isInteger(r));
        value = Math.round(r * pow10(n)); answer = clean(value / pow10(n));
      }
    }
    return { key, cat: info.cat, text: `${fmt(value, from, true)} ${from}`, unit: to, answer, shown: fmt(answer, to) };
  }

  // Tippt jemand "3,6", "3.6" oder " 3,60 "? Liefert die Zahl oder NaN.
  function parse(s) {
    s = String(s).trim().replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  const isRight = (typed, answer) => { const n = parse(typed); return !Number.isNaN(n) && Math.abs(n - answer) < 1e-9 * Math.max(1, Math.abs(answer)); };

  const BAR_SEC = 20;      // Zeit, bis die Münzen auf das Minimum sinken
  const ROUND_LEN = 12;
  const api = { CATS, CAT_ORDER, KEYS, INFO, keysOf, catOf, make, fmt, decimalChar, parse, isRight, BAR_SEC, ROUND_LEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Masse = api;
})(this);
