// Isometrisches Zimmer: Zeichen-Engine, Möbel, Wände und Böden.
// Raster: i läuft schräg nach rechts unten, j schräg nach links unten. Ein Kästchen ist etwa 50 cm gross.
// Jedes Möbel ist so gezeichnet, dass seine Vorderseite nach +u zeigt (u = Tiefe, v = Breite); gedreht wird in Vierteldrehungen (0..3).
(function (root) {
  'use strict';
  const HW = 28, HH = 14, T = 31;                  // halbe Kästchenbreite, halbe Kästchenhöhe, Pixel pro Kästchenkante an Wänden
  const WALL_H = 150;                              // Wandhöhe in Pixel. Die Raumgrösse (Kästchen in i- und j-Richtung) ist pro Raum wählbar.
  const BASE_W = 480, BASE_H = 426;                // Ansichtsfenster bei höchster Zoomstufe (= Grösse des 8x8-Raums)
  const OUT = '#3a2a22';
  const SORT_ROT0 = true;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * f).toString(16).padStart(2, '0')).join('');
  const lt = (c, f) => mix(c, '#ffffff', f == null ? 0.22 : f);
  const dk = (c, f) => mix(c, '#2a1626', f == null ? 0.2 : f);
  const n1 = x => Math.round(x * 10) / 10;
  const proj = (i, j, z) => [(i - j) * HW, (i + j) * HH - (z || 0)];

  const wood = '#d2ab83', wood2 = '#b98f6a', dark = '#8a6a55', cream = '#fbf6ef', rose = '#e8b3ae', sage = '#a9bb9d', gold = '#d9b865',
    ink = '#4a3a35', white = '#ffffff', blue = '#9dbbd6', lilac = '#c6a9c9', terra = '#d79a7a';

  // ---------- Zeichenwerkzeug für ein Möbel ----------
  // rot = 0..3: Vierteldrehungen. 0: Vorderseite (+u) zeigt nach +i, 1: nach +j, 2: nach -i (Rückseite sichtbar), 3: nach -j.
  // fp = Grundfläche [Tiefe, Breite], damit um ihre Mitte gedreht werden kann. Die Teile werden nach dem Zeichnen neu von hinten nach vorn sortiert.
  function makeG(rot, fp) {
    rot = rot || 0;
    const fa = fp ? fp[0] : 1, fb = fp ? fp[1] : 1;
    const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    const mark = (x, y) => { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); };
    const W = (u, v) => rot === 0 ? [u, v] : rot === 1 ? [fb - v, u] : rot === 2 ? [fa - u, fb - v] : [v, fa - u];
    const raw = (u, v, z) => { const w = W(u, v); return proj(w[0], w[1], z); };
    const P = (u, v, z) => { const p = raw(u, v, z || 0); mark(p[0], p[1]); return p; };
    const pts = a => a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
    const st = w => w === 0 ? '' : `stroke="${OUT}" stroke-width="${w || 1.4}" stroke-linejoin="round" stroke-linecap="round"`;
    const pieces = [];
    // Teil mit Ausdehnung (u0..u1, v0..v1, z0..z1) merken; liefert eine Marke, die später durch das Teil ersetzt wird
    const reg = (svg, u0, v0, z0, u1, v1, z1) => {
      const A = W(u0, v0), B = W(u1, v1);
      pieces.push({ s: svg, i0: Math.min(A[0], B[0]), i1: Math.max(A[0], B[0]), j0: Math.min(A[1], B[1]), j1: Math.max(A[1], B[1]), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
      return '\u0001' + (pieces.length - 1) + '\u0002';
    };
    const G = { P, rot, bounds: b, flipped: rot === 1 || rot === 2, pieces };
    G.poly = (a3, f, w) => {
      const us = a3.map(p => p[0]), vs = a3.map(p => p[1]), zs = a3.map(p => p[2] || 0);
      return reg(`<polygon points="${pts(a3.map(p => P(p[0], p[1], p[2])))}" fill="${f}" ${st(w)}/>`, Math.min(...us), Math.min(...vs), Math.min(...zs), Math.max(...us), Math.max(...vs), Math.max(...zs));
    };
    // Quader: zwei Seitenflächen (die zur Betrachterseite zeigen) und oben
    G.box = (u0, v0, z0, u1, v1, z1, c, o) => {
      o = o || {};
      const A = W(u0, v0), B = W(u1, v1), i0 = Math.min(A[0], B[0]), i1 = Math.max(A[0], B[0]), j0 = Math.min(A[1], B[1]), j1 = Math.max(A[1], B[1]);
      const Q = (i, j, z) => { const p = proj(i, j, z); mark(p[0], p[1]); return p; };
      const top = [Q(i0, j0, z1), Q(i1, j0, z1), Q(i1, j1, z1), Q(i0, j1, z1)];
      const right = [Q(i1, j0, z0), Q(i1, j1, z0), Q(i1, j1, z1), Q(i1, j0, z1)];
      const left = [Q(i0, j1, z0), Q(i1, j1, z0), Q(i1, j1, z1), Q(i0, j1, z1)];
      return reg(`<polygon points="${pts(left)}" fill="${o.l || c}" ${st()}/><polygon points="${pts(right)}" fill="${o.r || dk(c, 0.16)}" ${st()}/>` +
             (o.noTop ? '' : `<polygon points="${pts(top)}" fill="${o.top || lt(c)}" ${st()}/>`), u0, v0, z0, u1, v1, z1);
    };
    // Weiches Polster mit gerundeten Kanten (Kissen, Matratze, Sitzfläche)
    const rdia = (zz, u0, v0, u1, v1, r) => {
      const q = [P(u0, v0, zz), P(u1, v0, zz), P(u1, v1, zz), P(u0, v1, zz)];
      let d = '';
      for (let k = 0; k < 4; k++) {
        const p = q[k], pr = q[(k + 3) % 4], nx = q[(k + 1) % 4];
        d += (k ? 'L' : 'M') + n1(p[0] + (pr[0] - p[0]) * r) + ' ' + n1(p[1] + (pr[1] - p[1]) * r) + 'Q' + n1(p[0]) + ' ' + n1(p[1]) + ' ' +
             n1(p[0] + (nx[0] - p[0]) * r) + ' ' + n1(p[1] + (nx[1] - p[1]) * r);
      }
      return d + 'Z';
    };
    G.puff = (u0, v0, z0, u1, v1, z1, c, o) => {
      o = o || {};
      const r = o.r == null ? 0.3 : o.r, steps = Math.max(1, Math.min(60, Math.ceil(z1 - z0)));
      let outl = '', fill = '';
      for (let k = 0; k <= steps; k++) {
        const d = rdia(z0 + (z1 - z0) * k / steps, u0, v0, u1, v1, r);
        outl += `<path d="${d}" fill="${OUT}" stroke="${OUT}" stroke-width="3.2" stroke-linejoin="round"/>`;
        fill += `<path d="${d}" fill="${k === steps ? (o.top || lt(c, 0.2)) : mix(dk(c, 0.14), c, k / steps)}"/>`;
      }
      return reg(outl + fill, u0, v0, z0, u1, v1, z1);
    };
    // Zylinder oder Kegelstumpf (Radius in Kästchen)
    G.cyl = (u, v, r, z0, z1, c, o) => {
      o = o || {};
      const r1 = o.r1 == null ? r : o.r1, [cx, cy1] = P(u, v, z1), [, cy0] = P(u, v, z0);
      const k = 1.4142, rx0 = r * HW * k, ry0 = r * HH * k, rx1 = r1 * HW * k, ry1 = r1 * HH * k;
      mark(cx - Math.max(rx0, rx1), cy1 - ry1); mark(cx + Math.max(rx0, rx1), cy0 + ry0);
      const rr = Math.max(r, r1);
      return reg(`<path d="M${n1(cx - rx1)} ${n1(cy1)}L${n1(cx - rx0)} ${n1(cy0)}A${n1(rx0)} ${n1(ry0)} 0 0 0 ${n1(cx + rx0)} ${n1(cy0)}L${n1(cx + rx1)} ${n1(cy1)}Z" fill="${c}" ${st()}/>` +
        `<path d="M${n1(cx)} ${n1(cy1)}L${n1(cx)} ${n1(cy0 + ry0)}A${n1(rx0)} ${n1(ry0)} 0 0 0 ${n1(cx + rx0)} ${n1(cy0)}L${n1(cx + rx1)} ${n1(cy1)}Z" fill="${dk(c, 0.14)}"/>` +
        `<ellipse cx="${n1(cx)}" cy="${n1(cy1)}" rx="${n1(rx1)}" ry="${n1(ry1)}" fill="${o.top || lt(c)}" ${st()}/>`, u - rr, v - rr, z0, u + rr, v + rr, z1);
    };
    // flacke runde Scheibe auf Höhe z
    G.disc = (u, v, r, z, c, w) => {
      const [cx, cy] = P(u, v, z); mark(cx - r * HW * 1.4142, cy - r * HH * 1.4142); mark(cx + r * HW * 1.4142, cy + r * HH * 1.4142);
      return reg(`<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(r * HW * 1.4142)}" ry="${n1(r * HH * 1.4142)}" fill="${c}" ${st(w)}/>`, u - r, v - r, z, u + r, v + r, z);
    };
    // dicke Linie mit Umriss zwischen zwei Raumpunkten
    G.line = (a, bb, c, w) => {
      const p = P(a[0], a[1], a[2]), q = P(bb[0], bb[1], bb[2]), d = `M${n1(p[0])} ${n1(p[1])}L${n1(q[0])} ${n1(q[1])}`;
      return reg(`<path d="${d}" stroke="${OUT}" stroke-width="${w + 2.6}" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
        Math.min(a[0], bb[0]), Math.min(a[1], bb[1]), a[2] || 0, Math.max(a[0], bb[0]), Math.max(a[1], bb[1]), bb[2] || 0);
    };
    // freie Zeichnung in Bildschirm-Pixeln (z. B. Blätter, Katze). Steht aufrecht zum Betrachter; bei Drehung 1 und 2 gespiegelt.
    G.at = (u, v, z, fn, ext) => {
      const p = P(u, v, z); const e = ext || [-26, -64, 26, 8]; mark(p[0] + e[0], p[1] + e[1]); mark(p[0] + e[2], p[1] + e[3]);
      return reg(`<g transform="translate(${n1(p[0])} ${n1(p[1])})${G.flipped ? ' scale(-1 1)' : ''}">${fn()}</g>`, u, v, z, u, v, z);
    };
    // Zeichnung auf einer senkrechten Fläche: axis 'u' (Fläche bei u=c, läuft in v-Richtung) oder 'v'. X von links nach rechts in Pixeln, Y negativ = nach oben.
    G.plane = (axis, c, s0, s1, zTop, fn) => {
      const at = s => axis === 'u' ? raw(c, s, 0) : raw(s, c, 0);
      let a = at(s0), bb = at(s1);
      if (a[0] > bb[0]) { const t = a; a = bb; bb = t; }
      const len = Math.abs(s1 - s0) * T;
      (axis === 'u' ? [[c, s0], [c, s1]] : [[s0, c], [s1, c]]).forEach(q => { P(q[0], q[1], 0); P(q[0], q[1], zTop); });
      const svg = `<g transform="matrix(${(bb[0] - a[0]) / len} ${(bb[1] - a[1]) / len} 0 1 ${n1(a[0])} ${n1(a[1])})">${fn(len)}</g>`;
      return axis === 'u' ? reg(svg, c, Math.min(s0, s1), 0, c, Math.max(s0, s1), zTop) : reg(svg, Math.min(s0, s1), c, 0, Math.max(s0, s1), c, zTop);
    };
    // Marken durch die Teile ersetzen, dabei von hinten nach vorn (und unten nach oben) ordnen
    G.finish = (svg, sort) => {
      const expand = str => str.replace(/\u0001(\d+)\u0002/g, (m, k) => expand(pieces[+k].s));
      const top = [], plain = svg.replace(/\u0001(\d+)\u0002/g, (m, k) => { top.push(+k); return ''; });
      if (!sort || plain.trim() || top.length < 2) return expand(svg);
      // Kleine Überlappungen (angelehnte Kissen) zählen als Berührung, aber nur bis 40 % der Dicke des dünneren Teils
      const EZ = 1e-6, tol = (x, y, a0, a1) => 0.4 * Math.min(x[a1] - x[a0], y[a1] - y[a0]);
      const before = (x, y) => x.i1 <= y.i0 + tol(x, y, 'i0', 'i1') + EZ || x.j1 <= y.j0 + tol(x, y, 'j0', 'j1') + EZ || x.z1 <= y.z0 + EZ;   // x liegt hinter oder unter y
      const n = top.length, ps = top.map(k => pieces[k]), pred = ps.map(() => new Set());
      for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) if (a !== c && before(ps[a], ps[c]) && !before(ps[c], ps[a])) pred[c].add(a);
      const done = new Array(n).fill(false), res = [];
      while (res.length < n) {
        let k = -1;
        for (let a = 0; a < n && k < 0; a++) if (!done[a] && [...pred[a]].every(x => done[x])) k = a;
        if (k < 0) k = done.findIndex(d => !d);          // Kreis: ursprüngliche Reihenfolge
        done[k] = true; res.push(k);
      }
      return res.map(k => expand(svg.indexOf('\u0001' + top[k] + '\u0002') >= 0 ? ps[k].s : '')).join('');
    };
    return G;
  }
  // Hilfen für Zeichnungen auf Flächen (Y nach oben negativ)
  const PS = 'vector-effect="non-scaling-stroke"';
  const pr = (x, z, w, h, f, rx) => `<rect x="${n1(x)}" y="${n1(-(z + h))}" width="${n1(w)}" height="${n1(h)}" rx="${rx || 0}" fill="${f}" stroke="${OUT}" stroke-width="1.2" ${PS}/>`;
  const pl = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 2}" stroke-linecap="round" ${PS}/>`;
const pc = (x, z, r, f) => `<circle cx="${n1(x)}" cy="${n1(-z)}" r="${r}" fill="${f}" stroke="${OUT}" stroke-width="1.2" ${PS}/>`;
  const pp = (d, f, w) => `<path d="${d}" fill="${f}" stroke="${w === 0 ? 'none' : OUT}" stroke-width="${w || 1.2}" stroke-linejoin="round" ${PS}/>`;
  // freie Bildschirmformen
  const so = 'stroke="' + OUT + '" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"';
  const se = (x, y, rx, ry, f, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${so}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const sp = (d, f) => `<path d="${d}" fill="${f}" ${so}/>`;
  const sc = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${so}/>`;
  const leaf = (x, y, len, ang, f) => `<g transform="rotate(${ang} ${x} ${y})"><path d="M${x} ${y}Q${x - len * 0.32} ${y - len * 0.5} ${x} ${y - len}Q${x + len * 0.32} ${y - len * 0.5} ${x} ${y}Z" fill="${f}" ${so}/><path d="M${x} ${y}L${x} ${y - len * 0.8}" stroke="${dk(f, 0.25)}" stroke-width="1" fill="none"/></g>`;

  // Wandmöbel mit Tiefe. S = wall3('L'|'R'). Masse: x entlang der Wand, z nach oben (Pixel), d = Abstand von der Wand in Kästchen.
  // Die Wand ist eine Scherung der Zeichenfläche; die Tiefe wird als Verschiebung in diese Fläche zurückgerechnet.
  function wall3(wl) {
    const sx = wl === 'L' ? 1 : -1;
    const pt = (x, z, d) => n1(x + sx * d * T) + ',' + n1(-z + 2 * HH * d);
    const S = { sx };
    S.poly = (pts, f, w) => `<polygon points="${pts.map(p => pt(p[0], p[1], p[2] || 0)).join(' ')}" fill="${f}" ${w === 0 ? '' : `stroke="${OUT}" stroke-width="${w || 1.2}" stroke-linejoin="round"`} ${PS}/>`;
    S.line = (p, q, c, w) => `<path d="M${pt(p[0], p[1], p[2] || 0).replace(',', ' ')}L${pt(q[0], q[1], q[2] || 0).replace(',', ' ')}" fill="none" stroke="${c}" stroke-width="${w || 1.6}" stroke-linecap="round" ${PS}/>`;
    S.at = (d, svg) => `<g transform="translate(${n1(sx * d * T)} ${n1(2 * HH * d)})">${svg}</g>`;
    // Quader: Stirnseite (zur Betrachterseite), Oberseite, Vorderseite
    S.box = (x0, z0, x1, z1, d0, d1, c, o) => {
      o = o || {}; const xe = sx > 0 ? x0 : x1;
      return S.poly([[xe, z0, d0], [xe, z1, d0], [xe, z1, d1], [xe, z0, d1]], o.end || dk(c, 0.2)) +
        (o.noTop ? '' : S.poly([[x0, z1, d0], [x1, z1, d0], [x1, z1, d1], [x0, z1, d1]], o.top || lt(c, 0.3))) +
        S.poly([[x0, z0, d1], [x1, z0, d1], [x1, z1, d1], [x0, z1, d1]], c);
    };
    // Runde Scheibe mit Dicke (Uhr, Pfanne): Ebenen von hinten nach vorn
    S.disc = (cx, cz, r, d0, d1, side) => {
      let g = '';
      for (let k = 0; k <= 4; k++) g += S.at(d0 + (d1 - d0) * k / 4, `<circle cx="${cx}" cy="${-cz}" r="${r}" fill="${side}" ${k === 0 ? `stroke="${OUT}" stroke-width="1.2"` : ''} ${PS}/>`);
      return g;
    };
    return S;
  }

  // Küchen-Hilfen: Türfronten für Schränke (n Türen, Höhe h, Farbe c) als Zeichnung auf einer Fläche
  const KC = '#a9bb9d', STEEL = '#cfd8dc', CTOP = '#f1e9dc';
  const kdoors = (n, h, c) => len => { const w = (len - 4) / n; let g = ''; for (let k = 0; k < n; k++) g += pr(2 + k * w, 3, w - 1.5, h - 6, lt(c, 0.22), 2) + pc(2 + k * w + (k % 2 ? 5 : w - 6.5), h - 12, 1.5, gold); return g; };
  const kdrawers = (n, h, c) => len => { const w = len - 6, d = (h - 4) / n; let g = ''; for (let k = 0; k < n; k++) g += pr(3, 3 + k * d, w, d - 2, lt(c, 0.22), 2) + pr(len / 2 - 5, 3 + k * d + d / 2 - 1, 10, 2, gold, 1); return g; };

  // ---------- Möbel ----------
  // fp = [Tiefe a, Breite b] in Kästchen; top = Ablagefläche (z in px); sits = darf auf Ablagen ('table' oder 'any')
  // ---------- Betten: gemeinsame Bausteine (W = Breite in Kästchen: 2 = Einzelbett, 3 = Doppelbett) ----------
  // Kopfende bei u = 0, Fussende bei u = 4. c: frame, sheet, blanket, fold, pillow[]
  const bedCore = (G, W, c) => {
    const n = W > 2 ? 2 : 1, span = (W - 0.4) / n;
    const e = c.end == null ? 3.92 : c.end;      // Ende der Matratze (vor einem massiven Fussteil kürzer, sonst stimmt die Reihenfolge bei der Rückansicht nicht)
    let g = G.box(0.08, 0.08, c.z0 == null ? 8 : c.z0, e + 0.04, W - 0.08, 18, c.frame) + G.puff(0.2, 0.14, 18, e - 0.02, W - 0.14, 28, c.sheet, { r: 0.1 }) +
      G.puff(1.35, 0.12, 28, e, W - 0.12, 33, c.blanket, { r: 0.1 }) + G.puff(1.35, 0.12, 33, 1.7, W - 0.12, 35, c.fold, { r: 0.1 });
    for (let k = 0; k < n; k++) g += G.puff(0.28, 0.2 + k * span + 0.04, 28, 0.95, 0.2 + (k + 1) * span - 0.04, 36, c.pillow[k % c.pillow.length], { r: 0.3 });
    return g;
  };
  const bedLegs = (G, W, c, h, w) => [[0.06, 0.06], [0.06, W - 0.06 - w], [3.94 - w, 0.06], [3.94 - w, W - 0.06 - w]].map(([u, v]) => G.box(u, v, 0, u + w, v + w, h, c)).join('');
  const bedFinial = (G, u, v, z, c) => G.cyl(u, v, 0.09, z, z + 5, c);
  const himmelBed = (G, W) => {
    const post = (u, v, h) => G.box(u, v, 0, u + 0.14, v + 0.14, h, wood2) + G.cyl(u + 0.07, v + 0.07, 0.1, h, h + 5, gold), L = (W - 0.28) * T, span = (W - 0.4) / (W > 2 ? 2 : 1);
    let g = post(0, 0, 112) + post(0, W - 0.14, 112) + G.box(0, 0.14, 8, 0.2, W - 0.14, 66, wood2) + G.box(0, 0.14, 100, 0.14, W - 0.14, 106, wood2) + G.box(0, 0, 100, 4, 0.14, 106, wood2) +
      G.plane('u', 0.22, 0.14, W - 0.14, 66, () => pl('M3 -66V-44Q3 -33 14 -33H' + (L - 14) + `Q${L - 3} -33 ${L - 3} -44V-66`, lt(wood2, 0.3), 2.4)) +
      G.box(0.08, 0.08, 8, 3.96, W - 0.08, 18, wood) + G.puff(0.2, 0.14, 18, 3.9, W - 0.14, 28, cream, { r: 0.1 });
    for (let k = 0; k < (W > 2 ? 2 : 1); k++) {
      if (W > 2) g += G.puff(0.28, 0.2 + k * span + 0.04, 28, 0.95, 0.2 + (k + 1) * span - 0.04, 36, white, { r: 0.3 });
      else g += G.puff(0.28, 0.2, 28, 0.95, 0.95, 36, white, { r: 0.3 }) + G.puff(0.28, 1.05, 28, 0.95, 1.8, 36, white, { r: 0.3 });
    }
    return g + G.puff(1.35, 0.12, 28, 3.92, W - 0.12, 33, rose, { r: 0.1 }) + G.puff(1.35, 0.12, 33, 1.7, W - 0.12, 35, lt(rose, 0.35), { r: 0.1 }) +
      G.box(3.84, 0.14, 8, 4, W - 0.14, 38, wood2) + G.box(3.84, 0, 0, 3.98, 0.14, 118, wood2) + G.cyl(3.91, 0.07, 0.1, 118, 123, gold) +
      G.box(3.84, W - 0.14, 0, 3.98, W, 118, wood2) + G.cyl(3.91, W - 0.07, 0.1, 118, 123, gold) + G.box(3.84, 0, 112, 4, W, 118, wood2) + G.box(0, W - 0.14, 112, 4, W, 118, wood2);
  };
  const birkeBed = (G, W) => {
    const birke = '#dcc3a0', slats = Math.round(W * 4);
    let g = bedLegs(G, W, dk(birke, 0.15), 8, 0.12) + bedCore(G, W, { frame: birke, sheet: '#fbf6ef', blanket: sage, fold: cream, pillow: ['#fbf6ef', '#d9e3d0'] }) +
      G.box(3.9, 0.08, 8, 4, W - 0.08, 26, birke) + G.box(0, 0.08, 50, 0.16, W - 0.08, 55, birke);
    for (let k = 0; k < slats; k++) { const v = 0.12 + k * (W - 0.32) / (slats - 1); g += G.box(0.02, v, 8, 0.14, v + 0.08, 50, lt(birke, 0.1)); }
    return g;
  };
  const boxspringBed = (G, W) => {
    const grey = '#8a9199', dgrey = '#6c7279', tufts = Math.round(W * 3);
    return G.box(0.06, 0.06, 0, 0.18, 0.18, 3, '#2e2a30') + G.box(0.06, W - 0.18, 0, 0.18, W - 0.06, 3, '#2e2a30') + G.box(3.82, 0.06, 0, 3.94, 0.18, 3, '#2e2a30') + G.box(3.82, W - 0.18, 0, 3.94, W - 0.06, 3, '#2e2a30') +
      bedCore(G, W, { frame: dgrey, z0: 3, sheet: '#fbf6ef', blanket: '#c8cdd2', fold: white, pillow: [white, '#5b6168'] }) +
      G.puff(0, 0.04, 3, 0.3, W - 0.04, 74, grey, { r: 0.12 }) +
      G.plane('u', 0.3, 0.1, W - 0.1, 74, len => { let b = ''; for (let r = 0; r < 2; r++) for (let k = 0; k < tufts; k++) b += pc(len * (k + 0.5) / tufts, 40 + r * 16, 1.8, '#dde0e3'); return b; });
  };
  const landBed = (G, W, iron) => {
    const d = iron ? '#f3efe8' : '#8a6a55', fin = iron ? gold : '#6e5445';
    let g = bedCore(G, W, { end: iron ? 3.92 : 3.78, frame: iron ? '#e4ded3' : '#7a5c49', sheet: '#fbf6ef', blanket: iron ? '#a9c3d6' : terra, fold: iron ? white : '#f2d9a6', pillow: iron ? [white, '#d3e0ea'] : [cream, '#e1a98a'] });
    if (iron) {
      const bars = Math.round(W * 4);
      g += G.line([0.06, 0.06, 8], [0.06, 0.06, 66], d, 3.2) + G.line([0.06, W - 0.06, 8], [0.06, W - 0.06, 66], d, 3.2) + G.line([0.06, 0.06, 64], [0.06, W - 0.06, 64], d, 3.2) + G.line([0.06, 0.06, 14], [0.06, W - 0.06, 14], d, 3);
      for (let k = 1; k < bars; k++) { const v = 0.06 + k * (W - 0.12) / bars; g += G.line([0.06, v, 14], [0.06, v, 64], d, 1.6); }
      g += bedFinial(G, 0.06, 0.06, 66, fin) + bedFinial(G, 0.06, W - 0.06, 66, fin) + G.line([3.94, 0.06, 8], [3.94, 0.06, 40], d, 3.2) + G.line([3.94, W - 0.06, 8], [3.94, W - 0.06, 40], d, 3.2) + G.line([3.94, 0.06, 38], [3.94, W - 0.06, 38], d, 3.2) +
        bedFinial(G, 3.94, 0.06, 40, fin) + bedFinial(G, 3.94, W - 0.06, 40, fin);
    } else {
      g += G.box(0, 0.2, 8, 0.2, W - 0.2, 60, d) + G.box(0, 0, 0, 0.2, 0.2, 72, '#6e5445') + G.box(0, W - 0.2, 0, 0.2, W, 72, '#6e5445') + bedFinial(G, 0.1, 0.1, 72, fin) + bedFinial(G, 0.1, W - 0.1, 72, fin) +
        G.box(3.8, 0.2, 8, 4, W - 0.2, 34, d) + G.box(3.8, 0, 0, 4, 0.2, 40, '#6e5445') + G.box(3.8, W - 0.2, 0, 4, W, 40, '#6e5445') + bedFinial(G, 3.9, 0.1, 40, fin) + bedFinial(G, 3.9, W - 0.1, 40, fin) +
        G.plane('u', 0.2, 0.2, W - 0.2, 60, len => pr(6, 20, len - 12, 34, lt(d, 0.12), 3) + pr(10, 24, len - 20, 26, d, 2));
    }
    return g;
  };
  const samtBed = (G, W) => {
    const pink = '#e8a9ae', lp = '#f0c4bf', bt = Math.round(W * 3);
    return bedLegs(G, W, gold, 8, 0.12) + bedCore(G, W, { frame: pink, sheet: '#fbf6ef', blanket: lp, fold: white, pillow: [white, '#f9e1e3'] }) +
      G.puff(3.88, 0.08, 8, 4, W - 0.08, 28, pink, { r: 0.2 }) + G.puff(0, 0.04, 8, 0.32, W - 0.04, 66, lp, { r: 0.22 }) +
      G.plane('u', 0.32, 0.1, W - 0.1, 66, len => { let b = ''; for (let r = 0; r < 2; r++) for (let k = 0; k < bt; k++) b += pc(len * (k + 0.5) / bt, 30 + r * 16, 1.8, gold); return b + pp(`M${len / 2} -56Q${len / 2 - 9} -66 ${len / 2 - 4} -69Q${len / 2} -66 ${len / 2} -64Q${len / 2} -66 ${len / 2 + 4} -69Q${len / 2 + 9} -66 ${len / 2} -56Z`, gold, 1); });
  };

  const ITEMS = [
    { id: 'kerzen', kind: 'floor', sits: 'table', name: 'Duftkerzen', price: 30, fp: [1, 1], art: G =>
        G.cyl(0.3, 0.62, 0.09, 0, 12, cream) + G.cyl(0.58, 0.36, 0.1, 0, 18, rose) + G.cyl(0.66, 0.7, 0.085, 0, 9, cream) +
        G.at(0.58, 0.38, 18, () => se(0, -5, 1.8, 3.4, '#f6b84a'), [-6, -12, 6, 2]) + G.at(0.32, 0.62, 12, () => se(0, -4, 1.7, 3.1, '#f6b84a'), [-6, -10, 6, 2]) +
        G.at(0.66, 0.68, 9, () => se(0, -4, 1.6, 2.9, '#f6b84a'), [-6, -9, 6, 2]) },
    { id: 'tischlampe', kind: 'floor', sits: 'table', name: 'Tischlampe', price: 40, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.22, 0, 5, gold) + G.line([0.5, 0.5, 4], [0.5, 0.5, 24], gold, 3.4) +
        G.cyl(0.5, 0.5, 0.3, 22, 42, cream, { r1: 0.18, top: '#ffe9b0' }) },
    { id: 'blumen', kind: 'floor', sits: 'table', name: 'Vase mit Pampasgras', price: 50, fp: [1, 1], art: G =>
        G.at(0.5, 0.5, 18, () => [[-9, -32, 5, 15, -24], [0, -38, 5.5, 17, 0], [9, -30, 5, 14, 22], [-4, -22, 4, 11, -10]]
          .map(([x, y, rx, ry, a]) => `<path d="M${x * 0.4} 0L${x} ${y + ry}" stroke="${dk('#d9c4a4', 0.25)}" stroke-width="1.2"/>` + se(x, y, rx, ry, '#ecdcc2', a)).join(''), [-24, -62, 24, 4]) +
        G.cyl(0.5, 0.5, 0.17, 0, 18, rose, { r1: 0.12, top: dk(rose, 0.3) }) },
    { id: 'poster', kind: 'wall', name: 'Bild-Set', price: 60, w: 2, h: 44, z: 72, dep: 0.1, art: S =>
        S.box(0, 4, 24, 40, 0, 0.07, wood2) + S.at(0.07, pr(3, 7, 18, 30, cream) + `<circle cx="12" cy="-24" r="5" fill="${rose}" stroke="${OUT}" stroke-width="1" ${PS}/>` + pp('M3 -7L11 -17L21 -7Z', sage)) +
        S.box(30, 8, 58, 36, 0, 0.07, wood2) + S.at(0.07, pr(33, 11, 22, 22, cream) + pp('M36 -17Q44 -35 52 -22M44 -25Q40 -30 38 -28', ink, 1.6)) },
    { id: 'teppich', kind: 'rug', name: 'Wolkenteppich', price: 70, fp: [3, 3], art: () => {
        const cl = [[0.8, 1.0, 0.7], [1.5, 0.75, 0.75], [2.25, 1.0, 0.7], [2.2, 2.0, 0.72], [1.5, 2.25, 0.75], [0.8, 2.0, 0.7], [1.5, 1.5, 0.9]];
        const sh = (f, w) => cl.map(([u, v, r]) => `<circle cx="${u}" cy="${v}" r="${r}" fill="${f}" stroke="${w ? OUT : 'none'}" stroke-width="${w || 0}" ${PS}/>`).join('');
        return `<g transform="matrix(${HW} ${HH} ${-HW} ${HH} 0 0)">${sh(OUT, 3.4)}${sh(cream, 0)}<circle cx="1.5" cy="1.5" r="0.78" fill="#f3dfdc"/><circle cx="1.5" cy="1.5" r="0.42" fill="#ecc9c6"/></g>`;
      } },
    { id: 'pflanze', kind: 'floor', name: 'Grosse Pflanze', price: 80, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.3, 0, 20, terra, { r1: 0.36, top: '#6b4a35' }) +
        G.at(0.5, 0.5, 18, () => [[-30, 34, '#6e9a68'], [28, 38, '#6e9a68'], [-14, 50, '#7fb078'], [12, 54, '#7fb078'], [0, 62, '#8bbd84'], [-44, 22, '#6e9a68'], [42, 24, '#6e9a68']]
          .map(([a, len, f]) => leaf(0, 0, len, a, f)).join(''), [-52, -84, 52, 6]) },
    { id: 'hocker', kind: 'floor', name: 'Flauschhocker', price: 80, fp: [1, 1], top: { z: 20, kind: 'table' }, art: G =>
        G.cyl(0.5, 0.5, 0.4, 0, 20, rose, { top: '#f2d3cf' }) + G.disc(0.5, 0.5, 0.26, 20, '#f8e4e1', 0) },
    { id: 'lichter', kind: 'wall', name: 'Lichterkette', price: 90, w: 4, h: 30, z: 114, dep: 0.14, art: S => {
        const bulbs = [[12, 11], [28, 16], [45, 19], [62, 20], [79, 19], [96, 16], [112, 11]];
        return [2, 122].map(x => S.line([x, 27, 0], [x, 27, 0.13], dark, 2.4)).join('') +
          S.at(0.13, `<g transform="translate(0 -30)"><path d="M2 3Q20 12 36 17T62 21T88 17T122 3" fill="none" stroke="${dark}" stroke-width="1.6"/>` +
          bulbs.map(([x, y]) => `<circle cx="${x}" cy="${y + 6}" r="7" fill="rgba(255,214,120,.35)"/><circle cx="${x}" cy="${y + 5}" r="3.6" fill="#ffd678" stroke="${OUT}" stroke-width="1" ${PS}/>`).join('') + '</g>');
      } },
    { id: 'pixelherz', kind: 'wall', name: 'Pixelherz', price: 90, w: 1, h: 28, z: 74, dep: 0.14, art: S => {
        const heart = ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'], s = 3.6, cells = [];
        heart.forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') cells.push([x, y]); }));
        const solid = (f, ex) => '<g transform="translate(0 -28)">' + cells.map(([x, y]) => `<rect x="${n1(1.1 + x * s)}" y="${n1(2 + y * s)}" width="${s + 0.4}" height="${s + 0.4}" fill="${f}"${ex ? ` stroke="${f}" stroke-width="1.4"` : ''}/>`).join('') + '</g>';
        const front = '<g transform="translate(0 -28)">' + cells.map(([x, y]) => `<rect x="${n1(1.1 + x * s)}" y="${n1(2 + y * s)}" width="${s + 0.4}" height="${s + 0.4}" fill="${OUT}" stroke="${OUT}" stroke-width="1.4"/>`).join('') +
          cells.map(([x, y]) => `<rect x="${n1(1.1 + x * s)}" y="${n1(2 + y * s)}" width="${s + 0.3}" height="${s + 0.3}" fill="${(x + y) % 4 ? '#d9757c' : '#eaa0a4'}"/>`).join('') + '</g>';
        return [0, 0.035, 0.07, 0.105].map(d => S.at(d, solid(d ? '#8f4048' : OUT, true))).join('') + S.at(0.14, front);
      } },
    { id: 'nachttisch', kind: 'floor', name: 'Nachttisch', price: 100, fp: [1, 1], top: { z: 34, kind: 'table' }, art: G =>
        G.box(0.14, 0.14, 0, 0.26, 0.26, 8, dark) + G.box(0.74, 0.14, 0, 0.86, 0.26, 8, dark) + G.box(0.14, 0.74, 0, 0.26, 0.86, 8, dark) + G.box(0.74, 0.74, 0, 0.86, 0.86, 8, dark) +
        G.box(0.08, 0.08, 8, 0.92, 0.92, 34, wood) +
        G.plane('u', 0.92, 0.08, 0.92, 34, () => pr(4, 20, 21, 10, lt(wood, 0.25), 2) + pr(4, 9, 21, 10, lt(wood, 0.25), 2) + pc(14.5, 25, 1.6, gold) + pc(14.5, 14, 1.6, gold)) },
    { id: 'katze', kind: 'floor', sits: 'any', name: 'Katze', price: 120, fp: [1, 1], art: G =>
        G.at(0.5, 0.5, 0, () => sp('M12 -2Q24 -8 24 -18Q24 -26 18 -28', 'none').replace('fill="none"', 'fill="none" stroke-width="5"') +
          se(0, -12, 13, 11, '#e0b88e') + se(-10, -24, 9, 8, '#e8c9a4') + sp('M-18 -28L-17 -38L-11 -31Z', '#e8c9a4') + sp('M-3 -29L-5 -38L-10 -31Z', '#e8c9a4') +
          `<path d="M-14 -25q2 2 4 0M-8 -25q2 2 4 0" stroke="${ink}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` + sc(-9, -21, 1.3, '#c9777c') +
          se(-5, -2, 5, 3, '#e8c9a4') + se(5, -2, 5, 3, '#e8c9a4'), [-24, -40, 28, 6]) },
    { id: 'spiegel', kind: 'floor', name: 'Bogenspiegel', price: 130, fp: [1, 1], art: G =>
        G.box(0.12, 0.2, 0, 0.3, 0.32, 5, gold) + G.box(0.12, 0.68, 0, 0.3, 0.8, 5, gold) +
        G.plane('u', 0.22, 0.12, 0.88, 100, () => {
          const w = 0.76 * T;
          return pp(`M0 0V-70Q0 -100 ${w / 2} -100Q${w} -100 ${w} -70V0Z`, gold, 1.4) +
            (G.rot >= 2 ? pp(`M4 -3V-69Q4 -95 ${w / 2} -95Q${w - 4} -95 ${w - 4} -69V-3Z`, dk(gold, 0.18), 1.2)   // Rückseite: Holzplatte statt Glas
              : pp(`M4 -3V-69Q4 -95 ${w / 2} -95Q${w - 4} -95 ${w - 4} -69V-3Z`, '#dbe9ec', 1.2) + pl(`M7 -20L17 -74M13 -12L${w - 8} -78`, '#ffffff', 3));
        }) },
    { id: 'plattenspieler', kind: 'floor', name: 'Plattenspieler', price: 150, fp: [1, 2], art: G =>
        G.box(0.12, 0.12, 0, 0.22, 0.22, 10, dark) + G.box(0.78, 0.12, 0, 0.88, 0.22, 10, dark) + G.box(0.12, 1.78, 0, 0.22, 1.88, 10, dark) + G.box(0.78, 1.78, 0, 0.88, 1.88, 10, dark) +
        G.box(0.06, 0.06, 10, 0.94, 1.94, 26, rose) + G.cyl(0.5, 0.78, 0.36, 26, 28, ink, { top: '#524040' }) + G.disc(0.5, 0.78, 0.12, 28, gold) +
        G.line([0.22, 1.7, 29], [0.46, 1.04, 29], gold, 2.4) + G.disc(0.22, 1.7, 0.07, 29, gold) +
        G.plane('u', 0.94, 0.1, 1.9, 26, () => pc(10, 18, 3, cream) + pc(22, 18, 3, cream) + pr(40, 14, 14, 6, lt(rose, 0.4), 3)) },
    { id: 'regal', kind: 'floor', name: 'Bücherregal', price: 160, fp: [1, 2], top: { z: 112, kind: 'table' }, art: G => {
        const bk = (u, v, z, h, f) => G.box(u, v, z, u + 0.62, v + 0.14, z + h, f);
        const row = (z, list, v0) => { let v = v0 == null ? 0.14 : v0; return list.map(([w, h, f]) => { const s = bk(0.2, v, z, h, f); v += w; return s; }).join(''); };
        return G.box(0, 0, 0, 0.1, 2, 112, wood2) + G.box(0.1, 0, 0, 1, 0.1, 112, wood) + G.box(0.1, 1.9, 0, 1, 2, 112, wood) +
          G.box(0.1, 0.1, 0, 0.98, 1.9, 3, wood2, { noTop: true }) + row(3, [[0.18, 26, rose], [0.18, 30, sage], [0.18, 24, cream]]) + G.box(0.1, 0.1, 36, 0.98, 1.9, 39, wood) +
          row(39, [[0.2, 24, blue], [0.18, 28, rose], [0.2, 22, '#e9c97c']]) + G.cyl(0.55, 1.5, 0.15, 39, 52, terra) + G.at(0.55, 1.5, 52, () => leaf(0, 0, 14, -20, '#7fb078') + leaf(0, 0, 13, 22, '#6e9a68'), [-8, -16, 8, 2]) +
          G.box(0.1, 0.1, 72, 0.98, 1.9, 75, wood) + row(75, [[0.17, 30, sage], [0.17, 26, lilac], [0.17, 32, rose], [0.17, 28, cream]]) +
          G.box(0.1, 0.1, 108, 0.98, 1.9, 112, lt(wood, 0.15));
      } },
    { id: 'kleider', kind: 'floor', name: 'Kleiderstange', price: 170, fp: [1, 2], art: G =>
        G.box(0.3, 0.1, 0, 0.7, 0.3, 4, dark) + G.box(0.3, 1.7, 0, 0.7, 1.9, 4, dark) + G.line([0.5, 0.2, 4], [0.5, 0.2, 100], gold, 3.2) + G.line([0.5, 1.8, 4], [0.5, 1.8, 100], gold, 3.2) +
        G.line([0.5, 0.2, 98], [0.5, 1.8, 98], gold, 3.2) +
        G.plane('u', 0.5, 0.2, 1.8, 100, () => {
          const hang = (x, f, kind) => `<path d="M${x} -98l0 -4" stroke="${ink}" stroke-width="1.2"/>` +
            (kind === 'dress' ? pp(`M${x - 6} -96h12l5 8l-3 40h-16l-3 -40z`, f) : pp(`M${x - 9} -90l5 -6h8l5 6l-3 6l-3 -3v27h-12v-27l-3 3z`, f));
          return hang(10, rose, 'dress') + hang(25, sage, 'shirt') + hang(40, cream, 'dress') + hang(53, blue, 'shirt') + hang(66, '#e9c97c', 'dress');
        }) },
    { id: 'ringlicht', kind: 'floor', name: 'Ringlicht mit Handy', price: 180, fp: [1, 1], art: G =>
        G.line([0.5, 0.5, 2], [0.2, 0.2, 2], ink, 2) + G.line([0.5, 0.5, 2], [0.8, 0.2, 2], ink, 2) + G.line([0.5, 0.5, 2], [0.5, 0.85, 2], ink, 2) +
        G.line([0.5, 0.5, 2], [0.5, 0.5, 92], ink, 2.6) +
        G.at(0.5, 0.5, 96, () => `<circle cx="0" cy="-2" r="19" fill="none" stroke="${OUT}" stroke-width="10"/><circle cx="0" cy="-2" r="19" fill="none" stroke="#fff6e0" stroke-width="6"/>` +
          `<rect x="-5" y="-12" width="10" height="17" rx="2" fill="${ink}" stroke="${OUT}" stroke-width="1"/>${G.rot >= 2 ? '' : '<rect x="-3.4" y="-10" width="6.8" height="12" rx="1" fill="#9dc7d6"/>'}`, [-26, -30, 26, 26]) },
    { id: 'fenster', kind: 'wall', name: 'Fenster mit Vorhang', price: 200, w: 2, h: 76, z: 44, dep: 0.26, art: S => {
        const W = 2 * T;
        return S.box(6, 4, W - 6, 72, 0, 0.1, wood2) +
          S.at(0.1, pr(10, 8, W - 20, 60, '#cde4ee') + pl(`M10 -38H${W - 10}M${W / 2} -8V-68`, wood2, 3) + pl('M14 -60L26 -66M16 -50L34 -61', '#ffffff', 2.4)) +
          S.box(1, 0, W - 1, 4, 0, 0.26, '#e8e1d5') +
          S.box(0, 2, 12, 72, 0.08, 0.2, cream) + S.at(0.2, pl('M5 -12V-64M9 -12V-64', dk(cream, 0.1), 1)) +
          S.box(W - 12, 2, W, 72, 0.08, 0.2, cream) + S.at(0.2, pl(`M${W - 7} -12V-64M${W - 3} -12V-64`, dk(cream, 0.1), 1)) +
          S.box(0, 70, W, 75, 0.1, 0.26, gold);
      } },
    { id: 'sessel', kind: 'floor', sits: null, name: 'Teddy-Sessel', price: 220, fp: [2, 2], top: { z: 26, kind: 'soft' }, art: G =>
        G.box(0.1, 0.1, 4, 1.9, 1.9, 14, '#e8dccb') + G.puff(0, 0, 10, 0.7, 2, 54, cream, { r: 0.22 }) +
        G.puff(0.1, 0, 12, 1.95, 0.5, 38, cream, { r: 0.3 }) + G.puff(0.7, 0.5, 14, 1.9, 1.5, 26, '#f6eee2', { r: 0.2 }) +
        G.puff(0.6, 0.6, 26, 0.95, 1.4, 38, rose, { r: 0.3 }) + G.puff(0.1, 1.5, 12, 1.95, 2, 38, cream, { r: 0.3 }) },
    { id: 'schreibtisch', kind: 'floor', name: 'Gaming-Ecke', price: 260, fp: [1, 3], top: { z: 46, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.18, 0.18, 44, dark) + G.box(0.06, 2.82, 0, 0.18, 2.94, 44, dark) +
        G.box(0.08, 2.1, 0, 0.92, 2.9, 44, wood2) + G.plane('u', 0.92, 2.1, 2.9, 44, () => pr(3, 24, 21, 15, lt(wood2, 0.25), 2) + pr(3, 5, 21, 15, lt(wood2, 0.25), 2) + pc(13.5, 31, 1.5, gold) + pc(13.5, 12, 1.5, gold)) +
        G.box(0.02, 0.02, 44, 1, 3, 48, wood) + G.cyl(0.18, 1.5, 0.1, 48, 54, ink) +
        G.box(0.12, 0.7, 52, 0.26, 2.3, 86, ink) + G.plane('u', 0.26, 0.7, 2.3, 86, () => pr(3, 56, 46, 28, '#bfdccb', 1) + pl('M5 -58L18 -80M14 -58L28 -80', '#ffffff', 2)) +
        G.box(0.62, 1.0, 48, 0.9, 1.9, 51, white) + G.puff(0.7, 2.0, 48, 0.86, 2.2, 52, '#f2a7bf', { r: 0.4 }) },
    { id: 'schminktisch', kind: 'floor', name: 'Schminktisch', price: 300, fp: [1, 2], top: { z: 38, kind: 'table' }, art: G => {
        const bulbs = [0.35, 0.8, 1.25, 1.7].map(v => G.at(0.2, v, 100, () => sc(0, 0, 3, '#fff1bf')) + '').join('');
        return G.box(0.1, 0.1, 0, 0.2, 0.2, 36, gold) + G.box(0.84, 0.1, 0, 0.94, 0.2, 36, gold) + G.box(0.1, 1.0, 0, 1, 1.94, 36, cream) +
          G.plane('u', 1, 1.0, 1.94, 36, () => pr(3, 20, 25, 12, lt(cream, 0), 2) + pr(3, 4, 25, 12, lt(cream, 0), 2) + pc(15, 26, 1.6, gold) + pc(15, 10, 1.6, gold)) +
          G.box(0.08, 0.3, 38, 0.2, 1.7, 104, gold) + G.plane('u', 0.2, 0.3, 1.7, 104, () => pr(3, 45, 39, 56, '#dbe9ec', 3) + pl('M8 -60L20 -92M16 -52L32 -86', '#ffffff', 3)) +
          G.box(0.04, 0.04, 36, 1, 1.96, 40, cream) + G.cyl(0.78, 0.4, 0.07, 40, 52, '#c9555f') + G.cyl(0.5, 1.2, 0.17, 40, 44, lilac) + G.cyl(0.8, 1.55, 0.13, 40, 46, rose) + bulbs;
      } },
    { id: 'sofa', kind: 'floor', name: 'Sofa', price: 320, fp: [2, 4], top: { z: 28, kind: 'soft' }, art: G =>
        G.box(0.1, 0.1, 0, 0.3, 0.3, 6, gold) + G.box(0.1, 3.7, 0, 0.3, 3.9, 6, gold) + G.box(1.7, 0.1, 0, 1.9, 0.3, 6, gold) + G.box(1.7, 3.7, 1.8 > 0 ? 0 : 0, 1.9, 3.9, 6, gold) +
        G.box(0.05, 0.05, 6, 1.95, 3.95, 16, '#92a687') + G.puff(0, 0.1, 14, 0.7, 3.9, 52, sage, { r: 0.12 }) +
        G.puff(0.1, 0, 14, 1.95, 0.55, 38, '#98ac8c', { r: 0.28 }) + G.puff(0.7, 0.55, 16, 1.95, 2.05, 28, lt(sage, 0.12), { r: 0.16 }) + G.puff(0.7, 2.05, 16, 1.95, 3.45, 28, lt(sage, 0.12), { r: 0.16 }) +
        G.puff(0.65, 0.65, 28, 1.05, 1.45, 42, cream, { r: 0.3 }) + G.puff(0.65, 2.55, 28, 1.05, 3.35, 42, rose, { r: 0.3 }) + G.puff(0.1, 3.45, 14, 1.95, 4, 38, '#98ac8c', { r: 0.28 }) },
    { id: 'bett', kind: 'floor', name: 'Himmelbett', price: 450, fp: [4, 2], top: { z: 30, kind: 'soft' }, art: G => {
        const post = (u, v, h) => G.box(u, v, 0, u + 0.14, v + 0.14, h, wood2) + G.cyl(u + 0.07, v + 0.07, 0.1, h, h + 5, gold);
        return post(0, 0, 112) + post(0, 1.86, 112) + G.box(0, 0.14, 8, 0.2, 1.86, 66, wood2) + G.box(0, 0.14, 100, 0.14, 1.86, 106, wood2) + G.box(0, 0, 100, 4, 0.14, 106, wood2) +
          G.plane('u', 0.22, 0.14, 1.86, 66, () => pl('M3 -66V-44Q3 -33 14 -33H' + (1.72 * T - 14) + `Q${1.72 * T - 3} -33 ${1.72 * T - 3} -44V-66`, lt(wood2, 0.3), 2.4)) +
          G.box(0.08, 0.08, 8, 3.96, 1.92, 18, wood) + G.puff(0.2, 0.14, 18, 3.9, 1.86, 28, cream, { r: 0.1 }) +
          G.puff(0.28, 0.2, 28, 0.95, 0.95, 36, white, { r: 0.3 }) + G.puff(0.28, 1.05, 28, 0.95, 1.8, 36, white, { r: 0.3 }) +
          G.puff(1.35, 0.12, 28, 3.92, 1.88, 33, rose, { r: 0.1 }) + G.puff(1.35, 0.12, 33, 1.7, 1.88, 35, lt(rose, 0.35), { r: 0.1 }) +
          G.box(3.84, 0.14, 8, 4, 1.86, 38, wood2) + G.box(3.84, 0, 0, 3.98, 0.14, 118, wood2) + G.cyl(3.91, 0.07, 0.1, 118, 123, gold) +
          G.box(3.84, 1.86, 0, 3.98, 2, 118, wood2) + G.cyl(3.91, 1.93, 0.1, 118, 123, gold) + G.box(3.84, 0, 112, 4, 2, 118, wood2) + G.box(0, 1.86, 112, 4, 2, 118, wood2);
      } }
    ,
    { id: 'bett_birke', kind: 'floor', cat: 'bett', sub: 'Einzelbetten', style: 'skandi', name: 'Birkenbett', price: 280, fp: [4, 2], top: { z: 30, kind: 'soft' }, art: G => birkeBed(G, 2) },
    { id: 'bett_boxspring', kind: 'floor', cat: 'bett', sub: 'Einzelbetten', style: 'modern', name: 'Boxspringbett', price: 340, fp: [4, 2], top: { z: 30, kind: 'soft' }, art: G => boxspringBed(G, 2) },
    { id: 'bett_land', kind: 'floor', cat: 'bett', sub: 'Einzelbetten', style: 'land', name: 'Landhausbett', price: 360, fp: [4, 2], top: { z: 30, kind: 'soft' }, art: G => landBed(G, 2, false) },
    { id: 'bett_samt', kind: 'floor', cat: 'bett', sub: 'Einzelbetten', style: 'girlie', name: 'Samtbett Rosé', price: 300, fp: [4, 2], top: { z: 30, kind: 'soft' }, art: G => samtBed(G, 2) },
    { id: 'dbett_himmel', kind: 'floor', cat: 'bett', sub: 'Doppelbetten', style: 'girlie', name: 'Doppel-Himmelbett', price: 700, fp: [4, 3], top: { z: 30, kind: 'soft' }, art: G => himmelBed(G, 3) },
    { id: 'dbett_birke', kind: 'floor', cat: 'bett', sub: 'Doppelbetten', style: 'skandi', name: 'Doppelbett Birke', price: 520, fp: [4, 3], top: { z: 30, kind: 'soft' }, art: G => birkeBed(G, 3) },
    { id: 'dbett_boxspring', kind: 'floor', cat: 'bett', sub: 'Doppelbetten', style: 'modern', name: 'Boxspring-Doppelbett', price: 640, fp: [4, 3], top: { z: 30, kind: 'soft' }, art: G => boxspringBed(G, 3) },
    { id: 'dbett_eisen', kind: 'floor', cat: 'bett', sub: 'Doppelbetten', style: 'land', name: 'Eisenbett Landhaus', price: 560, fp: [4, 3], top: { z: 30, kind: 'soft' }, art: G => landBed(G, 3, true) },
    { id: 'dbett_samt', kind: 'floor', cat: 'bett', sub: 'Doppelbetten', style: 'girlie', name: 'Samt-Doppelbett Rosé', price: 600, fp: [4, 3], top: { z: 30, kind: 'soft' }, art: G => samtBed(G, 3) },
    // ---------- Bad ----------
    { id: 'badewanne', area: 'bad', kind: 'floor', name: 'Badewanne', price: 420, fp: [2, 4], top: { z: 21, kind: 'water' }, art: G => {
        const tub = '#f8f8f3', chrome = '#cfd8dc';
        const face = (axis, c, a0, a1, z0, z1, f) => G.poly(axis === 'u' ? [[c, a0, z0], [c, a1, z0], [c, a1, z1], [c, a0, z1]] : [[a0, c, z0], [a1, c, z0], [a1, c, z1], [a0, c, z1]], f, 1);
        const foot = (u, v) => G.cyl(u, v, 0.1, 0, 6, gold);
        return foot(0.28, 0.36) + foot(0.28, 3.64) + foot(1.72, 0.36) + foot(1.72, 3.64) +
          G.box(0.04, 0.04, 5, 0.18, 3.96, 28, tub) + G.box(1.82, 0.04, 5, 1.96, 3.96, 28, tub) + G.box(0.04, 0.04, 5, 1.96, 0.18, 28, tub) + G.box(0.04, 3.82, 5, 1.96, 3.96, 28, tub) +
          G.poly([[0.18, 0.18, 21], [1.82, 0.18, 21], [1.82, 3.82, 21], [0.18, 3.82, 21]], '#a9dbe9', 1.2) +
          face('u', 0.18, 0.18, 3.82, 21, 28, '#e3eaea') + face('u', 1.82, 0.18, 3.82, 21, 28, '#c7d1d1') + face('v', 0.18, 0.18, 1.82, 21, 28, '#d3dcdc') + face('v', 3.82, 0.18, 1.82, 21, 28, '#c1cbcb') +
          G.poly([[0.5, 0.45, 21.2], [0.5, 1.9, 21.2], [0.62, 1.9, 21.2], [0.62, 0.45, 21.2]], '#d6f0f6', 0) +
          [[0.8, 1.0, 5], [1.15, 1.7, 3.6], [0.7, 2.4, 5.5], [1.2, 3.0, 3.8], [0.95, 3.4, 3], [1.3, 0.6, 3.2]].map(([u, v, r]) => G.at(u, v, 21.3, () => sc(0, 0, r, '#ffffff') + `<path d="M${-r * 0.4} ${-r * 0.3}q${r * 0.3} ${-r * 0.5} ${r * 0.7} ${-r * 0.2}" stroke="#bfe3ee" stroke-width="1" fill="none"/>`, [-7, -7, 7, 7])).join('') +
          G.cyl(0.1, 3.55, 0.07, 28, 54, chrome) + G.line([0.1, 3.55, 54], [0.1, 3.15, 54], chrome, 3.4) + G.line([0.1, 3.15, 54], [0.1, 3.15, 47], chrome, 3) +
          G.cyl(0.1, 3.8, 0.05, 28, 38, gold) + G.cyl(0.1, 3.3, 0.05, 28, 38, gold);
      } },
    { id: 'dusche', area: 'bad', kind: 'floor', name: 'Duschkabine', price: 380, fp: [2, 2], art: G => {
        const chrome = '#cfd8dc', glass = 'rgba(190,226,238,.34)';
        const drop = (u, v, z) => G.at(u, v, z, () => `<path d="M0 -6Q3 -1 0 1Q-3 -1 0 -6Z" fill="#9fd3e4" stroke="${OUT}" stroke-width="1"/>`, [-4, -8, 4, 2]);
        return G.box(0.04, 0.04, 0, 1.96, 1.96, 5, '#f1f4f4') + G.poly([[0.2, 0.2, 5.2], [1.8, 0.2, 5.2], [1.8, 1.8, 5.2], [0.2, 1.8, 5.2]], '#dfe8ea', 0) +
          G.disc(1.0, 1.0, 0.07, 5.4, '#9aa9ad', 1) +
          G.cyl(0.35, 1.55, 0.08, 5, 20, '#e8a0b4') + G.cyl(0.35, 1.55, 0.04, 20, 24, chrome) + G.cyl(0.58, 1.7, 0.07, 5, 15, '#9dc7de') +
          G.line([0.12, 0.12, 5], [0.12, 0.12, 112], chrome, 3) + G.line([0.12, 0.12, 112], [0.5, 0.5, 112], chrome, 3) + G.cyl(0.5, 0.5, 0.17, 105, 111, chrome, { top: '#e8eef0' }) +
          drop(0.5, 0.5, 90) + drop(0.56, 0.45, 68) + drop(0.45, 0.55, 46) +
          G.poly([[1.96, 0.04, 5], [1.96, 1.96, 5], [1.96, 1.96, 108], [1.96, 0.04, 108]], glass, 1.2) +
          G.poly([[0.04, 1.96, 5], [1.96, 1.96, 5], [1.96, 1.96, 108], [0.04, 1.96, 108]], glass, 1.2) +
          G.line([1.96, 1.0, 12], [1.96, 1.0, 104], chrome, 2) + G.line([1.96, 1.2, 50], [1.96, 1.2, 74], chrome, 2.6) +
          G.box(1.92, 1.92, 5, 2.0, 2.0, 110, chrome) + G.line([1.96, 0.04, 108], [1.96, 1.96, 108], chrome, 3) + G.line([0.04, 1.96, 108], [1.96, 1.96, 108], chrome, 3);
      } },
    { id: 'wc', area: 'bad', kind: 'floor', name: 'Toilette', price: 150, fp: [1, 1], art: G =>
        G.box(0.08, 0.2, 0, 0.36, 0.8, 40, '#fbfbf8') + G.box(0.06, 0.18, 40, 0.38, 0.82, 44, '#f0f3f2') + G.cyl(0.22, 0.5, 0.06, 44, 48, '#cfd8dc') +
        G.cyl(0.62, 0.5, 0.2, 0, 14, '#fbfbf8', { r1: 0.27 }) + G.cyl(0.62, 0.5, 0.33, 14, 24, '#fbfbf8', { r1: 0.35 }) +
        G.disc(0.62, 0.5, 0.35, 24, '#fbfbf8', 1.4) + G.disc(0.64, 0.5, 0.23, 24.3, '#b5d6e2', 1.2) },
    { id: 'waschtisch', area: 'bad', kind: 'floor', name: 'Waschtisch', price: 280, fp: [1, 2], top: { z: 34, kind: 'table' }, art: G => {
        const c = '#f1e9dc', chrome = '#cfd8dc';
        return G.box(0.06, 0.06, 0, 0.94, 1.94, 30, c) +
          G.plane('u', 0.94, 0.06, 1.94, 30, () => pr(3, 3, 25, 24, lt(c, 0.3), 2) + pr(31, 3, 25, 24, lt(c, 0.3), 2) + pc(24, 15, 1.6, gold) + pc(34, 15, 1.6, gold)) +
          G.box(0.02, 0.02, 30, 1.0, 1.98, 34, '#fbfbf8') +
          G.disc(0.58, 1.0, 0.36, 34.2, '#e2ecef', 1.2) + G.disc(0.6, 1.0, 0.27, 34.4, '#b5d6e2', 1) +
          G.cyl(0.14, 1.0, 0.05, 34, 46, chrome) + G.line([0.14, 1.0, 46], [0.38, 1.0, 46], chrome, 3) + G.cyl(0.14, 0.75, 0.04, 34, 40, gold) + G.cyl(0.14, 1.25, 0.04, 34, 40, gold);
      } },
    { id: 'waschmaschine', area: 'bad', kind: 'floor', name: 'Waschmaschine', price: 300, fp: [1, 1], top: { z: 46, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.94, 0.94, 46, '#f4f6f6') +
        G.plane('u', 0.94, 0.06, 0.94, 46, () => pr(3, 36, 22, 7, '#dfe6e8', 2) + pc(8, 39.5, 1.8, '#9aa9ad') + pc(20, 39.5, 1.8, '#9aa9ad') + pc(13.5, 18, 11, '#e6ecee') + pc(13.5, 18, 8, '#8fb8c8') + pc(11, 21, 2.4, '#d3eaf2') + pl('M7 -12Q13 -8 20 -13', '#6fb0c8', 1.6)) },
    { id: 'waeschekorb', area: 'bad', kind: 'floor', name: 'Wäschekorb', price: 60, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.33, 0, 8, '#dcbf8f', { r1: 0.34 }) + G.cyl(0.5, 0.5, 0.34, 8, 16, '#c9a874', { r1: 0.355 }) + G.cyl(0.5, 0.5, 0.355, 16, 24, '#dcbf8f', { r1: 0.37 }) + G.cyl(0.5, 0.5, 0.37, 24, 32, '#c9a874', { r1: 0.38, top: '#a98a58' }) +
        G.puff(0.26, 0.26, 31, 0.72, 0.72, 37, '#f2c9cf', { r: 0.4 }) + G.puff(0.36, 0.34, 35, 0.74, 0.68, 40, '#cfe6ee', { r: 0.4 }) },
    { id: 'badregal', area: 'bad', kind: 'floor', name: 'Handtuchregal', price: 190, fp: [1, 1], top: { z: 100, kind: 'table' }, art: G => {
        const c = '#f1e9dc';
        return G.box(0.1, 0.1, 0, 0.9, 0.9, 4, c) + G.box(0.1, 0.1, 4, 0.9, 0.18, 96, c) + G.box(0.1, 0.82, 4, 0.9, 0.9, 96, c) +
          G.box(0.1, 0.18, 30, 0.9, 0.82, 33, c) + G.box(0.1, 0.18, 62, 0.9, 0.82, 65, c) +
          G.puff(0.2, 0.22, 4, 0.8, 0.78, 14, '#9fcbd9', { r: 0.2 }) + G.puff(0.2, 0.22, 14, 0.8, 0.78, 24, '#f2c9cf', { r: 0.2 }) + G.puff(0.24, 0.26, 24, 0.78, 0.74, 30, '#fbf6ef', { r: 0.2 }) +
          G.cyl(0.35, 0.34, 0.1, 33, 51, '#9fcbd9') + G.cyl(0.35, 0.66, 0.1, 33, 51, '#f2c9cf') + G.cyl(0.62, 0.5, 0.1, 33, 51, '#fbf6ef') +
          G.cyl(0.5, 0.35, 0.09, 65, 80, '#e8a0b4') + G.cyl(0.5, 0.62, 0.07, 65, 77, '#a9d8e6') +
          G.box(0.08, 0.08, 96, 0.92, 0.92, 100, c);
      } },
    { id: 'seife', area: 'bad', kind: 'floor', sits: 'table', name: 'Seife und Zahnbecher', price: 25, fp: [1, 1], art: G =>
        G.cyl(0.28, 0.3, 0.1, 0, 16, '#a9d8e6') + G.cyl(0.28, 0.3, 0.035, 16, 22, '#cfd8dc') + G.line([0.28, 0.3, 22], [0.4, 0.3, 22], '#cfd8dc', 2) +
        G.cyl(0.7, 0.7, 0.12, 0, 13, '#f2c9cf', { r1: 0.14 }) + G.line([0.68, 0.7, 12], [0.72, 0.7, 24], '#9fcbd9', 1.8) + G.line([0.72, 0.66, 12], [0.7, 0.62, 22], '#e8a0b4', 1.8) },
    { id: 'badeente', area: 'bad', kind: 'floor', sits: 'water', name: 'Badeente', price: 40, fp: [1, 1], art: G =>
        G.at(0.5, 0.5, 0, () => se(2, -8, 11, 7.5, '#ffd54a') + sp('M13 -9Q19 -11 19 -15Q15 -14 11 -12Z', '#ffd54a') + se(-6, -17, 6, 5.8, '#ffd54a') + sp('M-11 -18L-17 -16L-11 -14Z', '#f08a3a') + sc(-8, -19, 1.1, ink) + sp('M-3 -8Q4 -3 11 -9', '#f2bd2e'), [-18, -24, 20, 2]) },
    { id: 'badematte', area: 'bad', kind: 'rug', name: 'Badematte Wellen', price: 70, fp: [2, 3], art: () => {
        const r = (f, w) => `<rect x="0.1" y="0.1" width="1.8" height="2.8" rx="0.4" fill="${f}" stroke="${w ? OUT : 'none'}" stroke-width="${w || 0}" ${PS}/>`;
        return `<g transform="matrix(${HW} ${HH} ${-HW} ${HH} 0 0)">${r(OUT, 3.4)}${r('#9fcbd9', 0)}${[0.55, 1.0, 1.45, 1.9, 2.35].map((v, k) => `<rect x="0.3" y="${v - 0.07}" width="1.4" height="0.14" rx="0.07" fill="${k % 2 ? '#d6edf3' : '#fbf6ef'}"/>`).join('')}</g>`;
      } },
    { id: 'badeteppich', area: 'bad', kind: 'rug', name: 'Runder Badeteppich', price: 80, fp: [2, 2], art: () => {
        const c = (rr, f, w) => `<circle cx="1" cy="1" r="${rr}" fill="${f}" stroke="${w ? OUT : 'none'}" stroke-width="${w || 0}" ${PS}/>`;
        return `<g transform="matrix(${HW} ${HH} ${-HW} ${HH} 0 0)">${c(0.93, OUT, 3.4)}${c(0.93, '#f2c9cf', 0)}${c(0.66, '#f9e1e3', 0)}${c(0.36, '#f2c9cf', 0)}</g>`;
      } },
    { id: 'badspiegel', area: 'bad', kind: 'wall', name: 'Spiegel mit Leuchten', price: 140, w: 2, h: 62, z: 70, dep: 0.22, art: S => {
        const W = 2 * T;
        return S.box(4, 2, W - 4, 54, 0, 0.06, '#e4ecef') + S.at(0.06, pr(8, 6, W - 16, 44, '#cfe5ec', 4) + pl('M14 -40L26 -12M24 -42L32 -26', '#ffffff', 2.6)) +
          S.box(10, 54, W - 10, 60, 0, 0.22, '#cfd8dc') + S.at(0.11, pc(18, 61, 3.2, '#fff1bf') + pc(W / 2, 61, 3.2, '#fff1bf') + pc(W - 18, 61, 3.2, '#fff1bf'));
      } },
    { id: 'handtuchhalter', area: 'bad', kind: 'wall', name: 'Handtücher an der Stange', price: 70, w: 2, h: 48, z: 66, dep: 0.2, art: S => {
        const W = 2 * T;
        return S.box(2, 36, 7, 44, 0, 0.14, gold) + S.box(W - 7, 36, W - 2, 44, 0, 0.14, gold) + S.box(4, 38, W - 4, 42, 0.1, 0.17, STEEL) +
          S.box(10, 6, 34, 40, 0.12, 0.2, '#9fcbd9') + S.at(0.2, pr(10, 28, 24, 4, '#fbf6ef') + pr(10, 20, 24, 3, '#fbf6ef')) +
          S.box(36, 10, 54, 40, 0.12, 0.2, '#f2c9cf') + S.at(0.2, pr(36, 28, 18, 4, '#fbf6ef'));
      } },
    { id: 'wandschrank', area: 'bad', kind: 'wall', name: 'Spiegelschrank', price: 150, w: 2, h: 52, z: 76, dep: 0.33, art: S => {
        const W = 2 * T;
        return S.box(3, 2, W - 3, 48, 0, 0.3, '#f1e9dc') + S.at(0.3, pr(7, 6, W - 14, 38, '#cfe5ec', 2) + pl('M12 -36L22 -12', '#ffffff', 2.4) + pc(W - 13, 25, 2.2, gold)) +
          S.box(1, 48, W - 1, 52, 0, 0.33, '#e2d6c4');
      } },
    { id: 'meeresbild', area: 'bad', kind: 'wall', name: 'Meeresbild', price: 80, w: 2, h: 44, z: 80, dep: 0.08, art: S => {
        const W = 2 * T;
        return S.box(4, 2, W - 4, 42, 0, 0.08, wood2) + S.at(0.08, pr(8, 6, W - 16, 32, '#bfe3ee') + pp('M8 -12Q16 -20 24 -12T40 -12T54 -12V-6H8Z', '#8cc7d6', 1) +
          pl('M8 -24Q16 -30 24 -24T40 -24T54 -24', '#ffffff', 1.8) + pp('M18 -18Q26 -26 34 -18Q26 -11 18 -18Z M34 -18L40 -23L40 -13Z', '#f0a05a') + pc(21, 18, 1, ink) +
          pp('M40 -30Q45 -35 50 -30Q45 -25 40 -30Z M50 -30L54 -33L54 -27Z', '#f2c9cf'));
      } },
    { id: 'milchfenster', area: 'bad', kind: 'wall', name: 'Fenster mit Milchglas', price: 180, w: 2, h: 62, z: 62, dep: 0.26, art: S => {
        const W = 2 * T;
        return S.box(5, 2, W - 5, 58, 0, 0.1, '#f5f5f2') +
          S.at(0.1, pr(9, 6, W - 18, 48, '#dcecf0') + pc(20, 40, 5, 'rgba(255,255,255,.55)') + pc(34, 26, 7, 'rgba(255,255,255,.5)') + pc(44, 42, 3.5, 'rgba(255,255,255,.6)') + pc(22, 16, 3, 'rgba(255,255,255,.6)') +
            pl(`M9 -30H${W - 9}`, '#e2e8e8', 3) + pc(W - 14, 30, 2, '#cfd8dc')) +
          S.box(1, 0, W - 1, 4, 0, 0.26, '#e8e1d5');
      } },
    { id: 'herd', area: 'kueche', kind: 'floor', name: 'Herd mit Backofen', price: 320, fp: [1, 1], top: { z: 36, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.94, 0.94, 36, '#dfe4e5') + G.plane('u', 0.94, 0.06, 0.94, 36, () => pr(3, 4, 21, 17, '#3a3438', 2) + pl('M7 -17L12 -9', '#8a8288', 2) + pr(3, 24, 21, 2.4, STEEL, 1) + pc(6, 31, 1.7, '#8a8288') + pc(13.5, 31, 1.7, '#8a8288') + pc(21, 31, 1.7, '#8a8288')) +
        [[0.3, 0.3], [0.3, 0.7], [0.7, 0.3], [0.7, 0.7]].map(([u, v]) => G.disc(u, v, 0.15, 36.3, '#3a3438', 1.2)).join('') + G.disc(0.7, 0.7, 0.07, 36.4, '#d9575f', 0) },
    { id: 'spuele', area: 'kueche', kind: 'floor', name: 'Spüle', price: 280, fp: [1, 2], top: { z: 36, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.94, 1.94, 32, KC) + G.plane('u', 0.94, 0.06, 1.94, 32, kdoors(2, 32, KC)) + G.box(0.02, 0.02, 32, 1, 1.98, 36, CTOP) +
        G.poly([[0.18, 0.25, 36.2], [0.82, 0.25, 36.2], [0.82, 1.1, 36.2], [0.18, 1.1, 36.2]], STEEL, 1.2) + G.poly([[0.26, 0.33, 36.4], [0.74, 0.33, 36.4], [0.74, 1.02, 36.4], [0.26, 1.02, 36.4]], '#9fb4bb', 0.8) +
        G.cyl(0.14, 1.45, 0.05, 36, 52, STEEL) + G.line([0.14, 1.45, 52], [0.4, 1.45, 52], STEEL, 3.2) + G.cyl(0.14, 1.7, 0.04, 36, 42, gold) },
    { id: 'unterschrank', area: 'kueche', kind: 'floor', name: 'Küchenschrank', price: 160, fp: [1, 2], top: { z: 36, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.94, 1.94, 32, KC) + G.plane('u', 0.94, 0.06, 1.94, 32, () => kdrawers(1, 12, KC)(58) + `<g transform="translate(0 -12)">${kdoors(2, 20, KC)(58)}</g>`) + G.box(0.02, 0.02, 32, 1, 1.98, 36, CTOP) },
    { id: 'kuehlschrank', area: 'kueche', kind: 'floor', name: 'Kühlschrank', price: 360, fp: [1, 1], top: { z: 104, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.94, 0.94, 104, '#f3f6f6') + G.plane('u', 0.94, 0.06, 0.94, 104, () => pl('M3 -60H25', '#a9b5b8', 1.4) + pr(21, 66, 3, 22, STEEL, 1.5) + pr(21, 34, 3, 18, STEEL, 1.5) + pr(6, 82, 8, 8, '#f2c9cf', 1) + pr(14, 90, 6, 6, '#9fcbd9', 1) + pr(8, 40, 8, 10, '#fff1bf', 1)) },
    { id: 'hochschrank', area: 'kueche', kind: 'floor', name: 'Vorratsschrank', price: 200, fp: [1, 1], top: { z: 104, kind: 'table' }, art: G =>
        G.box(0.06, 0.06, 0, 0.94, 0.94, 104, KC) + G.plane('u', 0.94, 0.06, 0.94, 104, () => pr(3, 54, 21, 46, lt(KC, 0.22), 2) + pr(3, 3, 21, 48, lt(KC, 0.22), 2) + pc(21.5, 52, 1.6, gold) + pc(21.5, 78, 1.6, gold)) },
    { id: 'kochinsel', area: 'kueche', kind: 'floor', name: 'Kücheninsel', price: 400, fp: [2, 3], top: { z: 38, kind: 'table' }, art: G =>
        G.box(0.1, 0.1, 0, 1.9, 2.9, 34, '#c9a77f') +
        G.plane('u', 1.9, 0.1, 2.9, 34, kdoors(3, 34, '#c9a77f')) + G.plane('v', 2.9, 0.1, 1.9, 34, kdrawers(2, 30, '#c9a77f')) +
        G.plane('u', 0.08, 0.1, 2.9, 34, kdoors(3, 34, '#c9a77f')) + G.plane('v', 0.08, 0.1, 1.9, 34, kdrawers(2, 30, '#c9a77f')) +
        G.box(0.0, 0.0, 34, 2, 3, 38, CTOP) },
    { id: 'esstisch', area: 'kueche', kind: 'floor', name: 'Esstisch', price: 300, fp: [2, 4], top: { z: 44, kind: 'table' }, art: G =>
        G.box(0.12, 0.12, 0, 0.26, 0.26, 40, wood2) + G.box(1.74, 0.12, 0, 1.88, 0.26, 40, wood2) + G.box(0.12, 3.74, 0, 0.26, 3.88, 40, wood2) + G.box(1.74, 3.74, 0, 1.88, 3.88, 40, wood2) +
        G.box(0.04, 0.04, 38, 1.96, 3.96, 44, wood) + G.poly([[0.8, 0.3, 44.2], [1.2, 0.3, 44.2], [1.2, 3.7, 44.2], [0.8, 3.7, 44.2]], terra, 0.8) },
    { id: 'stuhl', area: 'kueche', kind: 'floor', name: 'Stuhl', price: 70, fp: [1, 1], top: { z: 26, kind: 'soft' }, art: G =>
        G.box(0.14, 0.14, 0, 0.24, 0.24, 22, wood2) + G.box(0.76, 0.14, 0, 0.86, 0.24, 22, wood2) + G.box(0.14, 0.76, 0, 0.24, 0.86, 22, wood2) + G.box(0.76, 0.76, 0, 0.86, 0.86, 22, wood2) +
        G.box(0.1, 0.1, 22, 0.9, 0.9, 25, wood) + G.puff(0.2, 0.2, 25, 0.86, 0.86, 29, rose, { r: 0.3 }) +
        G.box(0.1, 0.12, 25, 0.2, 0.22, 62, wood2) + G.box(0.1, 0.78, 25, 0.2, 0.88, 62, wood2) + G.box(0.1, 0.12, 44, 0.18, 0.88, 56, wood) + G.box(0.1, 0.12, 58, 0.2, 0.88, 63, wood) },
    { id: 'barhocker', area: 'kueche', kind: 'floor', name: 'Barhocker', price: 60, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.26, 0, 2, STEEL, { r1: 0.24 }) + G.cyl(0.5, 0.5, 0.05, 2, 38, STEEL) + G.disc(0.5, 0.5, 0.2, 15, STEEL, 1.6) + G.cyl(0.5, 0.5, 0.32, 36, 44, terra, { r1: 0.33, top: lt(terra, 0.25) }) },
    { id: 'muelleimer', area: 'kueche', kind: 'floor', name: 'Treteimer', price: 40, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.27, 0, 30, STEEL, { r1: 0.26 }) + G.cyl(0.5, 0.5, 0.285, 30, 35, KC, { r1: 0.27, top: lt(KC, 0.25) }) + G.cyl(0.5, 0.5, 0.05, 35, 39, STEEL) },
    { id: 'kaffeemaschine', area: 'kueche', kind: 'floor', sits: 'table', name: 'Kaffeemaschine', price: 60, fp: [1, 1], art: G =>
        G.box(0.15, 0.2, 0, 0.85, 0.8, 5, '#54504f') + G.box(0.15, 0.2, 5, 0.35, 0.8, 38, '#6a6567') + G.box(0.15, 0.2, 30, 0.8, 0.8, 40, '#54504f') +
        G.cyl(0.58, 0.5, 0.15, 5, 20, '#c9a77f', { r1: 0.17, top: '#8a5a3a' }) + G.at(0.7, 0.72, 34, () => sc(0, 0, 1.6, '#d9575f'), [-3, -3, 3, 3]) },
    { id: 'obstschale', area: 'kueche', kind: 'floor', sits: 'table', name: 'Obstschale', price: 30, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.3, 0, 8, wood2, { r1: 0.38 }) + G.at(0.5, 0.5, 8, () => sc(-9, -6, 6.2, '#d9575f') + sc(5, -7, 6.2, '#f0a05a') + sc(-2, -13, 5.8, '#9fcb6a') + sp('M7 -12Q14 -18 17 -9Q12 -6 7 -12Z', '#ffd54a'), [-18, -22, 20, 2]) },
    { id: 'kuechenwaage', area: 'kueche', kind: 'floor', sits: 'table', name: 'Küchenwaage', price: 50, fp: [1, 1], art: G =>
        G.box(0.12, 0.12, 0, 0.88, 0.88, 8, CTOP) + G.plane('u', 0.88, 0.12, 0.88, 8, () => pr(5, 2, 14, 4, '#cfe3cf', 1)) + G.cyl(0.5, 0.5, 0.28, 8, 18, STEEL, { r1: 0.34, top: '#9fb4bb' }) },
    { id: 'messbecher', area: 'kueche', kind: 'floor', sits: 'table', name: 'Messbecher', price: 30, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.2, 0, 28, '#dcecf1', { r1: 0.23, top: '#9fd3e4' }) + G.at(0.5, 0.5, 0, () => [6, 12, 18, 24].map(y => `<path d="M-2 ${-y}H3" stroke="#4f8fa8" stroke-width="1.2"/>`).join('') + `<path d="M9 -22Q16 -22 16 -14Q16 -8 9 -8" fill="none" stroke="${OUT}" stroke-width="2.2"/>`, [-10, -30, 18, 2]) },
    { id: 'kraeuter', area: 'kueche', kind: 'floor', sits: 'table', name: 'Kräutertöpfe', price: 40, fp: [1, 1], art: G =>
        [[0.28, 0.3], [0.7, 0.38], [0.44, 0.74]].map(([u, v], k) => G.cyl(u, v, 0.12, 0, 11, terra, { r1: 0.15, top: '#6b4a35' }) + G.at(u, v, 11, () => [[-4, 12, '#6e9a68'], [4, 14, '#7fb078'], [0, 18, '#8bbd84']].map(([x, h, c]) => leaf(x, 0, h, x * 4, c)).join(''), [-12, -22, 12, 2])).join('') },
    { id: 'laeufer', area: 'kueche', kind: 'rug', name: 'Küchenläufer', price: 90, fp: [2, 4], art: () => {
        const r = (f, w) => `<rect x="0.1" y="0.1" width="1.8" height="3.8" rx="0.15" fill="${f}" stroke="${w ? OUT : 'none'}" stroke-width="${w || 0}" ${PS}/>`;
        return `<g transform="matrix(${HW} ${HH} ${-HW} ${HH} 0 0)">${r(OUT, 3.4)}${r('#d79a7a', 0)}${[0.35, 0.8, 1.25].map(u => `<rect x="${u}" y="0.1" width="0.14" height="3.8" fill="${u > 0.5 && u < 1 ? '#fbf6ef' : '#f2d8b8'}"/>`).join('')}<rect x="0.1" y="0.1" width="1.8" height="0.14" fill="#fbf6ef"/><rect x="0.1" y="3.76" width="1.8" height="0.14" fill="#fbf6ef"/></g>`;
      } },
    { id: 'haengeschrank', area: 'kueche', kind: 'wall', name: 'Hängeschrank', price: 130, w: 2, h: 46, z: 98, dep: 0.64, art: S => {
        const W = 2 * T, dc = lt(KC, 0.22);
        return S.box(2, 0, W - 2, 46, 0, 0.58, KC) + S.box(5, 4, W / 2 - 2, 42, 0.58, 0.64, dc) + S.box(W / 2 + 2, 4, W - 5, 42, 0.58, 0.64, dc) +
          S.at(0.64, pc(W / 2 - 6, 12, 1.6, gold) + pc(W / 2 + 6, 12, 1.6, gold));
      } },
    { id: 'dunstabzug', area: 'kueche', kind: 'wall', name: 'Dunstabzugshaube', price: 150, w: 2, h: 44, z: 104, dep: 0.7, art: S => {
        const W = 2 * T, xe = S.sx > 0 ? 8 : W - 8, slope = t => [2 + 22 * t, 0.7 - 0.4 * t];
        const a = slope(0.02), b = slope(0.14), k = slope(0.45);
        return S.poly([[xe, 2, 0], [xe, 24, 0], [xe, 24, 0.3], [xe, 2, 0.7]], dk(STEEL, 0.2)) +
          S.poly([[8, 2, 0.7], [W - 8, 2, 0.7], [W - 8, 24, 0.3], [8, 24, 0.3]], '#dfe4e5') +
          S.poly([[16, a[0], a[1]], [W - 16, a[0], a[1]], [W - 16, b[0], b[1]], [16, b[0], b[1]]], '#fff1bf', 1) +
          S.at(k[1], pc(W / 2 - 8, k[0], 1.4, '#8a8288') + pc(W / 2 + 8, k[0], 1.4, '#8a8288')) +
          S.box(20, 24, W - 20, 44, 0, 0.3, '#dfe4e5');
      } },
    { id: 'wanduhr', area: 'kueche', kind: 'wall', name: 'Wanduhr', price: 60, w: 1, h: 30, z: 100, dep: 0.12, art: S => {
        const ticks = [0, 90, 180, 270].map(a => `<path d="M15 -${15 + 10}V-${15 + 8}" stroke="${ink}" stroke-width="1.6" transform="rotate(${a} 15 -15)"/>`).join('');
        return S.disc(15.5, 15, 13.5, 0, 0.1, dk(gold, 0.3)) + S.at(0.1, pc(15.5, 15, 13.5, gold) + pc(15.5, 15, 11, cream) + ticks + pl('M15.5 -15V-23M15.5 -15L22 -12', ink, 1.8) + pc(15.5, 15, 1.4, ink));
      } },
    { id: 'pfannenleiste', area: 'kueche', kind: 'wall', name: 'Pfannen und Kellen', price: 80, w: 3, h: 46, z: 88, dep: 0.24, art: S => {
        const W = 3 * T;
        return S.box(4, 36.5, 9, 43, 0, 0.05, STEEL) + S.box(W - 9, 36.5, W - 4, 43, 0, 0.05, STEEL) + S.box(4, 38, W - 4, 41.5, 0.04, 0.12, STEEL) +
          S.at(0.14, pl('M20 -38V-30M50 -38V-30M76 -38V-30', STEEL, 1.6) + pl('M20 -30V-18', ink, 2) + pl('M50 -30V-12', ink, 2.4) + pl('M76 -30V-8', ink, 2.4)) +
          S.disc(20, 9, 11, 0.14, 0.2, '#2f2b2e') + S.at(0.2, sc(20, -9, 11, '#54504f') + sc(20, -9, 7.5, '#6a6567')) +
          S.at(0.16, se(50, -7, 5.5, 7, '#cfd8dc') + pp('M70 -5H82L80 -12H72Z', '#c9a77f'));
      } },
    { id: 'gewuerzregal', area: 'kueche', kind: 'wall', name: 'Gewürzregal', price: 70, w: 2, h: 40, z: 92, dep: 0.3, art: S => {
        const W = 2 * T, board = z => S.box(3, z, W - 3, z + 3, 0, 0.3, wood2),
          jar = (x, z, h, c, lid) => S.box(x, z, x + 8, z + h, 0.06, 0.2, c) + S.box(x - 0.5, z + h, x + 8.5, z + h + 3, 0.05, 0.21, lid);
        return board(0) + jar(11, 3, 11, '#fbf6ef', gold) + jar(24, 3, 13, '#a9d8e6', gold) + jar(38, 3, 10, '#f2c9cf', gold) +
          board(18) + jar(9, 21, 11, '#d79a7a', ink) + jar(21, 21, 13, '#e8c76a', ink) + jar(33, 21, 10, '#9fcb6a', ink) + jar(45, 21, 12, '#d9575f', ink) +
          board(36);
      } },
    // ---------- Wohnzimmer ----------
    { id: 'couchtisch', area: 'wohn', kind: 'floor', name: 'Couchtisch', price: 120, fp: [1, 2], top: { z: 22, kind: 'table' }, art: G =>
        [[0.1, 0.1], [0.1, 1.76], [0.78, 0.1], [0.78, 1.76]].map(([u, v]) => G.box(u, v, 0, u + 0.12, v + 0.14, 18, wood2)).join('') +
        G.box(0.14, 0.14, 6, 0.86, 1.86, 8, wood) + G.box(0.3, 0.4, 8, 0.7, 0.95, 12, rose) + G.box(0.34, 0.45, 12, 0.66, 0.9, 14, cream) +
        G.box(0.04, 0.04, 18, 0.96, 1.96, 22, wood) + G.poly([[0.16, 0.16, 22.2], [0.84, 0.16, 22.2], [0.84, 1.84, 22.2], [0.16, 1.84, 22.2]], '#cfe5ec', 0.8) },
    { id: 'tvboard', area: 'wohn', kind: 'floor', name: 'Fernseher mit TV-Board', price: 380, fp: [1, 3], art: G =>
        [[0.1, 0.1], [0.1, 2.76], [0.78, 0.1], [0.78, 2.76]].map(([u, v]) => G.box(u, v, 0, u + 0.12, v + 0.14, 6, dark)).join('') +
        G.box(0.06, 0.06, 6, 0.94, 2.94, 26, wood) +
        G.plane('u', 0.94, 0.06, 2.94, 26, () => [0, 1, 2].map(k => pr(4 + k * 29, 9, 27, 14, lt(wood, 0.22), 2) + pc(8 + k * 29 + (k % 2 ? 0 : 15), 16, 1.6, gold)).join('')) +
        G.box(0.4, 1.2, 26, 0.62, 1.8, 29, ink) + G.box(0.38, 0.3, 29, 0.5, 2.7, 74, '#2e2a30') +
        G.plane('u', 0.5, 0.36, 2.64, 74, len => pr(2, 32, len - 4, 40, '#7fb6d6', 1) + pp(`M2 -32L2 -48Q${len * 0.25} -58 ${len * 0.45} -44T${len - 2} -50L${len - 2} -32Z`, '#8cc29a', 1) + pc(len * 0.72, 62, 4.5, '#fff1bf') + pp(`M2 -32H${len - 2}V-37Q${len / 2} -42 2 -37Z`, '#5fa0b8', 0)) },
    { id: 'sideboard', area: 'wohn', kind: 'floor', name: 'Sideboard', price: 260, fp: [1, 3], top: { z: 36, kind: 'table' }, art: G =>
        [[0.1, 0.1], [0.1, 2.76], [0.78, 0.1], [0.78, 2.76]].map(([u, v]) => G.box(u, v, 0, u + 0.12, v + 0.14, 10, dark)).join('') +
        G.box(0.06, 0.06, 10, 0.94, 2.94, 32, '#e4d3bb') + G.box(0.02, 0.02, 32, 0.98, 2.98, 36, wood) +
        G.plane('u', 0.94, 0.06, 2.94, 32, () => [0, 1, 2].map(k => pr(3 + k * 29.5, 13, 27, 16, lt('#e4d3bb', 0.3), 2) + pc(k === 1 ? 6 + 29.5 : 6 + k * 29.5 + 18, 21, 1.7, gold)).join('')) },
    { id: 'stehlampe', area: 'wohn', kind: 'floor', name: 'Stehlampe', price: 140, fp: [1, 1], art: G =>
        G.cyl(0.5, 0.5, 0.22, 0, 3, dark, { top: lt(dark, 0.2) }) + G.line([0.5, 0.5, 3], [0.5, 0.5, 88], gold, 2.4) +
        G.cyl(0.5, 0.5, 0.34, 86, 112, cream, { r1: 0.22, top: '#fff1c9' }) },
    { id: 'vitrine', area: 'wohn', kind: 'floor', name: 'Vitrine', price: 340, fp: [1, 2], art: G =>
        G.box(0.06, 0.14, 0, 0.14, 1.86, 100, '#a9876c') + G.box(0.06, 0.06, 0, 0.94, 0.14, 100, wood2) + G.box(0.06, 1.86, 0, 0.94, 1.94, 100, wood2) +
        G.box(0.04, 0.04, 0, 0.96, 1.96, 6, wood2) + G.box(0.04, 0.04, 96, 0.96, 1.96, 101, wood2) +
        G.box(0.14, 0.14, 33, 0.94, 1.86, 35, '#cfe5ec') + G.box(0.14, 0.14, 65, 0.94, 1.86, 67, '#cfe5ec') +
        G.cyl(0.5, 0.5, 0.13, 6, 24, blue, { r1: 0.1, top: dk(blue, 0.2) }) + G.cyl(0.5, 1.3, 0.1, 6, 16, rose) + G.box(0.3, 1.5, 6, 0.6, 1.75, 12, gold) +
        G.cyl(0.5, 1.4, 0.14, 35, 49, cream, { r1: 0.08 }) + G.box(0.3, 0.3, 35, 0.7, 0.8, 41, sage) + G.cyl(0.5, 0.6, 0.1, 41, 56, lilac, { r1: 0.07 }) +
        G.cyl(0.5, 0.5, 0.12, 67, 83, terra, { r1: 0.15 }) + G.box(0.3, 1.2, 67, 0.7, 1.7, 75, rose) +
        G.plane('u', 0.94, 0.14, 1.86, 96, len => `<rect x="2" y="-94" width="${len - 4}" height="90" fill="rgba(255,255,255,.18)"/><path d="M8 -90L22 -60M16 -90L30 -62" stroke="rgba(255,255,255,.6)" stroke-width="2.4" stroke-linecap="round"/>`) },
    { id: 'zweisitzer', area: 'wohn', kind: 'floor', name: 'Samtsofa', price: 420, fp: [2, 3], top: { z: 28, kind: 'soft' }, art: G =>
        [[0.1, 0.1], [0.1, 2.7], [1.7, 0.1], [1.7, 2.7]].map(([u, v]) => G.box(u, v, 0, u + 0.2, v + 0.2, 6, gold)).join('') +
        G.box(0.05, 0.05, 6, 1.95, 2.95, 16, '#5d8d97') + G.puff(0, 0.1, 14, 0.7, 2.9, 54, '#6f9fa8', { r: 0.12 }) +
        G.puff(0.1, 0, 14, 1.95, 0.55, 38, '#659aa5', { r: 0.28 }) + G.puff(0.7, 0.55, 16, 1.95, 1.5, 28, '#7db0b9', { r: 0.16 }) + G.puff(0.7, 1.5, 16, 1.95, 2.45, 28, '#7db0b9', { r: 0.16 }) +
        G.puff(0.65, 0.65, 28, 1.05, 1.3, 42, '#f2d9a6', { r: 0.3 }) + G.puff(0.65, 1.7, 28, 1.05, 2.35, 42, cream, { r: 0.3 }) + G.puff(0.1, 2.45, 14, 1.95, 3, 38, '#659aa5', { r: 0.28 }) },
    { id: 'ohrensessel', area: 'wohn', kind: 'floor', name: 'Ohrensessel', price: 280, fp: [2, 2], top: { z: 26, kind: 'soft' }, art: G =>
        [[0.15, 0.15], [0.15, 1.65], [1.65, 0.15], [1.65, 1.65]].map(([u, v]) => G.box(u, v, 0, u + 0.2, v + 0.2, 6, wood2)).join('') +
        G.box(0.1, 0.1, 6, 1.9, 1.9, 14, '#c4805f') + G.puff(0, 0.1, 10, 0.65, 1.9, 66, '#d79a7a', { r: 0.2 }) +
        G.puff(0.05, 0, 36, 1.0, 0.45, 70, '#c98a6a', { r: 0.3 }) + G.puff(0.05, 1.55, 36, 1.0, 2, 70, '#c98a6a', { r: 0.3 }) +
        G.puff(0.1, 0, 12, 1.95, 0.5, 38, '#cf8f6f', { r: 0.28 }) + G.puff(0.1, 1.5, 12, 1.95, 2, 38, '#cf8f6f', { r: 0.28 }) +
        G.puff(0.65, 0.5, 14, 1.9, 1.5, 28, '#e1a98a', { r: 0.18 }) },
    { id: 'kamin', area: 'wohn', kind: 'floor', name: 'Kamin', price: 520, fp: [1, 3], top: { z: 46, kind: 'table' }, art: G =>
        G.box(0.1, 0.1, 0, 0.96, 2.9, 40, '#d6c9b8') + G.box(0.02, 0, 40, 1.02, 3, 46, wood) +
        G.plane('u', 0.96, 0.1, 2.9, 40, len => {
          const bricks = [8, 16, 24, 32].map((z, k) => pl(`M2 -${z}H${len - 2}`, '#bfb09c', 1)).join('') + [10, 30, 50, 70].map(x => pl(`M${x} -2V-8M${x + 12} -9V-16M${x} -17V-24M${x + 12} -25V-32M${x} -33V-39`, '#bfb09c', 1)).join('');
          return bricks + pr(16, 4, len - 32, 28, '#2b2328', 3) + pp(`M${len / 2 - 14} -8Q${len / 2 - 20} -22 ${len / 2 - 8} -26Q${len / 2 - 8} -18 ${len / 2 - 2} -30Q${len / 2 + 8} -22 ${len / 2 + 6} -18Q${len / 2 + 18} -22 ${len / 2 + 14} -8Z`, '#f2a24c', 1) +
            pp(`M${len / 2 - 6} -8Q${len / 2 - 10} -16 ${len / 2 - 2} -20Q${len / 2 + 4} -14 ${len / 2 + 7} -8Z`, '#ffd678', 0) + pr(22, 4, len - 44, 4, '#8a6a55', 2);
        }) },
    { id: 'aquarium', area: 'wohn', kind: 'floor', name: 'Aquarium', price: 450, fp: [1, 2], art: G =>
        G.box(0.06, 0.06, 0, 0.94, 1.94, 30, dark) + G.plane('u', 0.94, 0.06, 1.94, 30, () => pr(4, 6, 24, 20, lt(dark, 0.2), 2) + pr(31, 6, 24, 20, lt(dark, 0.2), 2) + pc(24, 16, 1.4, gold) + pc(35, 16, 1.4, gold)) +
        G.box(0.1, 0.1, 30, 0.9, 1.9, 62, '#9fd3e4', { top: '#dff3f8' }) +
        G.plane('u', 0.9, 0.1, 1.9, 62, len => pr(0, 31, len, 5, '#e8d3a0', 0) + leaf(10, -36, 18, -10, '#6e9a68') + leaf(14, -36, 22, 14, '#7fb078') + leaf(len - 12, -36, 16, 8, '#6e9a68') +
          se(24, -48, 7, 4.5, '#f0a05a') + sp('M31 -48L38 -53L38 -43Z', '#f0a05a') + se(44, -40, 6, 4, '#f2c9cf') + sp('M50 -40L56 -44L56 -36Z', '#f2c9cf') + sc(30, -58, 1.6, '#ffffff') + sc(33, -52, 1.2, '#ffffff')) +
        G.box(0.08, 0.08, 62, 0.92, 1.92, 66, '#3a3a40') + G.poly([[0.2, 0.9, 66.2], [0.8, 0.9, 66.2], [0.8, 1.7, 66.2], [0.2, 1.7, 66.2]], '#fff1bf', 0.8) },
    { id: 'buecherstapel', area: 'wohn', kind: 'floor', sits: 'table', name: 'Bücherstapel', price: 25, fp: [1, 1], art: G =>
        G.box(0.2, 0.15, 0, 0.8, 0.85, 5, '#d79a7a') + G.box(0.25, 0.2, 5, 0.78, 0.82, 9, blue) + G.box(0.18, 0.18, 9, 0.72, 0.75, 12, sage) },
    { id: 'teeset', area: 'wohn', kind: 'floor', sits: 'table', name: 'Teekanne mit Tasse', price: 40, fp: [1, 1], art: G =>
        G.cyl(0.4, 0.4, 0.22, 0, 12, '#fbf6ef', { r1: 0.16, top: '#e9dccb' }) + G.cyl(0.4, 0.4, 0.07, 12, 15, gold) +
        G.at(0.4, 0.4, 6, () => `<path d="M7 -4Q16 -6 13 4Q11 6 8 5" fill="none" stroke="${OUT}" stroke-width="2.4"/><path d="M-7 3Q-14 2 -16 -6" fill="none" stroke="${OUT}" stroke-width="2.4"/>`, [-20, -12, 20, 8]) +
        G.cyl(0.78, 0.7, 0.13, 0, 6, '#f2c9cf', { r1: 0.16, top: '#9a6b4f' }) },
    { id: 'wohnteppich', area: 'wohn', kind: 'rug', name: 'Rautenteppich', price: 140, fp: [3, 4], art: () => {
        const r = (f, w, i) => `<rect x="${0.1 + (i || 0)}" y="${0.1 + (i || 0)}" width="${2.8 - 2 * (i || 0)}" height="${3.8 - 2 * (i || 0)}" rx="0.12" fill="${f}" stroke="${w ? OUT : 'none'}" stroke-width="${w || 0}" ${PS}/>`;
        return `<g transform="matrix(${HW} ${HH} ${-HW} ${HH} 0 0)">${r(OUT, 3.4)}${r('#b9856a', 0)}${r('#efe0c4', 0, 0.16)}` +
          `<path d="M1.5 0.6L2.35 2L1.5 3.4L0.65 2Z" fill="#8fb4c4"/><path d="M1.5 1.05L2 2L1.5 2.95L1 2Z" fill="#fbf6ef"/><path d="M1.5 1.5L1.7 2L1.5 2.5L1.3 2Z" fill="#b9856a"/>` +
          [[0.55, 0.55], [2.45, 0.55], [0.55, 3.45], [2.45, 3.45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.16" fill="#b9856a"/>`).join('') + '</g>';
      } },
    { id: 'fellteppich', area: 'wohn', kind: 'rug', name: 'Fellteppich', price: 110, fp: [2, 3], art: () => {
        const e = (f, w, k) => `<ellipse cx="1" cy="1.5" rx="${0.9 * (k || 1)}" ry="${1.4 * (k || 1)}" fill="${f}" stroke="${w ? OUT : 'none'}" stroke-width="${w || 0}" ${PS}/>`;
        return `<g transform="matrix(${HW} ${HH} ${-HW} ${HH} 0 0)">${e(OUT, 3.4)}${e('#f4ecdf', 0)}${e('#fbf6ef', 0, 0.7)}<path d="M0.55 0.9Q1 0.7 1.45 0.9M0.5 1.6Q1 1.35 1.5 1.6M0.6 2.2Q1 2.05 1.4 2.2" fill="none" stroke="#e3d6c3" stroke-width="0.07" stroke-linecap="round"/></g>`;
      } },
    { id: 'wohnbild', area: 'wohn', kind: 'wall', name: 'Landschaftsbild', price: 100, w: 3, h: 46, z: 74, dep: 0.1, art: S => {
        const W = 3 * T;
        return S.box(4, 2, W - 4, 44, 0, 0.08, dark) + S.at(0.08, pr(8, 6, W - 16, 34, '#cfe8ef') + pp('M8 -6L8 -20L26 -32L44 -16L58 -26L85 -8L85 -6Z', '#8cc29a') + pp('M8 -6L8 -12Q30 -18 50 -12T85 -10L85 -6Z', '#5fa0b8') + pc(66, 32, 5, '#fff1bf')); } },
    { id: 'wandregal', area: 'wohn', kind: 'wall', name: 'Schwebende Regale', price: 130, w: 3, h: 62, z: 66, dep: 0.34, art: S => {
        const W = 3 * T;
        return S.box(2, 12, W - 2, 15, 0, 0.34, wood) + S.box(8, 15, 13, 34, 0.06, 0.24, rose) + S.box(14, 15, 19, 38, 0.06, 0.24, sage) + S.box(20, 15, 25, 31, 0.06, 0.24, blue) +
          S.box(60, 15, 72, 24, 0.1, 0.26, terra) + S.at(0.18, leaf(66, -24, 13, -18, '#7fb078') + leaf(66, -24, 12, 20, '#6e9a68')) +
          S.box(2, 40, W - 2, 43, 0, 0.34, wood) + S.box(10, 43, 30, 60, 0.04, 0.1, wood2) + S.at(0.1, pr(12, 45, 16, 13, cream) + pc(20, 52, 3.2, rose)) +
          S.box(52, 43, 60, 56, 0.1, 0.2, lilac) + S.box(66, 43, 74, 50, 0.1, 0.2, '#f2d9a6'); } },
    { id: 'wandspiegel', area: 'wohn', kind: 'wall', name: 'Runder Spiegel', price: 130, w: 2, h: 52, z: 74, dep: 0.1, art: S =>
        S.disc(31, 26, 25, 0, 0.1, dk(gold, 0.3)) + S.at(0.1, pc(31, 26, 25, gold) + pc(31, 26, 21, '#d9eef3') + pl('M18 -36L30 -14M26 -40L34 -26', '#ffffff', 2.4)) },
    { id: 'bilderwand', area: 'wohn', kind: 'wall', name: 'Fotogalerie', price: 110, w: 3, h: 56, z: 70, dep: 0.08, art: S => {
        const fr = (x, z, w, h, c, inner) => S.box(x, z, x + w, z + h, 0, 0.07, c) + S.at(0.07, pr(x + 3, z + 3, w - 6, h - 6, cream) + inner);
        return fr(3, 14, 22, 28, wood2, pc(14, 32, 4, rose) + pp('M6 -20L14 -28L23 -20Z', sage)) + fr(29, 24, 28, 26, dark, pp('M43 -30Q36 -42 43 -42Q43 -48 43 -44Q50 -48 50 -40Q50 -34 43 -30Z', '#d9575f')) +
          fr(61, 10, 26, 34, gold, pp('M66 -18L74 -38L82 -18Z', blue) + pc(74, 17, 3.2, '#f2d9a6')) + fr(29, 4, 18, 16, wood2, pc(38, 12, 3.4, lilac)); } },
    { id: 'wandlampe', area: 'wohn', kind: 'wall', name: 'Wandleuchte', price: 70, w: 1, h: 34, z: 90, dep: 0.3, art: S =>
        S.box(11, 6, 20, 22, 0, 0.04, gold) + S.box(13, 12, 18, 16, 0.04, 0.2, gold) + S.box(6, 16, 25, 31, 0.1, 0.3, '#f6e7c4', { top: '#fff6dc' }) +
        S.at(0.3, `<circle cx="15.5" cy="-23" r="9" fill="rgba(255,214,120,.3)"/>`) },
    { id: 'panorama', area: 'wohn', kind: 'wall', name: 'Panoramafenster', price: 260, w: 3, h: 80, z: 40, dep: 0.26, art: S => {
        const W = 3 * T, cur = '#c9d6e3';
        return S.box(4, 4, W - 4, 74, 0, 0.1, wood2) +
          S.at(0.1, pr(8, 8, W - 16, 62, '#cde4ee') + pp('M8 -8L8 -24Q30 -34 48 -22T85 -26L85 -8Z', '#8cc29a') + pc(66, 52, 5, '#fff1bf') + pl('M16 -52Q22 -56 30 -52M52 -58Q60 -62 68 -58', '#ffffff', 2.6) +
            pl(`M${W / 3 + 1} -8V-70M${2 * W / 3 - 1} -8V-70`, wood2, 3)) +
          S.box(1, 0, W - 1, 4, 0, 0.26, '#e8e1d5') +
          S.box(0, 2, 14, 74, 0.08, 0.2, cur) + S.at(0.2, pl('M5 -12V-68M9 -12V-68', dk(cur, 0.12), 1)) +
          S.box(W - 14, 2, W, 74, 0.08, 0.2, cur) + S.at(0.2, pl(`M${W - 9} -12V-68M${W - 5} -12V-68`, dk(cur, 0.12), 1)) +
          S.box(0, 72, W, 78, 0.1, 0.26, gold); } }
  ];
  // ---------- Shop: Kategorien und Stile ----------
  // cat = Reiter im Shop, sub = Überschrift innerhalb des Reiters, style = Stil (ohne Stil passt das Möbel zu allen).
  const CATEGORIES = [['bett', '🛏️', 'Betten'], ['sitz', '🛋️', 'Sitzen'], ['tisch', '🪑', 'Tische'], ['lager', '🗄️', 'Stauraum'], ['kueche', '🍳', 'Küche'], ['bad', '🛁', 'Bad'],
    ['licht', '💡', 'Licht'], ['deko', '🪴', 'Deko'], ['wand', '🖼️', 'Wand'], ['teppich', '🟫', 'Teppiche']];
  const STYLES = [['skandi', 'Skandi', '#dcc09f'], ['modern', 'Modern', '#8a9199'], ['land', 'Landhaus', '#a87858'], ['girlie', 'Girlie', '#e8b3ae']];
  const META = {
    bett: ['bett', 'Einzelbetten', 'girlie'], sofa: ['sitz', 'Sofas', 'girlie'], sessel: ['sitz', 'Sessel', 'girlie'], hocker: ['sitz', 'Hocker', 'girlie'],
    zweisitzer: ['sitz', 'Sofas', 'modern'], ohrensessel: ['sitz', 'Sessel', 'land'], stuhl: ['sitz', 'Stühle', 'girlie'], barhocker: ['sitz', 'Hocker'],
    schreibtisch: ['tisch', 'Arbeiten', 'modern'], schminktisch: ['tisch', 'Arbeiten', 'girlie'], nachttisch: ['tisch', 'Beistelltische', 'girlie'], couchtisch: ['tisch', 'Beistelltische', 'skandi'],
    esstisch: ['tisch', 'Esstische', 'girlie'],
    regal: ['lager', 'Regale', 'girlie'], kleider: ['lager', 'Kleider'], sideboard: ['lager', 'Schränke', 'skandi'], vitrine: ['lager', 'Schränke', 'land'], tvboard: ['lager', 'Schränke', 'modern'],
    herd: ['kueche', 'Geräte'], spuele: ['kueche', 'Küchenzeile', 'girlie'], unterschrank: ['kueche', 'Küchenzeile', 'girlie'], kuehlschrank: ['kueche', 'Geräte'], hochschrank: ['kueche', 'Küchenzeile', 'girlie'],
    kochinsel: ['kueche', 'Küchenzeile', 'girlie'], muelleimer: ['kueche', 'Geräte'], kaffeemaschine: ['kueche', 'Kleinteile'], obstschale: ['kueche', 'Kleinteile'], kuechenwaage: ['kueche', 'Kleinteile'],
    messbecher: ['kueche', 'Kleinteile'], kraeuter: ['kueche', 'Kleinteile'], haengeschrank: ['kueche', 'Küchenzeile', 'girlie'], dunstabzug: ['kueche', 'Geräte'], pfannenleiste: ['kueche', 'Kleinteile'], gewuerzregal: ['kueche', 'Kleinteile'],
    laeufer: ['teppich', '', 'girlie'],
    badewanne: ['bad'], dusche: ['bad'], wc: ['bad'], waschtisch: ['bad'], waschmaschine: ['bad'], waeschekorb: ['bad'], badregal: ['bad'], seife: ['bad'], badeente: ['bad'], badematte: ['bad'], badeteppich: ['bad'],
    badspiegel: ['bad'], handtuchhalter: ['bad'], wandschrank: ['bad'], milchfenster: ['bad'],
    tischlampe: ['licht'], stehlampe: ['licht', '', 'modern'], lichter: ['licht'], ringlicht: ['licht', '', 'modern'], kerzen: ['licht'], wandlampe: ['licht'],
    blumen: ['deko'], pflanze: ['deko'], katze: ['deko'], pixelherz: ['deko'], spiegel: ['deko', '', 'girlie'], plattenspieler: ['deko', '', 'girlie'], aquarium: ['deko'], buecherstapel: ['deko'], teeset: ['deko'], kamin: ['deko', '', 'land'],
    poster: ['wand', 'Bilder'], wohnbild: ['wand', 'Bilder'], bilderwand: ['wand', 'Bilder'], meeresbild: ['wand', 'Bilder'], fenster: ['wand', 'Fenster', 'girlie'], panorama: ['wand', 'Fenster'], wandregal: ['wand', 'Regale'],
    wandspiegel: ['wand', 'Spiegel'], wanduhr: ['wand', 'Uhren'],
    teppich: ['teppich', '', 'girlie'], wohnteppich: ['teppich', '', 'land'], fellteppich: ['teppich', '', 'skandi']
  };
  ITEMS.forEach(it => { const m = META[it.id]; if (m) { it.cat = it.cat || m[0]; it.sub = it.sub || m[1] || ''; if (m[2] && !it.style) it.style = m[2]; } });

  // Wand- und Bodenfarben: [Name, Preis, Vorschau-CSS, Farbe, zweite Farbe|Muster]
  const WALLS = {
    creme:    ['Creme', 0, '#f4e9de', '#f4e9de'],
    rosa:     ['Altrosa', 100, '#efd3d0', '#efd3d0'],
    salbei:   ['Salbei', 100, '#d5dfcc', '#d5dfcc'],
    himmel:   ['Himmelblau', 100, '#d3e3ea', '#d3e3ea'],
    butter:   ['Buttergelb', 100, '#f5e6b0', '#f5e6b0'],
    minze:    ['Minze', 100, '#d3ebdc', '#d3ebdc'],
    aqua:     ['Aqua', 100, '#cde9e6', '#cde9e6'],
    fliesen:  ['Weisse Fliesen', 140, 'repeating-linear-gradient(90deg,#f3f6f6 0 12%,#e1eaeb 12% 13%)', '#f3f6f6', '#e6eeee'],
    graublau: ['Graublau', 100, '#cfdae3', '#cfdae3'],
    flieder:  ['Flieder', 100, '#e3d9ea', '#e3d9ea'],
    blaustreifen: ['Blaue Streifen', 180, 'repeating-linear-gradient(90deg,#d3e0ea 0 7%,#f1f5f7 7% 14%)', '#dfe9f0', '#f1f5f7'],
    streifen: ['Streifen', 180, 'repeating-linear-gradient(90deg,#f3dedb 0 7%,#faf1ea 7% 14%)', '#f6e6e1', '#faf1ea']
  };
  const FLOORS = {
    holz:  ['Helles Holz', 0, 'repeating-linear-gradient(0deg,#dcc09f 0 9%,#cfb08c 9% 10%)', '#dcc09f', 'planks', '#d2b592'],
    nuss:  ['Dunkles Holz', 120, 'repeating-linear-gradient(0deg,#a98467 0 9%,#957259 9% 10%)', '#a98467', 'planks', '#9a7860'],
    eiche: ['Eichenparkett', 120, 'repeating-linear-gradient(0deg,#c8a07a 0 9%,#b98f6a 9% 10%)', '#c8a07a', 'planks', '#b98f6a'],
    teppichgrau: ['Grauer Teppichboden', 120, '#d6d3d1', '#d6d3d1', 'plain', '#d6d3d1'],
    plusch:['Plüschboden', 120, '#e9d9d3', '#e9d9d3', 'plain', '#e9d9d3'],
    terra: ['Terrakotta-Fliesen', 140, 'repeating-conic-gradient(#e0ab87 0 25%,#cf977a 0 50%) 0 0/20% 50%', '#e0ab87', 'check', '#cf977a'],
    fliese:['Blau-weisse Fliesen', 140, 'repeating-conic-gradient(#f3f7f7 0 25%,#b9d6df 0 50%) 0 0/20% 50%', '#f3f7f7', 'check', '#b9d6df'],
    karo:  ['Karoboden', 180, 'repeating-conic-gradient(#f3e8dd 0 25%,#d9bfae 0 50%) 0 0/20% 50%', '#f3e8dd', 'check', '#dcc3b2']
  };

  // ---------- Bilder ----------
  const cache = {};
  function art(it, rot) {                      // Möbelzeichnung samt Grenzen (ohne Verschiebung)
    rot = rot || 0;
    const key = (it.type || it.id) + '_' + rot;
    if (!cache[key]) {
      if (it.kind === 'wall') {                    // rot: 0 = linke Wand, 1 = rechte Wand (Tiefe zeigt in andere Richtung)
        const dep = it.dep || 0, sh = dep * T * (rot ? -1 : 1);
        cache[key] = { svg: it.art(wall3(rot ? 'R' : 'L')), b: { x0: Math.min(0, sh), y0: -it.h, x1: Math.max(it.w * T, it.w * T + sh), y1: 2 * HH * dep } };
      }
      else if (it.kind === 'rug') cache[key] = { svg: it.art(makeG(0, it.fp)), b: { x0: -it.fp[1] * HW, x1: it.fp[0] * HW, y0: 0, y1: (it.fp[0] + it.fp[1]) * HH } };
      else { const G = makeG(rot, it.fp); const svg = G.finish(it.art(G), rot !== 0 || SORT_ROT0); cache[key] = { svg, b: G.bounds, pieces: G.pieces }; }
    }
    return cache[key];
  }
  // kleines Vorschaubild (Shop, Lager)
  function thumb(it) {
    const { svg, b } = art(it, 0);
    const pad = 4, vb = `${n1(b.x0 - pad)} ${n1(b.y0 - pad)} ${n1(b.x1 - b.x0 + 2 * pad)} ${n1(b.y1 - b.y0 + 2 * pad)}`;
    return `<svg viewBox="${vb}" aria-hidden="true">${svg}</svg>`;
  }

  // ---------- Raum ----------
  // Fläche eines Kästchens (Eckpunkte oben, rechts, unten, links) auf Höhe z
  const lay = (n, m) => { const OX = m * HW + 16, OY = WALL_H + 18; return { n, m, OX, OY, VW: (n + m) * HW + 32, VH: OY + (n + m) * HH + 34 }; };
  const cellPts = (Ly, i, j, z) => [proj(i, j, z), proj(i + 1, j, z), proj(i + 1, j + 1, z), proj(i, j + 1, z)].map(p => n1(Ly.OX + p[0]) + ',' + n1(Ly.OY + p[1])).join(' ');
  const rectPts = (Ly, i, j, di, dj, z) => [proj(i, j, z), proj(i + di, j, z), proj(i + di, j + dj, z), proj(i, j + dj, z)].map(p => n1(Ly.OX + p[0]) + ',' + n1(Ly.OY + p[1])).join(' ');

  const shellCache = {};
  // Türen: [{ id, wall: 'L'|'R'|'S'|'E', s, len, back, icon, label }]. L, R = hintere Wände (Türöffnung), S, E = vordere Seiten (Brüstung mit Lücke).
  const DOOR_H = 108, CURB_H = 9;
  const doorSig = ds => (ds || []).map(d => d.wall + d.s + '.' + d.len).join(',');
  function shell(wallKey, floorKey, Ly, doors) {
    const key = wallKey + '|' + floorKey + '|' + Ly.n + 'x' + Ly.m + '|' + doorSig(doors);
    return shellCache[key] || (shellCache[key] = buildShell(wallKey, floorKey, Ly, doors || []));
  }
  // Koordinaten (i, j) -> Zeichenpunkt
  const gp = (Ly, i, j, z) => { const p = proj(i, j, z); return n1(Ly.OX + p[0]) + ',' + n1(Ly.OY + p[1]); };
  const gpoly = (Ly, pts) => pts.map(q => gp(Ly, q[0], q[1], q[2] || 0)).join(' ');
  // Fussmatte mit Pfeil auf dem Türfeld (Tiefe 1 Feld vor der Tür). dir = Richtung zur Tür hin.
  function doorMat(Ly, d) {
    const N = Ly.n, M = Ly.m, a = d.s + 0.14, b = d.s + d.len - 0.14, e = 0.16;
    let rect, c, dir;
    if (d.wall === 'L') { rect = [[e, a], [1 - e, a], [1 - e, b], [e, b]]; c = [0.5, (a + b) / 2]; dir = [-1, 0]; }
    else if (d.wall === 'R') { rect = [[a, e], [b, e], [b, 1 - e], [a, 1 - e]]; c = [(a + b) / 2, 0.5]; dir = [0, -1]; }
    else if (d.wall === 'S') { rect = [[a, M - 1 + e], [b, M - 1 + e], [b, M - e], [a, M - e]]; c = [(a + b) / 2, M - 0.5]; dir = [0, 1]; }
    else { rect = [[N - 1 + e, a], [N - e, a], [N - e, b], [N - 1 + e, b]]; c = [N - 0.5, (a + b) / 2]; dir = [1, 0]; }
    const pr = [-dir[1], dir[0]];
    const tip = [c[0] + dir[0] * 0.26, c[1] + dir[1] * 0.26], l = [c[0] - dir[0] * 0.12 + pr[0] * 0.2, c[1] - dir[1] * 0.12 + pr[1] * 0.2], r = [c[0] - dir[0] * 0.12 - pr[0] * 0.2, c[1] - dir[1] * 0.12 - pr[1] * 0.2];
    return `<polygon points="${gpoly(Ly, rect)}" fill="#d9a56a" stroke="${OUT}" stroke-width="1.3" stroke-linejoin="round"/>` +
           `<polygon points="${gpoly(Ly, [tip, l, r])}" fill="#8a5a3a" fill-opacity=".55" stroke="none"/>`;
  }
  // Türöffnung in einer hinteren Wand
  function doorHole(Ly, d, wallC) {
    const L = d.wall === 'L', s0 = d.s, s1 = d.s + d.len, f = 0.1;
    const P = (a, b, z0, z1) => L ? [[0, a, z0], [0, b, z0], [0, b, z1], [0, a, z1]] : [[a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1]];
    const poly = (pts, fill, extra) => `<polygon points="${gpoly(Ly, pts)}" fill="${fill}" ${extra || ''}/>`;
    return poly(P(s0 - f, s1 + f, 0, DOOR_H + 9), '#b88555', `stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"`) +
           poly(P(s0, s1, 0, DOOR_H), '#f1e4cf', `stroke="${OUT}" stroke-width="1.2" stroke-linejoin="round"`) +
           poly(P(s0, s1, DOOR_H - 14, DOOR_H), '#d9c4a6', '') +
           poly(P(L ? s0 : s1 - 0.18, L ? s0 + 0.18 : s1, 0, DOOR_H - 14), '#e1d0b6', '') +
           poly(P(s0 - f, s1 + f, 0, 4), '#9a6b40', '');
  }
  function buildShell(wallKey, floorKey, Ly, doors) {
    const N = Ly.n, M = Ly.m, OX = Ly.OX, OY = Ly.OY;
    const wl = WALLS[wallKey] || WALLS.creme, fl = FLOORS[floorKey] || FLOORS.holz;
    const wallC = wl[3], stripe = wl[4];
    const lp = (j0, j1, z0, z1) => [proj(0, j0, z0), proj(0, j1, z0), proj(0, j1, z1), proj(0, j0, z1)].map(p => n1(OX + p[0]) + ',' + n1(OY + p[1])).join(' ');
    const rp = (i0, i1, z0, z1) => [proj(i0, 0, z0), proj(i1, 0, z0), proj(i1, 0, z1), proj(i0, 0, z1)].map(p => n1(OX + p[0]) + ',' + n1(OY + p[1])).join(' ');
    let g = '';
    // Wände
    g += `<polygon points="${lp(0, M, 0, WALL_H)}" fill="${mix(wallC, '#ffffff', 0.18)}"/><polygon points="${rp(0, N, 0, WALL_H)}" fill="${mix(wallC, '#6a4a40', 0.1)}"/>`;
    if (stripe) {
      for (let k = 0; k < M * 2; k += 2) g += `<polygon points="${lp(k / 2, (k + 1) / 2, 0, WALL_H)}" fill="${mix(stripe, '#ffffff', 0.12)}"/>`;
      for (let k = 0; k < N * 2; k += 2) g += `<polygon points="${rp(k / 2, (k + 1) / 2, 0, WALL_H)}" fill="${mix(stripe, '#6a4a40', 0.06)}"/>`;
    }
    g += `<polygon points="${lp(0, M, 0, 9)}" fill="${lt(wallC, 0.55)}" stroke="${OUT}" stroke-width="1.2"/><polygon points="${rp(0, N, 0, 9)}" fill="${mix(lt(wallC, 0.45), '#6a4a40', 0.1)}" stroke="${OUT}" stroke-width="1.2"/>`;
    g += `<polygon points="${lp(0, M, 0, WALL_H)}" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/><polygon points="${rp(0, N, 0, WALL_H)}" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>`;
    doors.filter(d => d.back).forEach(d => { g += doorHole(Ly, d, wallC); });
    // Deckkante der Wände (Wanddicke)
    const topL = [proj(0, M, WALL_H), proj(0, 0, WALL_H), proj(N, 0, WALL_H)].map(p => [OX + p[0], OY + p[1]]);
    g += `<path d="M${n1(topL[0][0])} ${n1(topL[0][1])}L${n1(topL[1][0])} ${n1(topL[1][1])}L${n1(topL[2][0])} ${n1(topL[2][1])}" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
         `<path d="M${n1(topL[0][0])} ${n1(topL[0][1])}L${n1(topL[1][0])} ${n1(topL[1][1])}L${n1(topL[2][0])} ${n1(topL[2][1])}" fill="none" stroke="#fbf6ef" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    // Boden: Dicke an den vorderen Kanten, dann Kästchen
    const base = fl[3], alt = fl[5];
    const e1 = proj(0, M, 0), e2 = proj(N, M, 0), e3 = proj(N, 0, 0), TH = 12;
    const edge = (a, b, c) => `<polygon points="${[a, b].map(p => n1(OX + p[0]) + ',' + n1(OY + p[1])).join(' ')} ${n1(OX + b[0])},${n1(OY + b[1] + TH)} ${n1(OX + a[0])},${n1(OY + a[1] + TH)}" fill="${c}" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`;
    g += edge(e1, e2, dk(base, 0.28)) + edge(e2, e3, dk(base, 0.4));
    let tiles = '';
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const odd = (i + j) % 2;
      if (fl[4] === 'planks') {
        const a = [proj(i, j, 0), proj(i + 1, j, 0), proj(i + 1, j + 0.5, 0), proj(i, j + 0.5, 0)], bb = [proj(i, j + 0.5, 0), proj(i + 1, j + 0.5, 0), proj(i + 1, j + 1, 0), proj(i, j + 1, 0)];
        const f = p => p.map(q => n1(OX + q[0]) + ',' + n1(OY + q[1])).join(' ');
        tiles += `<polygon points="${f(a)}" fill="${odd ? base : alt}"/><polygon points="${f(bb)}" fill="${odd ? alt : base}"/>`;
      } else tiles += `<polygon points="${cellPts(Ly, i, j, 0)}" fill="${fl[4] === 'check' && odd ? alt : base}"/>`;
    }
    g += tiles;
    g += `<polygon points="${rectPts(Ly, 0, 0, N, M, 0)}" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>`;
    // Raster
    let grid = '';
    for (let i = 0; i <= N; i++) grid += `M${n1(OX + proj(i, 0)[0])} ${n1(OY + proj(i, 0)[1])}L${n1(OX + proj(i, M)[0])} ${n1(OY + proj(i, M)[1])}`;
    for (let j = 0; j <= M; j++) grid += `M${n1(OX + proj(0, j)[0])} ${n1(OY + proj(0, j)[1])}L${n1(OX + proj(N, j)[0])} ${n1(OY + proj(N, j)[1])}`;
    g += `<path class="grid" d="${grid}" fill="none"/>`;
    doors.forEach(d => { g += doorMat(Ly, d); });
    return g;
  }
  // Niedrige Brüstung an den vorderen Kanten (Süd, Ost), mit Lücken bei den Türen. Wird über den Möbeln gezeichnet.
  const frontCache = {};
  function frontLayer(wallKey, Ly, doors) {
    const key = wallKey + '|' + Ly.n + 'x' + Ly.m + '|' + doorSig(doors.filter(d => !d.back));
    if (frontCache[key]) return frontCache[key];
    const N = Ly.n, M = Ly.m, wl = WALLS[wallKey] || WALLS.creme, wc = wl[3], T = 0.16;
    const topC = lt(wc, 0.55), faceC = mix(wc, '#6a4a40', 0.18);
    // Lücken je Kante
    const runs = (len, wall) => {
      const gaps = doors.filter(d => d.wall === wall).map(d => [d.s, d.s + d.len]).sort((a, b) => a[0] - b[0]);
      const out = []; let at = 0;
      gaps.forEach(([a, b]) => { if (a > at) out.push([at, a]); at = Math.max(at, b); });
      if (at < len) out.push([at, len]);
      return out;
    };
    let g = '';
    runs(N, 'S').forEach(([a, b]) => {
      g += `<polygon points="${gpoly(Ly, [[a, M, 0], [b, M, 0], [b, M, CURB_H], [a, M, CURB_H]])}" fill="${faceC}" stroke="${OUT}" stroke-width="1.4" stroke-linejoin="round"/>` +
           `<polygon points="${gpoly(Ly, [[a, M - T, CURB_H], [b, M - T, CURB_H], [b, M, CURB_H], [a, M, CURB_H]])}" fill="${topC}" stroke="${OUT}" stroke-width="1.2" stroke-linejoin="round"/>`;
    });
    runs(M, 'E').forEach(([a, b]) => {
      g += `<polygon points="${gpoly(Ly, [[N, a, 0], [N, b, 0], [N, b, CURB_H], [N, a, CURB_H]])}" fill="${mix(faceC, '#000000', 0.12)}" stroke="${OUT}" stroke-width="1.4" stroke-linejoin="round"/>` +
           `<polygon points="${gpoly(Ly, [[N - T, a, CURB_H], [N - T, b, CURB_H], [N, b, CURB_H], [N, a, CURB_H]])}" fill="${topC}" stroke="${OUT}" stroke-width="1.2" stroke-linejoin="round"/>`;
    });
    return (frontCache[key] = g);
  }
  // Antippbare Flächen der Türen (liegen unter den Möbeln). Zeigen ausserdem das Symbol des Ziels.
  function doorHits(Ly, doors) {
    return doors.map(d => {
      const L = d.wall === 'L', R = d.wall === 'R', s0 = d.s, s1 = d.s + d.len;
      const N = Ly.n, M = Ly.m;
      const floor = L ? [[0, s0], [1, s0], [1, s1], [0, s1]] : R ? [[s0, 0], [s1, 0], [s1, 1], [s0, 1]] : d.wall === 'S' ? [[s0, M - 1], [s1, M - 1], [s1, M], [s0, M]] : [[N - 1, s0], [N, s0], [N, s1], [N - 1, s1]];
      let area = gpoly(Ly, floor.map(q => [q[0], q[1], 0]));
      let ic;
      if (d.back) {
        const wall = L ? [[0, s0, 0], [0, s1, 0], [0, s1, DOOR_H], [0, s0, DOOR_H]] : [[s0, 0, 0], [s1, 0, 0], [s1, 0, DOOR_H], [s0, 0, DOOR_H]];
        const mid = L ? proj(0, (s0 + s1) / 2, DOOR_H * 0.5) : proj((s0 + s1) / 2, 0, DOOR_H * 0.5);
        ic = [Ly.OX + mid[0], Ly.OY + mid[1]];
        area += ' M' + gpoly(Ly, wall);
      } else {
        const c = d.wall === 'S' ? proj((s0 + s1) / 2, M - 0.5, 0) : proj(N - 0.5, (s0 + s1) / 2, 0);
        ic = [Ly.OX + c[0], Ly.OY + c[1] - 22];
      }
      // Fläche als Pfad mit zwei Teilen
      const parts = area.split(' M');
      const dpath = parts.map(p => 'M' + p.trim().replace(/ /g, 'L') + 'Z').join('');
      return `<g class="door" data-door="${d.id}" tabindex="0" role="button" aria-label="${d.label || 'Tür'}"><path class="doorhit" d="${dpath}" fill="transparent"/>` +
             (d.icon ? `<text class="dicon" x="${n1(ic[0])}" y="${n1(ic[1] + 8)}" text-anchor="middle">${d.icon}</text>` : '') + `</g>`;
    }).join('');
  }

  // Szene zusammensetzen. things: [{ it, flip, i, j, di, dj, z, id, child }] (Boden), walls: [{ it, wl: 'L'|'R', s, id }]
  function wallItem(w, Ly) {
    const OX = Ly.OX, OY = Ly.OY, it = w.it, L = w.wl === 'L', { svg, b: bb } = art(it, L ? 0 : 1);
    const a = HW / T, b = L ? -HH / T : HH / T;
    const o = L ? proj(0, w.s + it.w, 0) : proj(w.s, 0, 0);
    return `<g class="wi${w.sel ? ' sel' : ''}" tabindex="0" role="button" aria-label="${it.name}" data-item="${w.id}" data-wall="${w.wl}" transform="matrix(${n1(a * 1000) / 1000} ${n1(b * 1000) / 1000} 0 1 ${n1(OX + o[0])} ${n1(OY + o[1] - it.z)})">${svg}<rect x="${bb.x0}" y="${bb.y0}" width="${bb.x1 - bb.x0}" height="${bb.y1 - bb.y0}" fill="transparent" class="hit"/></g>`;
  }
  function floorItem(t, Ly) {
    const OX = Ly.OX, OY = Ly.OY, { svg } = art(t.it, t.flip), p = proj(t.i, t.j, 0);
    const hit = t.it.kind === 'rug' ? '' : `<polygon class="hit" points="${[proj(0, 0, 0), proj(t.di, 0, 0), proj(t.di, t.dj, 0), proj(0, t.dj, 0)].map(q => n1(q[0]) + ',' + n1(q[1])).join(' ')}" fill="transparent"/>`;
    const shadow = t.it.kind === 'rug' ? '' : `<polygon points="${[proj(0, 0, 0), proj(t.di, 0, 0), proj(t.di, t.dj, 0), proj(0, t.dj, 0)].map(q => n1(q[0]) + ',' + n1(q[1])).join(' ')}" fill="rgba(60,35,30,.16)"/>`;
    return `<g class="fi${t.sel ? ' sel' : ''}${t.snap ? ' snap' : ''}" tabindex="0" role="button" aria-label="${t.it.name}" data-item="${t.id}" transform="translate(${n1(OX + p[0])} ${n1(OY + p[1] - (t.z || 0))})">${t.child ? '' : shadow}${svg}${hit}</g>`;
  }
  // Reihenfolge: hinten zuerst. a vor b, wenn a ganz hinter b liegt
  function order(list) {
    const behind = (a, b) => a.i + a.di <= b.i || a.j + a.dj <= b.j;
    const res = [], left = list.slice();
    while (left.length) {
      let k = left.findIndex(a => !left.some(b => b !== a && behind(b, a) && !behind(a, b)));
      if (k < 0) k = 0;
      res.push(left.splice(k, 1)[0]);
    }
    return res;
  }
  function ghost(gh, Ly) {
    if (!gh) return '';
    const OX = Ly.OX, OY = Ly.OY;
    const c = gh.ok ? 'rgba(111,148,104,.55)' : 'rgba(200,70,80,.55)', ln = gh.ok ? '#4f7a49' : '#b33a45';
    if (gh.wl) {
      const L = gh.wl === 'L', z0 = gh.z, z1 = gh.z + gh.h, s0 = gh.s, s1 = gh.s + gh.w;
      const q = L ? [proj(0, s0, z0), proj(0, s1, z0), proj(0, s1, z1), proj(0, s0, z1)] : [proj(s0, 0, z0), proj(s1, 0, z0), proj(s1, 0, z1), proj(s0, 0, z1)];
      return `<polygon points="${q.map(p => n1(OX + p[0]) + ',' + n1(OY + p[1])).join(' ')}" fill="${c}" stroke="${ln}" stroke-width="2" stroke-dasharray="5 3"/>`;
    }
    return `<polygon points="${rectPts(Ly, gh.i, gh.j, gh.di, gh.dj, gh.z || 0)}" fill="${c}" stroke="${ln}" stroke-width="2" stroke-dasharray="5 3"/>`;
  }
  // Veränderlicher Teil (Möbel, Wandbilder, Hilfsfläche beim Ziehen). Der Raum selbst (Wände, Boden, Raster) wird nur einmal gezeichnet.
  function dynamic(o) {
    const Ly = lay(o.n || 8, o.m || 8);
    const things = o.things || [], rugs = things.filter(t => t.it.kind === 'rug'), floors = order(things.filter(t => t.it.kind === 'floor' && !t.child));
    const kids = things.filter(t => t.child);
    let g = ghost(o.ghost, Ly) + rugs.map(t => floorItem(t, Ly)).join('') + (o.walls || []).map(w => wallItem(w, Ly)).join('');
    floors.forEach(t => { g += floorItem(t, Ly); g += kids.filter(k => k.child === t.id).map(k => floorItem(k, Ly)).join(''); });
    return g;
  }
  function scene(o) {
    const Ly = lay(o.n || 8, o.m || 8), ds = o.doors || [];
    return `<svg class="iso${o.edit ? ' edit' : ''}${o.drag ? ' drag' : ''}" viewBox="0 0 ${Ly.VW} ${Ly.VH}" role="img" aria-label="Dein Zimmer"><g id="shell">${shell(o.wall, o.floor, Ly, ds)}</g><g id="doors">${doorHits(Ly, ds)}</g><g id="dyn">${dynamic(o)}</g><g id="front" pointer-events="none">${frontLayer(o.wall, Ly, ds)}</g></svg>`;
  }

  root.Room = { ITEMS, CATEGORIES, STYLES, WALLS, FLOORS, art, thumb, scene, dynamic, order, proj, layout: lay,
    C: { HW, HH, T, WALL_H, BASE_W, BASE_H, DOOR_H } };
})(this);
