// Kartensammlung: Kartenliste aus den Dateinamen, Platzhalter, Darstellung einer Karte.
(function (root) {
  'use strict';

  const RARITY = {
    G: { name: 'Gewöhnlich', rank: 0, color: '#a3acc2' },
    S: { name: 'Selten', rank: 1, color: '#3fa9ff' },
    E: { name: 'Episch', rank: 2, color: '#b25cff' },
    L: { name: 'Legendär', rank: 3, color: '#ffb020' }
  };
  const NAME_RE = /^(\d{1,2})_(\d{1,4})_([GSEL])\.(jpe?g|png|webp)$/i;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = hash(String(seed));
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------- Welten (karten/welten.js) ----------
  const CONFIG = Array.isArray(root.WELTEN) ? root.WELTEN.filter(w => w && w.nr) : [];
  const worldName = nr => (CONFIG.find(w => w.nr === nr) || {}).name || 'Welt ' + nr;
  const worldTopic = nr => (CONFIG.find(w => w.nr === nr) || {}).thema || '';

  // ---------- Kartenliste ----------
  function fromFiles(files) {
    const out = [], seen = {};
    files.forEach(file => {
      const m = String(file).match(NAME_RE);
      if (!m) return;
      const n = Number(m[2]);
      if (seen[n]) return;
      seen[n] = 1;
      out.push({ n, set: Number(m[1]), r: m[3].toUpperCase(), file });
    });
    return out.sort((a, b) => a.n - b.n);
  }
  // Platzhalter: 1'000 Karten, gleichmässig auf die Welten verteilt, je Welt 50 % G, 30 % S, 15 % E, 5 % L (fest verteilt)
  function placeholders() {
    const worlds = CONFIG.length ? CONFIG.map(w => w.nr) : [1, 2, 3], out = [];
    let n = 1;
    worlds.forEach((set, wi) => {
      const size = Math.floor(1000 / worlds.length) + (wi < 1000 % worlds.length ? 1 : 0);
      const cnt = { L: Math.round(size * 0.05), E: Math.round(size * 0.15), S: Math.round(size * 0.3) };
      cnt.G = size - cnt.L - cnt.E - cnt.S;
      const rs = [].concat(...['G', 'S', 'E', 'L'].map(r => Array(cnt[r]).fill(r)));
      const r = rng('set' + set);
      for (let i = rs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rs[i], rs[j]] = [rs[j], rs[i]]; }
      rs.forEach(rar => out.push({ n: n++, set, r: rar, file: null }));
    });
    return out;
  }
  const CARDS = Array.isArray(root.CARDS) && root.CARDS.length ? fromFiles(root.CARDS) : placeholders();
  const BY_N = {};
  CARDS.forEach(c => { BY_N[c.n] = c; });
  // Welten, die Karten haben (in Reihenfolge der Nummer)
  const SETS = [...new Set(CARDS.map(c => c.set))].sort((a, b) => a - b);
  const PLACEHOLDER = !CARDS.some(c => c.file);

  // ---------- Platzhalter-Bild ----------
  const f = v => Math.round(v * 10) / 10;
  function placeholderSvg(c) {
    const r = rng('card' + c.n), hue = (c.set * 47 + 200) % 360;
    const a = `hsl(${hue} 55% 22%)`, b = `hsl(${(hue + 40) % 360} 60% 10%)`, neon = `hsl(${(hue + 160) % 360} 90% 65%)`;
    const rc = RARITY[c.r].color;
    // Emblem: Stern bzw. Vieleck mit Zufallszacken
    const k = 5 + Math.floor(r() * 5), inner = 0.35 + r() * 0.35, rot = r() * Math.PI;
    let pts = '';
    for (let i = 0; i < k * 2; i++) {
      const ang = rot + i * Math.PI / k, rad = (i % 2 ? inner : 1) * 62;
      pts += f(125 + Math.cos(ang) * rad) + ',' + f(150 + Math.sin(ang) * rad) + ' ';
    }
    let lines = '';
    for (let i = 0; i < 7; i++) { const y = 20 + r() * 300; lines += `<path d="M0 ${f(y)} L250 ${f(y + (r() - 0.5) * 160)}" stroke="${neon}" stroke-opacity="${f(0.05 + r() * 0.12)}" stroke-width="${f(1 + r() * 3)}"/>`; }
    return `<svg viewBox="0 0 250 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="pg${c.n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
        <radialGradient id="pr${c.n}"><stop offset="0" stop-color="${neon}" stop-opacity=".55"/><stop offset="1" stop-color="${neon}" stop-opacity="0"/></radialGradient></defs>
      <rect width="250" height="350" fill="url(#pg${c.n})"/>${lines}
      <circle cx="125" cy="150" r="95" fill="url(#pr${c.n})"/>
      <polygon points="${pts}" fill="none" stroke="${neon}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="${pts}" fill="${neon}" fill-opacity=".12"/>
      <text x="125" y="290" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="44" fill="#fff" letter-spacing="2">#${String(c.n).padStart(4, '0')}</text>
      <text x="125" y="318" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="15" fill="${rc}" letter-spacing="4">${RARITY[c.r].name.toUpperCase()}</text>
      <text x="16" y="30" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="#fff" fill-opacity=".75" letter-spacing="2">${String(worldName(c.set)).toUpperCase().replace(/[<&]/g, '')}</text>
      <text x="234" y="30" text-anchor="end" font-family="system-ui,sans-serif" font-size="12" fill="#fff" fill-opacity=".45">PLATZHALTER</text></svg>`;
  }

  // ---------- Darstellung ----------
  const no = n => '#' + String(n).padStart(4, '0');
  // opts: { mini, glanz, fresh (NEU), count }
  function cardHtml(c, opts) {
    opts = opts || {};
    const art = c.file
      ? (opts.mini ? `<img src="mini/${c.file}" loading="lazy" alt="Karte ${no(c.n)}" onerror="this.onerror=null;this.src='bilder/${c.file}'">`
                   : `<img src="bilder/${c.file}" alt="Karte ${no(c.n)}">`)
      : placeholderSvg(c);
    return `<div class="tc r-${c.r}${opts.glanz ? ' glanz' : ''}${opts.mini ? ' mini' : ''}" data-n="${c.n}">
      <div class="art">${art}</div><i class="shine"></i>
      ${opts.fresh ? '<span class="neu">NEU</span>' : ''}${opts.count > 1 ? `<span class="cnt">×${opts.count}</span>` : ''}</div>`;
  }
  const backHtml = r => `<div class="tc back${r ? ' hint-' + r : ''}"><div class="art"><svg viewBox="0 0 250 350" aria-hidden="true">
    <defs><linearGradient id="bk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2140"/><stop offset="1" stop-color="#0b0e1c"/></linearGradient>
      <pattern id="bkp" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 12h24" stroke="#7c5cff" stroke-opacity=".18" stroke-width="2"/></pattern></defs>
    <rect width="250" height="350" fill="url(#bk)"/><rect width="250" height="350" fill="url(#bkp)"/>
    <rect x="14" y="14" width="222" height="322" rx="14" fill="none" stroke="#7c5cff" stroke-opacity=".6" stroke-width="3"/>
    <text x="125" y="170" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="50" fill="#fff" letter-spacing="2">BRAIN</text>
    <text x="125" y="205" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="20" fill="#22d3ee" letter-spacing="9">STACK</text></svg></div></div>`;

  // Karte neigen (Finger, Maus oder Handy kippen): bewegt auch den Glanz
  function tilt(el) {
    const set = (x, y) => {
      el.style.setProperty('--rx', f((0.5 - y) * 22) + 'deg');
      el.style.setProperty('--ry', f((x - 0.5) * 26) + 'deg');
      el.style.setProperty('--px', f(x * 100) + '%');
      el.style.setProperty('--py', f(y * 100) + '%');
      el.classList.add('tilting');
    };
    el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); set((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); });
    el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    const orient = e => {
      if (!el.isConnected) return window.removeEventListener('deviceorientation', orient);
      if (e.gamma == null) return;
      set(Math.min(1, Math.max(0, 0.5 + e.gamma / 50)), Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 50)));
    };
    window.addEventListener('deviceorientation', orient);
  }

  root.Deck = { RARITY, CARDS, BY_N, SETS, PLACEHOLDER, CONFIG, worldName, worldTopic, NAME_RE, fromFiles, cardHtml, backHtml, tilt, no, rng, hash };
})(this);
