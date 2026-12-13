// Eigene Zeichnungen für das Zimmer. w = Breite in % des Zimmers, box = [Breite, Höhe] der Zeichnung.
(function (root) {
  'use strict';
  // Comic-Stil: Umrisse über die Klasse "o" (siehe style.css); k = '' lässt den Umriss weg, 'o2' zeichnet ihn doppelt dick (für Vereinigungen)
  const OUT = '#3a2a22';
  const cls = k => k === undefined ? 'o' : k;
  const r = (x, y, w, h, f, rx, k) => `<rect class="${cls(k)}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${rx || 0}"/>`;
  const c = (x, y, rad, f, k) => `<circle class="${cls(k)}" cx="${x}" cy="${y}" r="${rad}" fill="${f}"/>`;
  const e = (x, y, rx, ry, f, k) => `<ellipse class="${cls(k)}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
  const p = (d, f, k) => `<path class="${cls(k)}" d="${d}" fill="${f}"/>`;
  // dicke Linien (Beine, Stangen, Stängel) bekommen einen Umriss, indem sie zuerst dunkel und breiter gezeichnet werden
  const l = (d, s, w) => (w >= 4 && s !== white && s !== '#fff3cf'
    ? `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + 3.4}" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
    `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
  // mehrere gleichfarbige Formen mit gemeinsamem Aussenumriss (ohne Linien zwischen den Teilen)
  const uni = (shapes, f) => shapes.map(sh => sh(f, 'o2')).join('') + shapes.map(sh => sh(f, '')).join('');
  const wood = '#c9a27e', dark = '#8a6a55', cream = '#fbf6ef', rose = '#e3b0ab', sage = '#a9bb9d', gold = '#cfae6b', ink = '#4a3a35', white = '#ffffff';

  const leaf = (x, y, a) => `<ellipse class="o" cx="${x}" cy="${y}" rx="17" ry="10" fill="#7f9c73" transform="rotate(${a} ${x} ${y})"/>`;
  const heart = ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000'];

  const ITEMS = [
    { id: 'kerzen', sits: 'table', name: 'Duftkerzen', price: 30, w: 8, box: [60, 60], at: [47, 80],
      svg: r(6, 30, 18, 28, cream, 4) + r(28, 18, 18, 40, rose, 4) + r(46, 38, 12, 20, cream, 3) +
           e(15, 24, 3, 6, '#f2b45a') + e(37, 11, 3, 6, '#f2b45a') + e(52, 32, 2.5, 5, '#f2b45a') },
    { id: 'tischlampe', sits: 'table', name: 'Tischlampe', price: 40, w: 9, box: [50, 90], at: [52, 82],
      svg: e(25, 80, 13, 5, gold) + r(23, 42, 4, 38, gold) + p('M7 42 L15 6 h20 l8 36z', cream) + e(25, 26, 9, 14, '#ffe9b0') },
    { id: 'blumen', sits: 'table', name: 'Vase mit Pampasgras', price: 50, w: 10, box: [70, 130], at: [6, 97],
      svg: l('M35 90 Q20 50 14 26', dark, 2) + l('M35 90 Q36 45 38 14', dark, 2) + l('M35 90 Q50 55 58 30', dark, 2) +
           e(14, 24, 9, 20, '#e8d5bd') + e(38, 18, 10, 17, '#f0e0cc') + e(58, 30, 9, 18, '#dcc4a8') +
           p('M22 84 h26 q12 22 -2 44 h-22 q-14 -22 -2 -44z', rose) },
    { id: 'poster', mount: 'wall', name: 'Bild-Set', price: 60, w: 24, box: [120, 80], at: [26, 25],
      svg: r(2, 4, 52, 72, wood, 3) + r(7, 9, 42, 62, cream) + c(28, 32, 12, rose) + p('M7 71 L26 48 L49 71z', sage) +
           r(64, 14, 52, 52, wood, 3) + r(69, 19, 42, 42, cream) + l('M78 50 Q90 20 102 34 M90 38 Q84 28 80 32', ink, 3) },
    { id: 'teppich', name: 'Wolkenteppich', price: 70, w: 46, box: [200, 80], at: [50, 85], layer: 'rug',
      svg: uni([(f, k) => e(100, 42, 96, 34, f, k), (f, k) => c(40, 30, 22, f, k), (f, k) => c(90, 22, 22, f, k), (f, k) => c(150, 28, 24, f, k),
                (f, k) => c(60, 55, 22, f, k), (f, k) => c(130, 56, 22, f, k)], cream) + e(100, 42, 66, 20, '#f4e3df', '') },
    { id: 'pflanze', name: 'Grosse Pflanze', price: 80, w: 20, box: [100, 140], at: [8, 90],
      svg: l('M50 105 V40 M50 80 L24 58 M50 70 L78 46 M50 55 L30 32', '#5f7d5a', 4) +
           leaf(22, 54, 40) + leaf(80, 42, -35) + leaf(28, 28, 55) + leaf(52, 28, -80) + leaf(66, 74, -15) + leaf(32, 82, 20) +
           p('M28 100 h44 l-7 38 h-30z', '#d79a7a') + r(25, 96, 50, 9, '#c4856a', 3) },
    { id: 'hocker', top: { y: 0.37, x: [0.2, 0.8], kind: 'table' }, name: 'Flauschhocker', price: 80, w: 14, box: [70, 60], at: [60, 88],
      svg: l('M16 36 L12 56 M54 36 L58 56 M35 40 V56', gold, 4) + e(35, 28, 32, 18, rose) + e(35, 22, 30, 12, '#efc9c5') },
    { id: 'lichter', mount: 'wall', name: 'Lichterkette', price: 90, w: 60, box: [240, 50], at: [50, 17],
      svg: r(0, 0, 240, 40, 'transparent', 0, '') + l('M4 6 Q62 44 120 8 Q178 44 236 6', dark, 2) +
           [[24, 18], [48, 26], [74, 27], [98, 20], [142, 20], [166, 27], [192, 26], [216, 18]]
             .map(([x, y]) => c(x, y + 8, 8, 'rgba(255,214,120,.35)', '') + c(x, y + 7, 4, '#ffd678')).join('') },
    { id: 'pixelherz', mount: 'wall', name: 'Pixelherz', price: 90, w: 16, box: [80, 70], at: [77, 24],
      svg: (() => {
        const cells = [];
        heart.forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') cells.push([x, y]); }));
        return cells.map(([x, y]) => r(x * 10, y * 10, 10.4, 10.4, OUT, 0, 'o2')).join('') +
               cells.map(([x, y]) => r(x * 10, y * 10, 10.4, 10.4, (x + y) % 5 ? '#d9757c' : '#eaa0a4', 0, '')).join('');
      })() },
    { id: 'nachttisch', top: { y: 0.418, x: [0.1, 0.9], kind: 'table' }, name: 'Nachttisch', price: 100, w: 15, box: [80, 110], at: [38, 77],
      svg: r(6, 46, 68, 52, wood, 5) + r(14, 56, 52, 14, '#d9b896', 3) + r(14, 76, 52, 14, '#d9b896', 3) + c(40, 63, 3, gold) + c(40, 83, 3, gold) +
           l('M12 98 V108 M68 98 V108', dark, 5) },
    { id: 'katze', sits: 'any', name: 'Katze', price: 120, w: 11, box: [80, 70], at: [45, 91],
      svg: e(44, 48, 28, 20, '#d9b38c') + l('M70 52 Q84 44 72 28', '#d9b38c', 8) + c(24, 32, 18, '#e5c29d') +
           p('M8 24 L9 4 L22 16z', '#e5c29d') + p('M40 24 L39 4 L26 16z', '#e5c29d') +
           l('M14 31 q4 4 8 0 M27 31 q4 4 8 0', ink, 2) + c(24.5, 40, 2.5, '#c9777c') },
    { id: 'spiegel', name: 'Bogenspiegel', price: 130, w: 19, box: [90, 160], at: [10, 77],
      svg: p('M6 156 V46 a39 42 0 0 1 78 0 V156z', gold) + p('M13 150 V47 a32 35 0 0 1 64 0 V150z', '#dbe8ea') +
           l('M24 66 L46 34 M24 88 L62 36', white, 5) },
    { id: 'plattenspieler', name: 'Plattenspieler', price: 150, w: 21, box: [110, 90], at: [26, 84],
      svg: r(6, 42, 98, 22, rose, 6) + e(46, 42, 34, 10, ink) + e(46, 42, 10, 3, gold) + l('M92 38 L70 42', gold, 4) +
           c(92, 38, 4, gold) + l('M18 64 L12 88 M92 64 L98 88', dark, 5) +
           l('M82 20 V6 l14 -3 V16', ink, 3) + c(79, 21, 4, ink) + c(93, 17, 4, ink) },
    { id: 'regal', top: { y: 0.025, x: [0.06, 0.94], kind: 'table' }, name: 'Bücherregal', price: 160, w: 22, box: [110, 160], at: [33, 66],
      svg: r(4, 4, 102, 152, wood, 4) + [12, 62, 112].map(y => r(11, y, 88, 40, '#e9d5bf', 2)).join('') +
           [[15, rose], [24, sage], [33, cream], [42, '#c6a4b8']].map(([x, f]) => r(x, 20, 8, 32, f)).join('') +
           c(78, 40, 12, '#7f9c73') + r(70, 42, 16, 10, '#d79a7a') +
           [[56, sage], [65, rose], [74, gold]].map(([x, f]) => r(x, 70, 8, 32, f)).join('') + r(18, 86, 26, 16, cream, 3) +
           r(18, 128, 36, 24, rose, 4) + c(80, 138, 13, cream) },
    { id: 'kleider', name: 'Kleiderstange', price: 170, w: 26, box: [130, 140], at: [13, 66],
      svg: l('M10 134 V14 H120 V134 M2 134 H20 M110 134 H128', gold, 5) +
           [[36, rose], [66, cream], [96, sage]].map(([x, f]) =>
             l(`M${x} 14 v8 l-12 9 h24 l-12 -9`, ink, 2) + p(`M${x - 11} 31 h22 l4 28 l-3 0 l8 46 h-40 l8 -46 l-3 0z`, f)).join('') },
    { id: 'ringlicht', name: 'Ringlicht mit Handy', price: 180, w: 17, box: [80, 160], at: [88, 80],
      svg: l('M40 74 V126 M40 126 L14 156 M40 126 L66 156 M40 126 V156', ink, 4) +
           `<circle cx="40" cy="40" r="32" fill="none" stroke="${OUT}" stroke-width="14.4"/><circle cx="40" cy="40" r="32" fill="none" stroke="#fff3cf" stroke-width="11"/><circle cx="40" cy="40" r="38" fill="none" stroke="${rose}" stroke-width="2"/>` +
           r(30, 24, 20, 34, ink, 4) + r(33, 28, 14, 26, '#bcd3da', 1) },
    { id: 'fenster', mount: 'wall', name: 'Fenster mit Vorhang', price: 200, w: 32, box: [160, 140], at: [50, 29],
      svg: r(22, 14, 116, 112, white, 4) + r(30, 22, 100, 96, '#bfe0ee') + c(104, 46, 12, '#ffe08a') + e(62, 54, 20, 9, white) +
           e(48, 58, 12, 7, white) + l('M80 22 V118 M30 70 H130', white, 6) + l('M6 8 H154', gold, 4) +
           p('M8 10 H44 Q34 70 18 78 Q30 100 34 136 H8z', rose) + p('M152 10 H116 Q126 70 142 78 Q130 100 126 136 H152z', rose) },
    { id: 'sessel', top: { y: 0.7, x: [0.3, 0.7], kind: 'soft' }, name: 'Teddy-Sessel', price: 220, w: 27, box: [130, 120], at: [26, 96],
      svg: l('M28 100 V114 M102 100 V114', dark, 7) + r(22, 6, 86, 76, cream, 34) + r(6, 48, 30, 54, '#f1e8dc', 15) +
           r(94, 48, 30, 54, '#f1e8dc', 15) + r(26, 70, 78, 34, '#f6efe4', 14) + r(46, 46, 38, 30, rose, 10) },
    { id: 'schreibtisch', top: { y: 0.508, x: [0.04, 0.96], kind: 'table' }, name: 'Gaming-Ecke', price: 260, w: 34, box: [170, 130], at: [85, 69],
      svg: r(6, 66, 158, 10, wood, 3) + l('M16 76 V126 M154 76 V126', dark, 7) + r(46, 8, 78, 48, ink, 5) +
           r(51, 13, 68, 38, '#bcd8c9') + r(51, 39, 68, 12, '#8fae7d') + r(62, 29, 10, 10, wood) + r(60, 21, 14, 10, '#6f9468') +
           r(80, 56, 10, 10, ink) + r(68, 61, 34, 5, ink, 2) + r(54, 78, 56, 7, white, 3) + e(124, 81, 7, 4, white) },
    { id: 'schminktisch', top: { y: 0.5625, x: [0.06, 0.94], kind: 'table' }, name: 'Schminktisch', price: 300, w: 31, box: [150, 160], at: [88, 90],
      svg: e(75, 44, 34, 42, gold) + e(75, 44, 28, 36, '#dbe8ea') + l('M60 50 L82 22', white, 5) +
           [[40, 24], [37, 48], [44, 70], [110, 24], [113, 48], [106, 70]].map(([x, y]) => c(x, y, 5, '#fff1bf')).join('') +
           r(8, 90, 134, 32, cream, 6) + c(52, 106, 3, gold) + c(98, 106, 3, gold) + l('M18 122 L14 156 M132 122 L136 156', gold, 5) +
           r(22, 70, 9, 20, rose, 3) + r(24, 62, 5, 9, '#c9555f', 2) + r(36, 76, 14, 14, '#c6a4b8', 4) +
           c(118, 82, 8, rose) + r(130, 68, 7, 22, gold, 2) },
    { id: 'sofa', top: { y: 0.6, x: [0.22, 0.78], kind: 'soft' }, name: 'Sofa', price: 320, w: 40, box: [200, 100], at: [70, 96],
      svg: l('M24 82 V96 M176 82 V96', dark, 7) + r(22, 6, 156, 60, sage, 18) + r(4, 34, 36, 52, '#98ac8c', 16) +
           r(160, 34, 36, 52, '#98ac8c', 16) + r(36, 52, 128, 34, '#bacbae', 8) + l('M100 54 V84', '#98ac8c', 3) +
           r(46, 28, 34, 30, cream, 9) + r(124, 28, 34, 30, rose, 9) },
    { id: 'bett', top: { y: 0.69, x: [0.15, 0.85], kind: 'soft' }, name: 'Himmelbett', price: 450, w: 48, box: [240, 180], at: [58, 73],
      svg: l('M16 172 V10 H224 V172', wood, 7) + p('M16 12 Q60 40 24 100 L16 100z', '#f3dcd8') + p('M224 12 Q180 40 216 100 L224 100z', '#f3dcd8') +
           r(22, 70, 196, 60, '#d9b896', 22) + r(18, 116, 204, 44, cream, 8) + r(40, 98, 66, 30, white, 12) + r(134, 98, 66, 30, white, 12) +
           r(104, 106, 32, 24, sage, 9) + p('M18 128 H222 V160 H18z', rose) + r(18, 124, 204, 10, '#f1d3cf', 5) }
  ];

  // Wandfarben: [Name, Preis, Hintergrund der Rückwand, Grundfarbe der Seitenwände]
  const WALLS = {
    creme: ['Creme', 0, '#f4e9de', '#f4e9de'],
    rosa:  ['Altrosa', 100, '#efd3d0', '#efd3d0'],
    salbei:['Salbei', 100, '#d5dfcc', '#d5dfcc'],
    himmel:['Himmelblau', 100, '#d3e3ea', '#d3e3ea'],
    streifen: ['Streifen', 180, 'repeating-linear-gradient(90deg,#f3dedb 0 7%,#faf1ea 7% 14%)', '#f6e6e1']
  };
  // Böden: [Name, Preis, Vorschau, Grundfarbe, Muster, zweite Farbe]
  const FLOORS = {
    holz:  ['Helles Holz', 0, 'repeating-linear-gradient(0deg,#dcc09f 0 9%,#cfb08c 9% 10%)', '#dcc09f', 'planks', '#d2b592'],
    nuss:  ['Dunkles Holz', 120, 'repeating-linear-gradient(0deg,#a98467 0 9%,#957259 9% 10%)', '#a98467', 'planks', '#9a7860'],
    plusch:['Plüschboden', 120, '#e9d9d3', '#e9d9d3', 'plain', '#e9d9d3'],
    karo:  ['Karoboden', 180, 'repeating-conic-gradient(#f3e8dd 0 25%,#d9bfae 0 50%) 0 0/20% 50%', '#f3e8dd', 'check', '#dcc3b2']
  };

  root.Room = { ITEMS, WALLS, FLOORS };
})(this);
