// 1×1 Studio: Belohnung = eigenes Zimmer einrichten.
(function () {
  'use strict';
  const C = window.Core, L = C.L, R = window.Room, Sc = window.Scene;
  const { S0, FLOOR_POLY, CEIL_POLY, px, py, quad } = Sc;

  // ---------- Zimmer-Hintergrund ----------
  function floorSvg(fl) {
    const [, , , base, kind, alt] = fl;
    let g = '';
    if (kind === 'planks') {
      for (let i = -16; i < 16; i++) {
        const a = i * 11, b = a + 11;
        if (i % 2) g += `<polygon points="${quad(a, b, S0, 1)}" fill="${alt}"/>`;
        g += `<path d="M${px(a, S0)} ${py(S0)}L${px(a, 1)} ${py(1)}" stroke="rgba(70,45,30,.2)" stroke-width=".8" vector-effect="non-scaling-stroke"/>`;
      }
    } else if (kind === 'check') {
      for (let j = 0; j < 7; j++) for (let i = -9; i < 9; i++) {
        if ((i + j) % 2) g += `<polygon points="${quad(i * 24.75, (i + 1) * 24.75, 1 / (1 + 0.25 * (j + 1)), 1 / (1 + 0.25 * j))}" fill="${alt}"/>`;
      }
    }
    return `<svg class="shell" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs><clipPath id="fc"><polygon points="${FLOOR_POLY}"/></clipPath>
        <linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c2319" stop-opacity=".16"/><stop offset="1" stop-color="#3c2319" stop-opacity="0"/></linearGradient></defs>
      <polygon points="${CEIL_POLY}" fill="#f8f3ec"/>
      <polygon points="${FLOOR_POLY}" fill="${base}"/><g clip-path="url(#fc)">${g}</g>
      <polygon points="${FLOOR_POLY}" fill="url(#fg)"/></svg>`;
  }
  const TRIM = `<svg class="shell" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="14,55.6 86,55.6 86,58 14,58" fill="#fbf6ef"/>
    <polygon points="0,64.9 14,55.6 14,58 0,67.3" fill="#f1e8dc"/><polygon points="100,64.9 86,55.6 86,58 100,67.3" fill="#e9dfd3"/>
    <g stroke="rgba(80,55,45,.2)" stroke-width="1" fill="none" vector-effect="non-scaling-stroke">
      <path d="M14 10V58M86 10V58M0 .7L14 10H86L100 .7" vector-effect="non-scaling-stroke"/></g></svg>`;
  function shell() {
    const st = C.state;
    const wall = R.WALLS[st.room.wall.v] || R.WALLS.creme;
    const floor = R.FLOORS[st.room.floor.v] || R.FLOORS.holz;
    const dim = (a, b) => `linear-gradient(90deg,rgba(60,40,30,${a}),rgba(60,40,30,${b})),${wall[3]}`;
    return `${floorSvg(floor)}
      <div class="w back" style="background:linear-gradient(rgba(255,255,255,.2),rgba(60,40,30,.04)),${wall[2]}"></div>
      <div class="w left" style="background:${dim(.16, .03)}"></div>
      <div class="w right" style="background:${dim(.06, .22)}"></div>${TRIM}`;
  }

  const scene = Sc.create({
    slot: () => C.state.room,
    items: () => R.ITEMS,
    shell,
    hint: () => Object.keys(C.state.room.owned).length
      ? 'Zieh die Sachen mit dem Finger oder der Maus an ihren Platz. Kerzen, Vase, Lampe und Katze rasten auf Tischen, Regal und Hocker ein (die Katze auch auf Sofa, Sessel und Bett). Bilder und Fenster hängen an der Wand.'
      : 'Noch ist dein Zimmer leer. Im Shop gibt es die ersten Sachen.'
  });
  const art = Sc.art;
  const canShop = () => R.ITEMS.some(it => !C.state.room.owned[it.id] && it.price <= L.coins(C.state));

  // ---------- Start ----------
  function home() {
    const state = C.state, now = new Date();
    const today = L.roundsOn(state, L.dayKey(now));
    const n = C.mastered();
    C.show('home', `
      <div class="top"><span class="pill">🔥 ${L.streak(state, now)} ${L.streak(state, now) === 1 ? 'Tag' : 'Tage'}</span><span class="pill">🪙 ${L.coins(state)}</span></div>
      <h1>1×1 Studio</h1>
      <button class="preview" data-go="room" aria-label="Mein Zimmer öffnen">${scene.html()}</button>
      <p class="center"><strong>${today ? '✨ Tagesziel geschafft!' : '🎀 Heute wartet dein Tagesbonus'}</strong><br>
        <span class="muted">${n} von ${L.activeFacts(state).length} Rechnungen gemeistert</span></p>
      <button class="primary" data-play>Los geht's ♡</button>
      <div class="grid3">
        <button data-go="room">🛏️ Zimmer</button>
        <button data-go="map">🗺️ Karte</button>
        <button data-go="parents">🔒 Eltern</button>
      </div>
      <p class="top" style="justify-content:center;font-weight:400;font-size:.85rem">${C.syncLine()}</p>`);
    C.app.querySelectorAll('.preview .item').forEach(el => el.removeAttribute('tabindex'));
    C.on('[data-play]', play);
    C.on('[data-go]', el => ({ room: () => room(), map: C.map, parents: () => C.parents() }[el.dataset.go])());
  }

  // ---------- Üben ----------
  function play() {
    C.play({ done });
  }
  function done(stats, { firstToday, reduced }) {
    C.show('done', `
      <h1>Runde geschafft!</h1>
      <div class="card center">
        <div class="big pop">💖</div>
        <h2>${stats.right} von ${stats.total} richtig</h2>
        <p class="feedback good">+${stats.coins} 🪙</p>
        ${firstToday ? '<p>Tagesbonus kassiert 🔥</p>' : ''}
        ${stats.stars ? `<p>⭐ ${stats.stars} neu gemeistert</p>` : ''}
        ${reduced ? '<p class="muted">Bonusrunde: nach 4 Runden am Tag gibt es die halbe Menge Münzen.</p>' : ''}
      </div>
      <button class="primary" data-go>${canShop() ? '🛍️ Möbel kaufen' : 'Weiter'}</button>
      <button data-again>Noch eine Runde</button>
      <button data-home>Zum Start</button>`);
    C.on('[data-go]', () => canShop() ? room('shop') : C.goHome());
    C.on('[data-again]', play);
    C.on('[data-home]', C.goHome);
  }

  // ---------- Mein Zimmer ----------
  function room(tab, selected) {
    tab = tab || 'room';
    const state = C.state;
    const tabs = `<div class="tabs"><button class="small" data-tab="room" aria-pressed="${tab === 'room'}">Einrichten</button>
      <button class="small" data-tab="shop" aria-pressed="${tab === 'shop'}">Shop</button></div>`;
    let body;
    if (tab === 'room') body = scene.editHtml(selected);
    else {
      const have = L.coins(state);
      const swatches = (kind, list) => Object.entries(list).map(([key, [name, price, bg]]) => {
        const mine = !price || state.room.owned[kind + ':' + key];
        const active = state.room[kind].v === key;
        return `<button class="good-card" data-paint="${kind}:${key}" ${mine || have >= price ? '' : 'disabled'} aria-pressed="${active}">
          <i style="background:${bg}"></i><span>${name}</span><b>${active ? '✓ aktiv' : mine ? 'verwenden' : price + ' 🪙'}</b></button>`;
      }).join('');
      body = `<div class="card"><h2>Möbel &amp; Deko</h2><div class="goods">${R.ITEMS.map(it => {
          const mine = state.room.owned[it.id];
          return `<button class="good-card" data-buy="${it.id}" ${!mine && have >= it.price ? '' : 'disabled'}>
            ${art(it)}<span>${it.name}</span><b>${mine ? '✓ gehört dir' : it.price + ' 🪙'}</b></button>`;
        }).join('')}</div></div>
        <div class="card"><h2>Wandfarbe</h2><div class="goods">${swatches('wall', R.WALLS)}</div></div>
        <div class="card"><h2>Boden</h2><div class="goods">${swatches('floor', R.FLOORS)}</div></div>`;
    }
    const scroll = window.scrollY, same = C.screen === 'room-' + tab;
    C.show('room-' + tab, C.header('Mein Zimmer') + tabs + body);
    if (same) window.scrollTo(0, scroll);

    C.on('[data-home]', C.goHome);
    C.on('[data-tab]', el => room(el.dataset.tab));
    C.on('[data-buy]', el => {
      const it = scene.itemById(el.dataset.buy);
      if (!C.armed(el)) return;
      if (state.room.owned[it.id] || !L.spend(state, C.deviceId, it.price)) return;
      state.room.owned[it.id] = Date.now();
      scene.setPlace(it.id, { x: it.at[0], y: it.at[1], on: 1, p: null });
      scene.seatNew(it);
      C.changed(); room('room', it.id);
      C.toast('Neu! Zieh es an seinen Platz.');
    });
    C.on('[data-paint]', el => {
      const [kind, key] = el.dataset.paint.split(':');
      const price = (kind === 'wall' ? R.WALLS : R.FLOORS)[key][1];
      if (price && !state.room.owned[kind + ':' + key]) {
        if (!C.armed(el)) return;
        if (!L.spend(state, C.deviceId, price)) return;
        state.room.owned[kind + ':' + key] = Date.now();
      }
      state.room[kind] = { v: key, t: Date.now() };
      C.changed(); room('shop');
    });
    if (tab === 'room') scene.bindEdit(selected, sel => room('room', sel));
  }

  // Zimmer-Version 3 (Perspektive): ältere Positionen auf die neuen Standardplätze setzen
  function migrate(state) {
    Object.entries(state.room.place).forEach(([id, q]) => {
      const it = scene.itemById(id);
      if (it && q.k !== 3) state.room.place[id] = { x: it.at[0], y: it.at[1], f: q.f || 0, on: q.on, k: 3, t: Date.now() };
    });
  }

  C.boot({
    key: 'ee', title: '1×1 Studio', home, migrate,
    resetText: 'Löscht Fortschritt, Münzen und Zimmer auf allen verbundenen Geräten.'
  });
})();
