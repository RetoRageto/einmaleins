// Aufgaben-Erzeuger für die Welten (ausser 1×1). Jede Aufgabe hat eine Zahl als Antwort
// (ganze Zahl oder Dezimalzahl mit Komma). Stufe 1 (leicht) bis 5 (schwer); die Welt wählt die Stufe nach dem Rang.
// bar = Sekunden für den Zeitbalken je Stufe (bei der Einstellung «5 Sekunden» im Elternbereich).
// tw = Gewicht der Zeit (0 bis 1): bei Denkaufgaben zählt das richtige Resultat mehr als das Tempo.
//      Eine richtige Antwort bringt immer (1 − tw) der vollen Münzen und Punkte, den Rest je nach Tempo.
(function (root) {
  'use strict';
  const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const coin = (p = 0.5) => Math.random() < p;
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const n = v => v < 0 ? '−' + (-v) : String(v);                         // echtes Minuszeichen
  const p = v => v < 0 ? '(−' + (-v) + ')' : String(v);                  // negativ in Klammern
  const dec = v => String(Math.round(v * 1000) / 1000).replace('.', ',').replace('-', '−');   // Dezimalzahl mit Komma
  const chf = v => (Math.round(v * 100) / 100).toFixed(2);                // Franken: 7.50
  const fr = (a, b) => `<span class="fr"><i>${a}</i><i>${b}</i></span>`; // Bruch übereinander
  // Glied einer Summe mit Vorzeichen: term(-3,'x') → « − 3x»; first = ohne führendes «+»
  const term = (k, v, first) => {
    if (!k && !first) return '';
    const abs = Math.abs(k), body = v ? (abs === 1 ? v : abs + v) : String(abs);
    return k < 0 ? (first ? '−' : ' − ') + body : (first ? '' : ' + ') + body;
  };
  const kx = (k, v = 'x') => k === 1 ? v : k === -1 ? '−' + v : n(k) + v;
  const step = op => ` <i class="op">| ${op}</i> → `;
  const small = t => `<small>${t}</small>`;
  const long = t => `<span class="long">${t}</span>`;

  // Lösungsweg für px + q = rx + s (p ≠ r)
  function solveSteps(pp, q, r, s) {
    let out = '';
    if (r) { out += step(r > 0 ? '− ' + kx(r) : '+ ' + kx(-r)); pp -= r; out += `${kx(pp)}${term(q, '')} = ${n(s)}`; }
    if (q) { out += step(q > 0 ? '− ' + q : '+ ' + (-q)); s -= q; out += `${kx(pp)} = ${n(s)}`; }
    if (pp !== 1) { out += step(': ' + p(pp)); out += `x = ${n(s / pp)}`; }
    return out;
  }
  const eqAsk = eq => small('Löse nach x auf') + eq + '<small>x = ?</small>';

  // ---------- Teiler: Primzahlen, ggT, kgV (Vorbereitung fürs Kürzen und Gleichnamig machen) ----------
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113];
  const isPrime = v => PRIMES.includes(v);
  function factors(v) { const out = []; for (let d = 2; v > 1; d++) while (v % d === 0) { out.push(d); v /= d; } return out; }
  const pf = v => factors(v).join(' · ');
  const lcm = (a, b) => a * b / gcd(a, b);
  function ggtTask(a, b, hint) {
    const fa = factors(a), fb = factors(b).slice(), common = [];
    fa.forEach(f => { const i = fb.indexOf(f); if (i >= 0) { common.push(f); fb.splice(i, 1); } });
    const g = gcd(a, b);
    return { q: (hint ? small('grösster gemeinsamer Teiler') : '') + `ggT(${a}, ${b}) = ?`, a: g,
      sol: `${a} = ${pf(a)}, ${b} = ${pf(b)} → gemeinsam ${common.length > 1 ? common.join(' · ') + ' = ' + g : g}` };
  }
  function kgvTask(nums, hint) {
    const v = nums.reduce(lcm), big = Math.max(...nums);
    const sol = nums.length === 2 && v / big <= 6
      ? `Vielfache von ${big}: ${Array.from({ length: v / big }, (_, i) => big * (i + 1)).join(', ')} → ${v} ist das erste, das auch durch ${nums.find(x => x !== big) || big} teilbar ist`
      : `${nums.map(x => `${x} = ${pf(x)}`).join(', ')} → jeden Faktor so oft wie nötig: ${pf(v)} = ${v}`;
    return { q: (hint ? small('kleinstes gemeinsames Vielfaches') : '') + `kgV(${nums.join(', ')}) = ?`, a: v, sol };
  }
  function coprimePair(max) { let x, y; do { x = R(1, max); y = R(1, max); } while (x === y || gcd(x, y) !== 1); return [x, y]; }
  // Hochzahlen: 2³ · 3² usw.
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = e => String(e).split('').map(d => SUP[d]).join('');
  const powerList = v => { const f = factors(v), m = []; f.forEach(p => { const x = m.find(z => z[0] === p); if (x) x[1]++; else m.push([p, 1]); }); return m; };
  const pfPow = v => powerList(v).map(([p, e]) => e > 1 ? p + sup(e) : String(p)).join(' · ');
  const divs = v => { const d = []; for (let i = 1; i <= v; i++) if (v % i === 0) d.push(i); return d; };

  // Primfaktorzerlegung mit Potenzen
  function potenzTask(l) {
    if (l === 1) {
      const b = pick([2, 2, 3, 3, 5, 10]), e = b === 2 ? R(2, 5) : b === 10 ? R(2, 4) : R(2, 3);
      return { q: small('Potenz') + `${b}${sup(e)} = ?`, a: b ** e, sol: `${b}${sup(e)} = ${Array(e).fill(b).join(' · ')} = ${b ** e}` };
    }
    if (l === 4) {
      let v; do { v = pick([2, 4, 8, 16]) * pick([1, 3, 9, 27]) * pick([1, 5, 25]) * pick([1, 1, 7]); } while (v > 1200 || powerList(v).length < 2 || !powerList(v).some(([, e]) => e >= 2));
      return { q: `${pfPow(v)} = ?`, a: v, sol: `${pfPow(v)} = ${pf(v)} = ${v}` };
    }
    const lim = l === 2 ? 150 : l === 3 ? 500 : 2500, need = l === 2 ? 2 : 3;
    let v, pl;
    do { v = pick([4, 8, 16, 32]) * pick([1, 3, 9, 27]) * pick([1, 1, 5, 25]) * pick([1, 1, 7]); pl = powerList(v); }
    while (v > lim || pl.length < need - (l === 2 ? 0 : 1) || !pl.some(([, e]) => e >= 2));
    const cand = pl.map((x, i) => i).filter(i => pl[i][1] >= 2), hide = pick(cand);
    // Stufe 5: manchmal die Basis statt der Hochzahl suchen
    const hideBase = l === 5 && pl[hide][0] > 2 && coin(0.4);
    const shown = pl.map(([p, e], i) => i !== hide ? (e > 1 ? p + sup(e) : String(p)) : hideBase ? '?' + sup(e) : `${p}<sup>?</sup>`).join(' · ');
    return { q: small('Primfaktorzerlegung') + `${v} = ${shown}`, a: hideBase ? pl[hide][0] : pl[hide][1], sol: `${v} = ${pf(v)} = ${pfPow(v)}` };
  }

  // Teiler einer Zahl
  function teilerTask(l) {
    const listTask = n => {
      const d = divs(n), i = R(1, d.length - 2);
      return { q: long(`Teiler von ${n}: ${d.map((x, j) => j === i ? '?' : x).join(', ')}`), a: d[i], sol: `${n} = ${d[i]} · ${n / d[i]}; alle Teiler: ${d.join(', ')}` };
    };
    const countTask = n => {
      const d = divs(n), pl = powerList(n);
      const how = pl.length > 1 ? ` (mit Potenzen: ${pfPow(n)} → ${pl.map(([, e]) => `(${e}+1)`).join(' · ')} = ${d.length})` : '';
      return { q: `Wie viele Teiler hat ${n}?`, a: d.length, sol: `${d.join(', ')}${how}` };
    };
    if (l === 1) return listTask(pick([12, 16, 18, 20, 24, 28, 30, 36]));
    if (l === 2) return coin(0.5) ? listTask(pick([32, 40, 42, 44, 45, 48, 50])) : countTask(pick([8, 10, 12, 15, 16, 18, 20, 21, 24, 28, 30, 36, 40]));
    if (l === 3) return coin(0.4) ? listTask(pick([60, 63, 64, 72, 75, 80, 84, 90, 96, 100])) : countTask(pick([30, 36, 42, 44, 45, 48, 50, 54, 56, 60, 64, 72]));
    if (l === 4) {
      if (coin(0.5)) return countTask(pick([60, 64, 72, 80, 84, 90, 96, 100, 108, 112]));
      const v = pick([91, 119, 133, 143, 161, 187, 209, 221, 247, 253]), f = factors(v);
      return { q: long(`Grösster Teiler von ${v}, der kleiner ist als ${v}?`), a: v / f[0], sol: `${v} = ${f.join(' · ')} → ${v} : ${f[0]} = ${v / f[0]}` };
    }
    return countTask(pick([96, 100, 108, 120, 126, 144, 150, 168, 180, 196, 200, 210]));
  }

  function teiler(l) {
    const k = R(1, 5);
    if (k === 4) return potenzTask(l);
    if (k === 5) return teilerTask(l);
    if (l === 1) {
      if (k === 1) { const [x, y] = coprimePair(5), m = R(2, 6); return ggtTask(m * x, m * y, true); }
      if (k === 2) return kgvTask(pick([[2, 3], [2, 5], [3, 4], [2, 6], [3, 5], [4, 6], [4, 5], [3, 6], [2, 7]]), true);
      const s = R(2, 30), nx = PRIMES.find(q => q > s);
      return { q: `Nächste Primzahl nach ${s}?`, a: nx, sol: `${nx} ist nur durch 1 und ${nx} teilbar${nx - s > 1 ? `; ${Array.from({ length: nx - s - 1 }, (_, i) => s + 1 + i).join(', ')} nicht` : ''}` };
    }
    if (l === 2) {
      if (k === 1) { const [x, y] = coprimePair(6), m = R(3, 12); return ggtTask(m * x, m * y, true); }
      if (k === 2) return kgvTask(pick([[4, 6], [6, 8], [6, 9], [4, 10], [8, 12], [6, 10], [9, 12], [10, 15], [3, 8], [5, 6]]), true);
      const v = pick([25, 35, 49, 55, 65, 77, 85, 91, 95]), sp = factors(v)[0];
      return { q: `Kleinster Primfaktor von ${v}?`, a: sp, sol: `${v} ist nicht durch 2 und 3 teilbar${sp > 5 ? ' und nicht durch 5' : ''}: ${v} = ${sp} · ${v / sp}` };
    }
    if (l === 3) {
      if (k === 1) { const [x, y] = coprimePair(8), m = R(6, 18); return ggtTask(m * x, m * y); }
      if (k === 2) return kgvTask(pick([[12, 18], [8, 14], [10, 12], [15, 20], [12, 16], [14, 21], [16, 24], [9, 15], [8, 20]]));
      let v, f; do { f = Array.from({ length: R(3, 4) }, () => pick([2, 2, 3, 3, 5, 7])).sort((a, b) => a - b); v = f.reduce((a, b) => a * b); } while (v > 300);
      const hide = R(0, f.length - 1), shown = f.map((x, i) => i === hide ? '?' : x).join(' · ');
      return { q: small('Primfaktoren') + `${v} = ${shown}`, a: f[hide], sol: `${v} = ${f.join(' · ')}` };
    }
    if (l === 4) {
      if (k === 1) { const [x, y] = coprimePair(9), m = R(8, 25); return ggtTask(m * x, m * y); }
      if (k === 2) return kgvTask(pick([[18, 24], [14, 35], [12, 30], [20, 28], [15, 25], [16, 36], [21, 28], [24, 40]]));
      const big = pick([11, 13, 17, 19, 23]), v = big * pick([2, 3, 4, 5, 6, 9, 10]);
      return { q: `Grösster Primfaktor von ${v}?`, a: big, sol: `${v} = ${pf(v)}` };
    }
    if (k === 1) { const [x, y] = coprimePair(12), m = R(9, 30); return ggtTask(m * x, m * y); }
    if (k === 2) return kgvTask(pick([[4, 6, 9], [6, 8, 12], [3, 4, 10], [6, 10, 15], [4, 9, 12], [8, 12, 18], [5, 6, 8]]));
    const lo = pick([20, 30, 40, 50, 60, 70, 80, 90]), cnt = PRIMES.filter(q => q > lo && q < lo + 20);
    return { q: long(`Wie viele Primzahlen liegen zwischen ${lo} und ${lo + 20}?`), a: cnt.length, sol: cnt.join(', ') };
  }

  // ---------- Teiler, Brüche, Dezimalzahlen, Prozente ----------
  // Anteil Teiler-Aufgaben je Stufe (Rest: Brüche/Prozente)
  const TEILER_SHARE = [0, 0.5, 0.45, 0.35, 0.25, 0.2];
  const BRUECHE = {
    name: 'Teiler, Brüche & Prozente', tw: 0.5, bar: [0, 15, 20, 25, 30, 35],
    make(l) { return coin(TEILER_SHARE[l]) ? teiler(l) : BRUECHE.frac(l); },
    frac(l) {
      if (l === 1) {
        if (coin()) { const d = pick([2, 3, 4, 5, 10]), N = d * R(2, 12); return { q: `${fr(1, d)} von ${N}`, a: N / d, sol: `${N} : ${d} = ${N / d}` }; }
        const v = pick([0.5, 0.25, 0.75, 0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 0.05]);
        return { q: `${dec(v)} = ? %`, a: Math.round(v * 100), sol: `${dec(v)} = ${Math.round(v * 100)} Hundertstel = ${Math.round(v * 100)} %` };
      }
      if (l === 2) {
        const k = R(1, 3);
        if (k === 1) { const d = pick([2, 4, 5, 10, 20, 25, 50]), a = R(1, d - 1), pc = a * 100 / d; return { q: `${fr(a, d)} = ? %`, a: pc, sol: `${fr(a, d)} = ${fr(pc, 100)} = ${pc} %` }; }
        if (k === 2) { const pc = 5 * R(1, 19); return { q: `${pc} % = ?` + small('als Dezimalzahl'), a: pc / 100, sol: `${pc} % = ${fr(pc, 100)} = ${dec(pc / 100)}` }; }
        const d = pick([3, 4, 5, 6, 8, 10]), a = R(2, d - 1), N = d * R(2, 10);
        return { q: `${fr(a, d)} von ${N}`, a: a * N / d, sol: `${N} : ${d} = ${N / d}, mal ${a} = ${a * N / d}` };
      }
      if (l === 3) {
        if (coin()) {
          const d = pick([4, 5, 8, 20, 25]), a = R(1, d - 1);
          return { q: `${fr(a, d)} = ?` + small('als Dezimalzahl'), a: a / d, sol: `${a} : ${d} = ${dec(a / d)}` };
        }
        let q, a; do { q = R(2, 9); a = R(1, q - 1); } while (gcd(a, q) !== 1);
        const k = R(2, 6);
        return { q: small('Kürzen') + `${fr(a * k, q * k)} = ${fr('?', q)}`, a, sol: `Zähler und Nenner durch ${k}: ${fr(a * k, q * k)} = ${fr(a, q)}` };
      }
      if (l === 4) {
        if (coin()) {
          const q = pick([4, 6, 8, 10, 12]), ds = [2, 3, 4, 5, 6].filter(d => q % d === 0 && d < q);
          const d1 = pick(ds.concat([q])), d2 = pick(ds.concat([q])), a1 = R(1, d1 - 1), a2 = R(1, d2 - 1);
          const num = a1 * q / d1 + a2 * q / d2;
          return { q: `${fr(a1, d1)} + ${fr(a2, d2)} = ${fr('?', q)}`, a: num, sol: `${fr(a1, d1)} = ${fr(a1 * q / d1, q)}, ${fr(a2, d2)} = ${fr(a2 * q / d2, q)}, zusammen ${fr(num, q)}` };
        }
        const d = pick([3, 4, 5, 6, 8, 12]), a = R(2, d - 1), N = d * R(5, 15);
        return { q: `${fr(a, d)} von ${N}`, a: a * N / d, sol: `${N} : ${d} = ${N / d}, mal ${a} = ${a * N / d}` };
      }
      if (coin()) {
        const [d1, d2] = pick([[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [4, 10], [6, 8]]), q = d1 * d2 / gcd(d1, d2);
        const a1 = R(1, d1 - 1), a2 = R(1, d2 - 1), plus = coin(0.6);
        const num = plus ? a1 * q / d1 + a2 * q / d2 : a1 * q / d1 - a2 * q / d2;
        if (num <= 0) return BRUECHE.frac(5);
        return { q: `${fr(a1, d1)} ${plus ? '+' : '−'} ${fr(a2, d2)} = ${fr('?', q)}`, a: num, sol: `Gleichnamig machen: ${fr(a1 * q / d1, q)} ${plus ? '+' : '−'} ${fr(a2 * q / d2, q)} = ${fr(num, q)}` };
      }
      const B = pick([20, 25, 40, 50, 60, 80, 120, 200]), pc = pick([5, 10, 15, 20, 25, 30, 40, 45, 60, 75].filter(x => B * x % 100 === 0)), A = B * pc / 100;
      return { q: long(`Wie viel Prozent sind ${A} von ${B}?`), a: pc, sol: `${A} : ${B} = ${dec(A / B)} = ${pc} %` };
    }
  };

  // ---------- Negative Zahlen ----------
  const NEGATIV = {
    name: 'Negative Zahlen', tw: 0.7, bar: [0, 6, 7, 8, 9, 16],
    make(l) {
      if (l === 1) {
        if (coin()) { const a = -R(1, 15), b = R(1, 20); return { q: `${n(a)} + ${b}`, a: a + b, sol: `${n(a)} + ${b} = ${n(a + b)}` }; }
        const a = R(1, 15), b = R(a + 1, a + 15); return { q: `${a} − ${b}`, a: a - b, sol: `${a} − ${b} = ${n(a - b)}` };
      }
      if (l === 2) {
        const k = R(1, 3), a = R(-15, 15) || 3, b = R(1, 15);
        if (k === 1) return { q: `${n(a)} − (−${b})`, a: a + b, sol: `Minus minus wird plus: ${n(a)} + ${b} = ${n(a + b)}` };
        if (k === 2) return { q: `${n(a)} + (−${b})`, a: a - b, sol: `Plus minus wird minus: ${n(a)} − ${b} = ${n(a - b)}` };
        const c = -R(1, 15); return { q: `${n(c)} − ${b}`, a: c - b, sol: `${n(c)} − ${b} = ${n(c - b)}` };
      }
      if (l === 3) {
        const a = R(2, 12), b = R(2, 12), k = R(1, 3);
        if (k === 1) return { q: `(−${a}) · ${b}`, a: -a * b, sol: `minus mal plus = minus: −${a * b}` };
        if (k === 2) return { q: `(−${a}) · (−${b})`, a: a * b, sol: `minus mal minus = plus: ${a * b}` };
        return { q: `${a} · (−${b})`, a: -a * b, sol: `plus mal minus = minus: −${a * b}` };
      }
      if (l === 4) {
        const b = R(2, 12), x = R(2, 12), k = R(1, 3);
        if (k === 1) return { q: `−${b * x} : ${b}`, a: -x, sol: `minus durch plus = minus: −${x}` };
        if (k === 2) return { q: `${b * x} : (−${b})`, a: -x, sol: `plus durch minus = minus: −${x}` };
        return { q: `(−${b * x}) : (−${b})`, a: x, sol: `minus durch minus = plus: ${x}` };
      }
      const k = R(1, 4);
      if (k === 1) { const a = R(2, 9), b = R(2, 9), c = R(1, 30); return { q: `−${a} · ${b} + ${c}`, a: -a * b + c, sol: `Punkt vor Strich: −${a * b} + ${c} = ${n(-a * b + c)}` }; }
      if (k === 2) { const a = R(2, 9), b = R(2, 9), c = R(1, 40); return { q: `(−${a}) · (−${b}) − ${c}`, a: a * b - c, sol: `${a * b} − ${c} = ${n(a * b - c)}` }; }
      if (k === 3) { const b = R(2, 9), x = R(2, 9), c = R(1, 12); return { q: `−${b * x} : ${b} − (−${c})`, a: -x + c, sol: `−${x} + ${c} = ${n(-x + c)}` }; }
      const a = -R(2, 12), b = R(1, 9), c = R(2, 6); return { q: `(${n(a)} + ${b}) · (−${c})`, a: (a + b) * -c, sol: `Klammer zuerst: ${n(a + b)} · (−${c}) = ${n((a + b) * -c)}` };
    }
  };

  // ---------- Rechenregeln ----------
  const sq = (b, e) => `${b}<sup>${e}</sup>`;
  const REGELN = {
    name: 'Rechenregeln', tw: 0.6, bar: [0, 15, 20, 15, 25, 30],
    make(l) {
      if (l === 1) {
        const a = R(2, 30), b = R(2, 9), c = R(2, 9);
        if (coin(0.4) && a > b * c) return { q: `${a} − ${b} · ${c}`, a: a - b * c, sol: `Punkt vor Strich: ${a} − ${b * c} = ${a - b * c}` };
        if (coin()) { const d = R(2, 9), e = R(2, 9); return { q: `${b} · ${c} + ${d} · ${e}`, a: b * c + d * e, sol: `${b * c} + ${d * e} = ${b * c + d * e}` }; }
        return { q: `${a} + ${b} · ${c}`, a: a + b * c, sol: `Punkt vor Strich: ${a} + ${b * c} = ${a + b * c}` };
      }
      if (l === 2) {
        const k = R(1, 4), a = R(2, 15), b = R(2, 15), c = R(2, 9);
        if (k === 1) return { q: `(${a} + ${b}) · ${c}`, a: (a + b) * c, sol: `Klammer zuerst: ${a + b} · ${c} = ${(a + b) * c}` };
        if (k === 2) { const hi = Math.max(a, b) + c; return { q: `${c} · (${hi} − ${a})`, a: c * (hi - a), sol: `${c} · ${hi - a} = ${c * (hi - a)}` }; }
        if (k === 3) { const x = R(20, 60), y = R(5, 19), z = R(1, y - 1); return { q: `${x} − (${y} − ${z})`, a: x - (y - z), sol: `${x} − ${y - z} = ${x - (y - z)}` }; }
        const s = c * R(2, 9), u = R(1, s - 1); return { q: `(${u} + ${s - u}) : ${c}`, a: s / c, sol: `${s} : ${c} = ${s / c}` };
      }
      if (l === 3) {
        const k = R(1, 5);
        if (k === 1) { const a = R(2, 15); return { q: sq(a, 2), a: a * a, sol: `${a} · ${a} = ${a * a}` }; }
        if (k === 2) { const e = R(2, 7); return { q: sq(2, e), a: 2 ** e, sol: `${Array(e).fill(2).join(' · ')} = ${2 ** e}` }; }
        if (k === 3) { const a = R(2, 5); return { q: sq(a, 3), a: a ** 3, sol: `${a} · ${a} · ${a} = ${a ** 3}` }; }
        if (k === 4) { const e = R(2, 4); return { q: sq(10, e), a: 10 ** e, sol: `1 mit ${e} Nullen: ${10 ** e}` }; }
        const a = R(2, 9), b = R(2, 9); return { q: `${sq(a, 2)} + ${sq(b, 2)}`, a: a * a + b * b, sol: `${a * a} + ${b * b} = ${a * a + b * b}` };
      }
      if (l === 4) {
        const k = R(1, 3);
        if (k === 1) { const a = R(2, 5), b = R(2, 6), c = R(1, a * b * b - 1); return { q: `${a} · ${sq(b, 2)} − ${c}`, a: a * b * b - c, sol: `Potenz zuerst: ${a} · ${b * b} − ${c} = ${a * b * b} − ${c} = ${a * b * b - c}` }; }
        if (k === 2) { const c = R(2, 5), d = c * R(1, 3), b = R(1, 10), a = b + d; return { q: `(${a} − ${b})${'<sup>2</sup>'} : ${c}`, a: d * d / c, sol: `Klammer: ${d}, Potenz: ${d * d}, ${d * d} : ${c} = ${d * d / c}` }; }
        const a = R(4, 12), b = R(2, 6), c = R(2, 6); return { q: `${sq(a, 2)} − ${b} · ${c}`, a: a * a - b * c, sol: `${a * a} − ${b * c} = ${n(a * a - b * c)}` };
      }
      const k = R(1, 3);
      if (k === 1) { const a = R(2, 9), b = R(2, 9), c = R(2, 9); return { q: `(−${a})<sup>2</sup> − ${b} · ${c}`, a: a * a - b * c, sol: `(−${a})² = ${a * a} (minus mal minus), ${a * a} − ${b * c} = ${n(a * a - b * c)}` }; }
      if (k === 2) { const a = R(2, 9), b = R(1, 50); return { q: `−${sq(a, 2)} + ${b}`, a: -a * a + b, sol: `Nur ${a} wird quadriert: −${a * a} + ${b} = ${n(-a * a + b)}` }; }
      const d = R(2, 6), x = R(2, 8), e = R(2, 6), g = R(2, 6);
      return { q: `${d * x} : (−${d}) + ${e} · ${g}`, a: -x + e * g, sol: `−${x} + ${e * g} = ${n(-x + e * g)}` };
    }
  };

  // ---------- Variablen I: Einsetzen ----------
  const VAR1 = {
    name: 'Variablen: Einsetzen', tw: 0.4, bar: [0, 20, 25, 30, 30, 40],
    make(l) {
      if (l === 1) { const x = R(2, 9), a = R(2, 9), b = R(1, 15), v = a * x + b; return { q: small(`x = ${x}`) + `${a}x + ${b}`, a: v, sol: `${a} · ${x} + ${b} = ${a * x} + ${b} = ${v}` }; }
      if (l === 2) {
        const x = R(3, 12), b = R(1, x - 1), a = R(2, 6);
        if (coin()) { const plus = coin(), inner = plus ? x + b : x - b; return { q: small(`x = ${x}`) + `${a} · (x ${plus ? '+' : '−'} ${b})`, a: a * inner, sol: `${a} · (${x} ${plus ? '+' : '−'} ${b}) = ${a} · ${inner} = ${a * inner}` }; }
        const c = a * x + R(1, 20), v = c - a * x; return { q: small(`x = ${x}`) + `${c} − ${a}x`, a: v, sol: `${c} − ${a} · ${x} = ${c} − ${a * x} = ${v}` };
      }
      if (l === 3) {
        const a = R(2, 9), b = R(2, 9), f = R(1, 4);
        let q, v, sol;
        if (f === 1) { const s = R(2, 5), t = R(2, 5); v = s * a + t * b; q = `${s}a + ${t}b`; sol = `${s} · ${a} + ${t} · ${b} = ${s * a} + ${t * b} = ${v}`; }
        else if (f === 2) { v = a * b - a; q = 'a · b − a'; sol = `${a} · ${b} − ${a} = ${a * b} − ${a} = ${v}`; }
        else if (f === 3) { const s = R(2, 4); v = s * a - 2 * b; q = `${s}a − 2b`; sol = `${s} · ${a} − 2 · ${b} = ${s * a} − ${2 * b} = ${n(v)}`; }
        else { v = a * a + b; q = 'a<sup>2</sup> + b'; sol = `${a} · ${a} + ${b} = ${a * a} + ${b} = ${v}`; }
        return { q: small(`a = ${a}, b = ${b}`) + q, a: v, sol };
      }
      if (l === 4) {
        if (coin()) { const x = -R(1, 6), a = R(2, 7), b = R(-10, 20), v = a * x + b; return { q: small(`x = ${n(x)}`) + `${a}x${term(b, '')}`, a: v, sol: `${a} · ${p(x)}${term(b, '')} = ${n(a * x)}${term(b, '')} = ${n(v)}` }; }
        const x = R(2, 9), b = R(1, 6), v = x * x - b * x; return { q: small(`x = ${x}`) + `x<sup>2</sup> − ${kx(b)}`, a: v, sol: `${x} · ${x} − ${b} · ${x} = ${x * x} − ${b * x} = ${n(v)}` };
      }
      if (coin()) { const a = -R(1, 5), b = R(2, 7), v = 3 * a - 2 * b + a * b; return { q: small(`a = ${n(a)}, b = ${b}`) + '3a − 2b + a · b', a: v, sol: `3 · ${p(a)} − 2 · ${b} + ${p(a)} · ${b} = ${n(3 * a)} − ${2 * b} ${a * b < 0 ? '−' : '+'} ${Math.abs(a * b)} = ${n(v)}` }; }
      const x = -R(1, 6), c = R(1, 5), v = x * x + 2 * x - c; return { q: small(`x = ${n(x)}`) + `x<sup>2</sup> + 2x − ${c}`, a: v, sol: `${p(x)}² + 2 · ${p(x)} − ${c} = ${x * x} − ${-2 * x} − ${c} = ${n(v)}` };
    }
  };

  // ---------- Variablen II: Terme vereinfachen ----------
  const VAR2 = {
    name: 'Terme vereinfachen', tw: 0.4, bar: [0, 20, 25, 25, 30, 40],
    make(l) {
      if (l === 1) {
        const v = pick(['x', 'a', 'y']), k = [R(2, 9), R(2, 9), R(-6, 6) || 1];
        if (k[0] + k[1] + k[2] <= 0) k[2] = Math.abs(k[2]);
        const sum = k[0] + k[1] + k[2];
        return { q: small('Zusammenfassen') + `${term(k[0], v, true)}${term(k[1], v)}${term(k[2], v)} = ▢${v}`, a: sum, sol: `${k[0]} + ${p(k[1])} + ${p(k[2])} = ${sum}, also ${sum}${v}` };
      }
      if (l === 2) {
        const k1 = R(2, 8), k2 = R(-5, 7) || 2, c1 = R(3, 15), c2 = -R(1, c1 - 1), x = k1 + k2, c = c1 + c2;
        return { q: small('Zusammenfassen') + `${k1}x + ${c1}${term(k2, 'x')}${term(c2, '')} = ${kx(x)} + ▢`, a: c, sol: `Zahlen: ${c1} − ${-c2} = ${c}, also ${kx(x)} + ${c}` };
      }
      if (l === 3) {
        const a = R(2, 9) * (coin(0.3) ? -1 : 1), b = R(2, 9), minus = coin(0.4), c = a * (minus ? -b : b);
        return { q: small('Ausmultiplizieren') + `${p(a)}(x ${minus ? '−' : '+'} ${b}) = ${kx(a)} ${c < 0 ? '−' : '+'} ▢`, a: Math.abs(c), sol: `${p(a)} · ${minus ? '(−' + b + ')' : b} = ${n(c)}, also ${kx(a)}${term(c, '')}` };
      }
      if (l === 4) {
        const g = R(2, 6), u = R(2, 5), w = R(1, 9) * (coin(0.35) ? -1 : 1);
        if (gcd(u, Math.abs(w)) !== 1) return VAR2.make(4);
        if (coin()) return { q: small('Ausklammern') + `${kx(g * u)}${term(g * w, '')} = ${g}(${kx(u)} ${w < 0 ? '−' : '+'} ▢)`, a: Math.abs(w), sol: `${g * Math.abs(w)} : ${g} = ${Math.abs(w)}, also ${g}(${kx(u)}${term(w, '')})` };
        return { q: small('Ausklammern') + `${kx(g * u, 'a')}${term(g * w, '')} = ▢(${kx(u, 'a')}${term(w, '')})`, a: g, sol: `Gemeinsamer Faktor von ${g * u} und ${g * Math.abs(w)}: ${g}` };
      }
      if (coin()) {
        const a1 = R(2, 7), b1 = R(1, 6), a2 = -R(1, a1 - 1), b2 = R(1, 6);
        return { q: small('Zusammenfassen') + `${a1}a + ${kx(b1, 'b')}${term(a2, 'a')}${term(b2, 'b')} = ▢a + ${kx(b1 + b2, 'b')}`, a: a1 + a2, sol: `a: ${a1} − ${-a2} = ${a1 + a2}, b: ${b1} + ${b2} = ${b1 + b2}` };
      }
      const a = R(2, 5), b = R(1, 6), c = R(2, 5), d = R(1, 6), k = a * b - c * d;
      if (!k) return VAR2.make(5);
      return { q: small('Vereinfachen') + `${a}(x + ${b}) + ${c}(x − ${d}) = ${a + c}x ${k < 0 ? '−' : '+'} ▢`, a: Math.abs(k), sol: `${a}x + ${a * b} + ${c}x − ${c * d} = ${a + c}x${term(k, '')}` };
    }
  };

  // ---------- Gleichungen I ----------
  const GL1 = {
    name: 'Gleichungen I', tw: 0.3, bar: [0, 15, 20, 30, 35, 40],
    make(l) {
      if (l === 1) {
        const x = R(2, 20), a = R(1, 15);
        if (coin() || a >= x) return { q: eqAsk(`x + ${a} = ${x + a}`), a: x, sol: `x + ${a} = ${x + a}${step('− ' + a)}x = ${x}` };
        return { q: eqAsk(`x − ${a} = ${x - a}`), a: x, sol: `x − ${a} = ${x - a}${step('+ ' + a)}x = ${x}` };
      }
      if (l === 2) {
        const a = R(2, 9), x = R(2, 12);
        if (coin(0.6)) return { q: eqAsk(`${a}x = ${a * x}`), a: x, sol: `${a}x = ${a * x}${step(': ' + a)}x = ${x}` };
        return { q: eqAsk(`x : ${a} = ${x}`), a: a * x, sol: `x : ${a} = ${x}${step('· ' + a)}x = ${a * x}` };
      }
      if (l === 3) {
        const a = R(2, 9), x = R(1, 12);
        if (coin(0.6)) { const b = R(1, 20), c = a * x + b; return { q: eqAsk(`${a}x + ${b} = ${c}`), a: x, sol: `${a}x + ${b} = ${c}${solveSteps(a, b, 0, c)}` }; }
        const b = R(1, a * x - 1 || 1), c = a * x - b; return { q: eqAsk(`${a}x − ${b} = ${c}`), a: x, sol: `${a}x − ${b} = ${c}${solveSteps(a, -b, 0, c)}` };
      }
      if (l === 4) {
        if (coin()) { const a = R(2, 6), y = R(2, 12), b = R(1, 15); return { q: eqAsk(`x : ${a} + ${b} = ${y + b}`), a: a * y, sol: `x : ${a} + ${b} = ${y + b}${step('− ' + b)}x : ${a} = ${y}${step('· ' + a)}x = ${a * y}` }; }
        const a = R(11, 25), x = R(3, 15), b = R(10, 60), c = a * x + b; return { q: eqAsk(`${a}x + ${b} = ${c}`), a: x, sol: `${a}x + ${b} = ${c}${solveSteps(a, b, 0, c)}` };
      }
      if (coin()) { const a = R(2, 7), x = -R(1, 8), b = R(5, 30), c = a * x + b; return { q: eqAsk(`${a}x + ${b} = ${n(c)}`), a: x, sol: `${a}x + ${b} = ${n(c)}${solveSteps(a, b, 0, c)}` }; }
      const a = R(2, 6), x = R(1, 9), c0 = R(a * x + 1, a * x + 30), c = c0 - a * x;
      return { q: eqAsk(`${c0} − ${a}x = ${c}`), a: x, sol: `${c0} − ${a}x = ${c}${step('− ' + c0)}−${a}x = ${n(c - c0)}${step(': (−' + a + ')')}x = ${x}` };
    }
  };

  // ---------- Gleichungen II ----------
  // px + q = rx + s mit ganzzahliger Lösung x
  function bothSides(xs, qs) {
    const r = R(1, 6), pp = r + R(1, 5), x = pick(xs), q = pick(qs), s = pp * x + q - r * x;
    return { pp, q, r, s, x };
  }
  const GL2 = {
    name: 'Gleichungen II', tw: 0.25, bar: [0, 40, 45, 40, 55, 70],
    make(l) {
      if (l === 1 || l === 2) {
        const E = l === 1 ? bothSides([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15]) : bothSides([-8, -6, -5, -4, -3, -2, -1, 2, 3, 5, 7, 9, 11], [-15, -12, -9, -7, -4, -2, 3, 6, 10, 14, 20]);
        const eq = `${kx(E.pp)}${term(E.q, '')} = ${kx(E.r)}${term(E.s, '')}`;
        if (E.s === 0 && l === 1) return GL2.make(1);
        return { q: eqAsk(eq), a: E.x, sol: `${eq}${solveSteps(E.pp, E.q, E.r, E.s)}` };
      }
      if (l === 3) {
        const a = R(2, 9), x = R(1, 12), b = R(1, 9) * (coin(0.3) ? -1 : 1), c = a * (x + b);
        return { q: eqAsk(`${a}(x${term(b, '')}) = ${n(c)}`), a: x, sol: `${a}(x${term(b, '')}) = ${n(c)}${step(': ' + a)}x${term(b, '')} = ${n(c / a)}${step(b > 0 ? '− ' + b : '+ ' + (-b))}x = ${x}` };
      }
      // Stufe 4 und 5: Klammern auf beiden Seiten → ausmultiplizieren, dann wie oben
      for (let t = 0; t < 50; t++) {
        const a = R(2, 6), b = R(1, 6) * (coin() ? 1 : -1), c = l === 4 ? 1 : R(2, 4), d = R(1, 6) * (coin() ? 1 : -1);
        const e = l === 5 ? R(1, 9) * (coin() ? 1 : -1) : 0, x = R(-6, 12);
        if (a === c) continue;
        // a(x + b) + e = c(x + d) + f  →  f so wählen, dass x passt
        const f = a * (x + b) + e - c * (x + d);
        const left = `${a}(x${term(b, '')})${term(e, '')}`, right = c === 1 ? `x${term(d + f, '')}` : `${c}(x${term(d, '')})${term(f, '')}`;
        const pp = a, q = a * b + e, r = c, s = c * d + f;
        if (pp <= r) continue;
        const expanded = `${kx(pp)}${term(q, '')} = ${kx(r)}${term(s, '')}`;
        return { q: eqAsk(`${left} = ${right}`), a: x, sol: `Ausmultiplizieren: ${expanded}${solveSteps(pp, q, r, s)}` };
      }
      return GL2.make(2);
    }
  };

  // ---------- Prozent, Dreisatz, Textaufgaben ----------
  const DINGE = [['kg Äpfel', 'kosten'], ['Liter Benzin', 'kosten'], ['Hefte', 'kosten'], ['Kinotickets', 'kosten'], ['Stunden Arbeit', 'bringen']];
  const PROZENT = {
    name: 'Prozent, Dreisatz & Text', tw: 0.25, bar: [0, 15, 25, 40, 45, 70],
    make(l) {
      if (l === 1) {
        const pc = pick([10, 20, 25, 50, 5, 1]), B = pick([20, 40, 60, 80, 100, 120, 200, 300, 400, 500, 1000].filter(b => b * pc % 100 === 0));
        return { q: `${pc} % von ${B}`, a: B * pc / 100, sol: `${pc} % = ${fr(pc, 100)}, ${B} · ${pc} : 100 = ${B * pc / 100}` };
      }
      if (l === 2) {
        if (coin()) { const pc = pick([15, 30, 40, 60, 75, 35, 12]), B = pick([40, 60, 80, 120, 200, 240, 300, 500].filter(b => b * pc % 100 === 0)); return { q: `${pc} % von ${B}`, a: B * pc / 100, sol: `1 % = ${dec(B / 100)}, mal ${pc} = ${B * pc / 100}` }; }
        const B = pick([20, 25, 40, 48, 50, 60, 80]), pc = pick([10, 20, 25, 50, 75].filter(x => B * x % 100 === 0)), A = B * pc / 100;
        return { q: long(`Wie viel Prozent sind ${A} von ${B}?`), a: pc, sol: `${A} : ${B} = ${dec(A / B)} = ${pc} %` };
      }
      if (l === 3) {
        const [ding, verb] = pick(DINGE), u = pick([1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7.5, 12]), n1 = R(2, 6);
        let n2; do { n2 = R(2, 9); } while (n2 === n1);
        return { q: long(`${n1} ${ding} ${verb} ${chf(n1 * u)} Fr. Wie viel ${verb} ${n2} ${ding}?`) + small('in Franken'), a: n2 * u,
                 sol: `${n1} → ${chf(n1 * u)}, 1 → ${chf(u)}, ${n2} → ${chf(n2 * u)}` };
      }
      if (l === 4) {
        const k = R(1, 3);
        if (k === 1) { const pc = pick([10, 20, 25, 40, 50]), G = pick([80, 120, 150, 180, 200, 240, 300, 400].filter(g => g * pc % 100 === 0)), A = G * pc / 100;
          return { q: long(`${pc} % sind ${A}. Wie viel sind 100 %?`), a: G, sol: `${A} : ${pc} = ${dec(A / pc)} (1 %), mal 100 = ${G}` }; }
        const pc = pick([10, 15, 20, 25, 30, 40]), P = pick([40, 60, 80, 120, 200, 240, 300, 400, 500].filter(x => x * pc % 100 === 0));
        if (k === 2) return { q: long(`Ein Velo kostet ${P} Fr. Es gibt ${pc} % Rabatt. Wie viel kostet es jetzt?`), a: P - P * pc / 100, sol: `${pc} % von ${P} = ${P * pc / 100}, ${P} − ${P * pc / 100} = ${P - P * pc / 100}` };
        return { q: long(`Ein Preis von ${P} Fr. steigt um ${pc} %. Wie hoch ist der neue Preis?`), a: P + P * pc / 100, sol: `${pc} % von ${P} = ${P * pc / 100}, ${P} + ${P * pc / 100} = ${P + P * pc / 100}` };
      }
      const k = R(1, 4);
      if (k === 1) { const x = R(2, 15), a = R(2, 9), b = R(1, 20);
        return { q: long(`Ich denke mir eine Zahl, multipliziere sie mit ${a} und addiere ${b}. Ich erhalte ${a * x + b}. Welche Zahl?`), a: x, sol: `${a}x + ${b} = ${a * x + b}${solveSteps(a, b, 0, a * x + b)}` }; }
      if (k === 2) { const t = R(6, 16), d = R(2, 6);
        return { q: long(`Lea ist ${d} Jahre älter als Tim. Zusammen sind sie ${2 * t + d} Jahre alt. Wie alt ist Tim?`), a: t, sol: `x + (x + ${d}) = ${2 * t + d}${step('− ' + d)}2x = ${2 * t}${step(': 2')}x = ${t}` }; }
      if (k === 3) { const b = R(3, 15);
        return { q: long(`Ein Rechteck ist doppelt so lang wie breit. Der Umfang ist ${6 * b} cm. Wie breit ist es (in cm)?`), a: b, sol: `2 · (x + 2x) = ${6 * b}${step(': 6')}x = ${b}` }; }
      const s = R(5, 40);
      return { q: long(`Drei aufeinanderfolgende Zahlen ergeben zusammen ${3 * s + 3}. Wie heisst die kleinste?`), a: s, sol: `x + (x + 1) + (x + 2) = ${3 * s + 3}${step('− 3')}3x = ${3 * s}${step(': 3')}x = ${s}` };
    }
  };

  const THEMEN = { brueche: BRUECHE, negativ: NEGATIV, regeln: REGELN, variablen: VAR1, terme: VAR2, gleichungen: GL1, gleichungen2: GL2, prozent: PROZENT };

  // Eine Runde: count Aufgaben, Stufen aus levels (Liste, aus der zufällig gezogen wird)
  function round(thema, count, levels, barFactor) {
    const T = THEMEN[thema], out = [], seen = new Set();
    for (let i = 0; out.length < count && i < count * 10; i++) {
      const lvl = pick(levels), t = T.make(lvl), key = thema + lvl + ':' + t.q.replace(/<[^>]+>/g, '');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ key, q: t.q, a: Math.round(t.a * 1000) / 1000, lvl, tw: T.tw, bar: Math.round(T.bar[lvl] * barFactor), solution: t.sol });
    }
    return out;
  }

  const NAMES = { einmaleins: '1×1' };
  Object.entries(THEMEN).forEach(([k, t]) => { NAMES[k] = t.name; });
  root.Aufgaben = { THEMEN, round, NAMES };
})(this);
