// Wohnungen (Grundrisse) als Daten. Daraus entstehen automatisch: Zimmer, Karte im Haus-Tab, Wände, Türen und der Wechsel zwischen Zimmern.
//
// NEUE WOHNUNG HINZUFÜGEN
//   1. Unten in HOUSES ein neues Objekt anfügen (am einfachsten das bestehende kopieren).
//   2. Alle Masse sind Felder (1 Feld ≈ 0,5 m). x läuft nach rechts, y nach unten (oben = Norden). Ursprung: obere linke Ecke der Wohnung.
//   3. spaces: jede Fläche der Wohnung genau einmal, ohne Überlappung.
//        kind 'room'   spielbares, einrichtbares Zimmer. Genau ein Rechteck. Braucht name, icon, topic ('einmaleins' | 'masse'), topicName.
//                      furnish: Möbel-Satz dieses Zimmers (z. B. 'bad'); ohne Angabe gibt es die allgemeinen Möbel.
//                      need: { from: <Zimmer-Id>, pct: 70 } = öffnet, wenn im Thema des anderen Zimmers pct % gemeistert sind. Ohne need: immer offen.
//        kind 'hall'   Flur o. ä. Durchgang, nicht einrichtbar. Darf aus mehreren Rechtecken bestehen (L-Form).
//        kind 'teaser' Platzhalter für ein späteres Zimmer (wird gestrichelt mit "?" gezeigt).
//      rects: [[x, y, Breite, Höhe], ...]
//   4. doors: Türen und Durchgänge zwischen zwei Flächen.
//        { a: 'flur', b: 'r1', x: 5, y: 14, len: 2, dir: 'h' }
//        dir 'h' = Tür in einer waagrechten Wand: auf der Linie y, von x bis x+len. dir 'v' = in einer senkrechten Wand: auf der Linie x, von y bis y+len.
//        b: null = nach draussen. entrance: true = Wohnungstür. label: Text neben der Tür auf der Karte.
//   5. Prüfen: node tests/houses.test.js (oder die Tests laufen lassen). Die Prüfung meldet überlappende Flächen, Türen, die nicht an einer
//      Wand zwischen a und b liegen, Zimmer ohne Weg zur Wohnungstür usw.
//   Ansicht im Zimmer: die Nord- und die West-Wand eines Zimmers sind die hinteren Wände (mit Türöffnung),
//      die Süd- und die Ost-Wand die vorderen (niedrige Brüstung mit Lücke und Fussmatte). Plane Türen wenn möglich nach Norden oder Westen.
//   Ids müssen in allen Wohnungen eindeutig sein (sie stehen im Spielstand).
(function (root) {
  'use strict';

  const HOUSES = [
    {
      id: 'typ7',
      name: '3½-Zimmer-Wohnung',
      spaces: [
        { id: 'r1', kind: 'room', name: 'Mein Zimmer', icon: '🛏️', topic: 'einmaleins', topicName: 'Einmaleins', rects: [[0, 14, 8, 8]] },
        { id: 'masse', kind: 'room', name: 'Küche', icon: '🍳', topic: 'masse', topicName: 'Masse', furnish: 'kueche', rects: [[8, 7, 10, 14]], need: { from: 'r1', pct: 70 } },
        { id: 'flur', kind: 'hall', name: 'Flur', rects: [[0, 0, 8, 6], [5, 6, 3, 8]] },
        { id: 'bad', kind: 'room', name: 'Bad', icon: '🛁', topic: 'grund', topicName: 'Grundrechenarten', furnish: 'bad', rects: [[0, 6, 5, 8]], need: { from: 'masse', pct: 70 } },
        { id: 'zimmer2', kind: 'room', name: 'Wohnzimmer', icon: '🛋️', topic: 'gross', topicName: 'Grosses Einmaleins', furnish: 'wohn', rects: [[8, 0, 10, 7]], need: { from: 'bad', pct: 70 } },
        { id: 'loggia', kind: 'room', name: 'Loggia', icon: '🌿', topic: 'brueche', topicName: 'Brüche', rects: [[8, 21, 10, 3]], need: { from: 'zimmer2', pct: 70 } }
      ],
      doors: [
        { a: 'flur', b: null, x: 1, y: 0, len: 2, dir: 'h', entrance: true, label: 'Eingang' },
        { a: 'flur', b: 'bad', x: 5, y: 7, len: 2, dir: 'v' },
        { a: 'flur', b: 'zimmer2', x: 8, y: 4, len: 2, dir: 'v' },
        { a: 'flur', b: 'masse', x: 8, y: 8, len: 3, dir: 'v' },
        { a: 'flur', b: 'r1', x: 5, y: 14, len: 2, dir: 'h' },
        { a: 'masse', b: 'loggia', x: 11, y: 21, len: 2, dir: 'h' }
      ]
    }
  ];

  // ---------- Prüfung ----------
  function ownerMap(def) {
    const owner = new Map();
    (def.spaces || []).forEach(sp => (sp.rects || []).forEach(r => {
      if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isInteger) || r[2] < 1 || r[3] < 1) return;
      for (let x = r[0]; x < r[0] + r[2]; x++) for (let y = r[1]; y < r[1] + r[3]; y++) if (!owner.has(x + ',' + y)) owner.set(x + ',' + y, sp.id);
    }));
    return owner;
  }
  // Gibt eine Liste von Fehlern zurück (leer = in Ordnung)
  function validate(def) {
    const err = [], spaces = def.spaces || [], ids = {};
    const owner = new Map();
    spaces.forEach(sp => {
      const tag = `Fläche "${sp.id}"`;
      if (!sp.id || typeof sp.id !== 'string') { err.push('Eine Fläche hat keine Id.'); return; }
      if (ids[sp.id]) err.push(`${tag}: Id kommt doppelt vor.`);
      ids[sp.id] = sp;
      if (!['room', 'hall', 'teaser'].includes(sp.kind)) err.push(`${tag}: kind muss room, hall oder teaser sein.`);
      if (!Array.isArray(sp.rects) || !sp.rects.length) { err.push(`${tag}: rects fehlt.`); return; }
      sp.rects.forEach(r => {
        if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isInteger) || r[0] < 0 || r[1] < 0 || r[2] < 1 || r[3] < 1) { err.push(`${tag}: Rechteck ${JSON.stringify(r)} ist ungültig (ganze Zahlen [x, y, Breite, Höhe], x und y ab 0).`); return; }
        for (let x = r[0]; x < r[0] + r[2]; x++) for (let y = r[1]; y < r[1] + r[3]; y++) {
          const k = x + ',' + y;
          if (owner.has(k) && owner.get(k) !== sp.id) err.push(`${tag} überlappt "${owner.get(k)}" bei Feld ${k}.`);
          else owner.set(k, sp.id);
        }
      });
      if (sp.kind === 'room') {
        if (sp.rects.length !== 1) err.push(`${tag}: Ein Zimmer muss vorerst ein einzelnes Rechteck sein.`);
        ['name', 'icon', 'topic', 'topicName'].forEach(f => { if (!sp[f]) err.push(`${tag}: ${f} fehlt.`); });
      }
    });
    spaces.forEach(sp => {
      if (sp.need) {
        const f = ids[sp.need.from];
        if (!f || f.kind !== 'room') err.push(`Fläche "${sp.id}": need.from "${sp.need.from}" ist kein Zimmer.`);
        if (!(sp.need.pct > 0 && sp.need.pct <= 100)) err.push(`Fläche "${sp.id}": need.pct muss zwischen 1 und 100 liegen.`);
        if (sp.need.from === sp.id) err.push(`Fläche "${sp.id}": need.from darf nicht das Zimmer selbst sein.`);
      }
    });
    // Türen
    const used = new Set(), graph = {};
    let entrance = null;
    (def.doors || []).forEach((d, n) => {
      const tag = `Tür ${n + 1} (${d.a} → ${d.b})`;
      if (!ids[d.a]) { err.push(`${tag}: Fläche a "${d.a}" gibt es nicht.`); return; }
      if (d.b !== null && !ids[d.b]) { err.push(`${tag}: Fläche b "${d.b}" gibt es nicht.`); return; }
      if (d.dir !== 'h' && d.dir !== 'v') { err.push(`${tag}: dir muss 'h' oder 'v' sein.`); return; }
      if (![d.x, d.y, d.len].every(Number.isInteger) || d.len < 1) { err.push(`${tag}: x, y und len müssen ganze Zahlen sein (len ≥ 1).`); return; }
      if (d.entrance) { if (d.b !== null) err.push(`${tag}: Eine Wohnungstür muss nach draussen (b: null) führen.`); entrance = entrance || d.a; }
      for (let k = 0; k < d.len; k++) {
        const c1 = d.dir === 'v' ? [d.x - 1, d.y + k] : [d.x + k, d.y - 1], c2 = d.dir === 'v' ? [d.x, d.y + k] : [d.x + k, d.y];
        const o1 = owner.get(c1.join(',')) || null, o2 = owner.get(c2.join(',')) || null;
        const ok = (o1 === d.a && o2 === d.b) || (o1 === d.b && o2 === d.a);
        if (!ok) { err.push(`${tag}: liegt nicht an der Wand zwischen "${d.a}" und "${d.b}" (Stück ${k + 1}: Felder ${c1.join(',')} = ${o1}, ${c2.join(',')} = ${o2}).`); break; }
        const key = d.dir + ':' + (d.dir === 'v' ? d.x + ',' + (d.y + k) : (d.x + k) + ',' + d.y);
        if (used.has(key)) err.push(`${tag}: überlappt eine andere Tür.`);
        used.add(key);
      }
      if (d.b !== null) { (graph[d.a] = graph[d.a] || []).push(d.b); (graph[d.b] = graph[d.b] || []).push(d.a); }
    });
    // Erreichbarkeit von der Wohnungstür aus
    if (!entrance) err.push('Es gibt keine Wohnungstür (Tür mit entrance: true).');
    else {
      const seen = { [entrance]: 1 }, q = [entrance];
      while (q.length) for (const n of graph[q.shift()] || []) if (!seen[n]) { seen[n] = 1; q.push(n); }
      spaces.forEach(sp => { if (sp.kind !== 'teaser' && !seen[sp.id]) err.push(`Fläche "${sp.id}" ist von der Wohnungstür aus nicht erreichbar (keine Tür-Verbindung).`); });
    }
    // Türen von Zimmern müssen ganz in einer Wand des Zimmers liegen
    spaces.filter(s => s.kind === 'room' && Array.isArray(s.rects) && s.rects.length === 1).forEach(sp => {
      const doors = roomDoorsOf(def, sp);
      if (!doors.length) err.push(`Zimmer "${sp.id}" hat keine Tür.`);
    });
    return err;
  }

  // Türen eines Zimmers, aus Sicht des Zimmers. Zimmer: n Felder breit (x, = i), m Felder tief (y, = j).
  // wall: 'L' = West (i = 0), 'R' = Nord (j = 0)  -> hintere Wände.   'E' = Ost (i = n), 'S' = Süd (j = m)  -> vordere Wände.
  // s = Lage entlang der Wand in Feldern (bei L/E: j, bei R/S: i), len = Breite.
  function roomDoorsOf(def, sp) {
    const [x0, y0, n, m] = sp.rects[0], out = [];
    (def.doors || []).forEach((d, idx) => {
      if (d.a !== sp.id && d.b !== sp.id) return;
      const other = d.a === sp.id ? d.b : d.a;
      let wall = null, s = 0;
      if (d.dir === 'v') { if (d.x === x0) wall = 'L'; else if (d.x === x0 + n) wall = 'E'; s = d.y - y0; }
      else { if (d.y === y0) wall = 'R'; else if (d.y === y0 + m) wall = 'S'; s = d.x - x0; }
      const wlen = (wall === 'L' || wall === 'E') ? m : n;
      if (!wall || s < 0 || s + d.len > wlen) return;
      const cells = [];
      for (let k = s; k < s + d.len; k++) cells.push(wall === 'L' ? { i: 0, j: k } : wall === 'E' ? { i: n - 1, j: k } : wall === 'R' ? { i: k, j: 0 } : { i: k, j: m - 1 });
      out.push({ id: 'd' + idx, wall, back: wall === 'L' || wall === 'R', s, len: d.len, to: other, cells });
    });
    return out;
  }

  // ---------- Ableitung ----------
  function build(def) {
    const owner = ownerMap(def), spaces = {};
    let w = 0, h = 0;
    def.spaces.forEach(sp => {
      spaces[sp.id] = sp;
      sp.rects.forEach(r => { w = Math.max(w, r[0] + r[2]); h = Math.max(h, r[1] + r[3]); });
    });
    const at = (x, y) => owner.get(x + ',' + y) || null;
    // Wände: überall dort, wo zwei verschiedene Flächen (oder aussen) aneinander stossen. outer = Aussenwand.
    const raw = [];
    for (let x = 0; x <= w; x++) for (let y = 0; y < h; y++) { const a = at(x - 1, y), b = at(x, y); if (a !== b) raw.push({ dir: 'v', x, y, outer: !a || !b }); }
    for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) { const a = at(x, y - 1), b = at(x, y); if (a !== b) raw.push({ dir: 'h', x, y, outer: !a || !b }); }
    const edges = [];
    raw.forEach(e => {
      const last = edges[edges.length - 1];
      if (last && last.dir === e.dir && last.outer === e.outer && (e.dir === 'v' ? last.x1 === e.x && last.y2 === e.y : last.y1 === e.y && last.x2 === e.x)) {
        if (e.dir === 'v') last.y2 = e.y + 1; else last.x2 = e.x + 1;
      } else edges.push(e.dir === 'v' ? { dir: 'v', x1: e.x, y1: e.y, x2: e.x, y2: e.y + 1, outer: e.outer } : { dir: 'h', x1: e.x, y1: e.y, x2: e.x + 1, y2: e.y, outer: e.outer });
    });
    const rooms = def.spaces.filter(s => s.kind === 'room').map(s => ({
      id: s.id, name: s.name, icon: s.icon, topic: s.topic, topicName: s.topicName, furnish: s.furnish, n: s.rects[0][2], m: s.rects[0][3], x: s.rects[0][0], y: s.rects[0][1], need: s.need
    }));
    const doors = def.doors.map((d, idx) => {
      const ka = (spaces[d.a] || {}).kind, kb = d.b === null ? 'outside' : (spaces[d.b] || {}).kind;
      return Object.assign({ id: 'd' + idx, faint: ka === 'teaser' || kb === 'teaser' }, d);
    });
    return {
      id: def.id, name: def.name, w, h, spaces: def.spaces, space: id => spaces[id], rooms, edges, doors,
      ownerAt: at, roomDoors: rid => (spaces[rid] && spaces[rid].kind === 'room') ? roomDoorsOf(def, spaces[rid]) : []
    };
  }

  const api = { HOUSES, validate, build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Houses = api;
})(typeof window !== 'undefined' ? window : this);
