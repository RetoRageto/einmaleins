(function () {
  'use strict';
  const L = window.Logic, S = window.Sync, R = window.Room, M = window.Masse;
  const app = document.getElementById('app');

  // ---------- Speicher ----------
  const mem = {};
  const store = {
    get(k) { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch (e) { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* nur im Arbeitsspeicher */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* egal */ } }
  };
  let state;
  try { state = L.normalize(JSON.parse(store.get('ee-state'))); } catch (e) { state = L.emptyState(); }
  let deviceId = store.get('ee-device');
  if (!deviceId) { deviceId = 'g' + Math.random().toString(36).slice(2, 10); store.set('ee-device', deviceId); }
  let familyCode = store.get('ee-code') || '';
  const save = () => store.set('ee-state', JSON.stringify(state));

  // ---------- Abgleich ----------
  let syncStatus = '', syncChain = Promise.resolve();
  function syncNow() {
    if (!familyCode || !S.configured()) return syncChain;
    const code = familyCode;
    syncChain = syncChain.then(async () => {
      try {
        await S.sync(code, () => state, s => { state = s; save(); });
        syncStatus = 'ok';
      } catch (e) {
        syncStatus = navigator.onLine === false ? 'offline' : e.message;
      }
      if (screen === 'home') home();
    });
    return syncChain;
  }
  const changed = () => { save(); syncNow(); };

  // ---------- Hilfen ----------
  let screen = 'home', keyHandler = null, timer = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function show(name, html) {
    screen = name; keyHandler = null; clearTimeout(timer);
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));
  // erstes Antippen fragt nach, zweites bestätigt
  function sure(el) {
    if (el.dataset.armed) return true;
    const label = el.textContent;
    el.dataset.armed = '1'; el.textContent = 'Wirklich?';
    setTimeout(() => { delete el.dataset.armed; el.textContent = label; }, 3000);
    return false;
  }
  let toastTimer;
  function toast(text) {
    const t = document.getElementById('toast');
    t.textContent = text; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }
  const header = title => `<div class="top"><button class="small" data-home>← Zurück</button><span>${title}</span><span class="pill">🪙 ${L.coins(state)}</span></div>`;
  const mastered = () => L.activeFacts(state).filter(k => L.factOf(state, k).l >= 4).length;

  // ---------- Zimmer-Darstellung (Perspektive) ----------
  // Blick in einen Raum: Horizont bei 34 %, Rückwand von (14|10) bis (86|58), Boden läuft zum Fluchtpunkt (50|34).
  const HZ = 34, KP = 66, BACK = [14, 10, 86, 58];
  const S0 = (BACK[3] - HZ) / KP;                                  // Massstab an der Rückwand
  const FLOOR_POLY = '14,58 86,58 100,67.3 100,100 0,100 0,67.3';
  const CEIL_POLY = '0,0 100,0 100,0.7 86,10 14,10 0,0.7';
  const itemById = id => R.ITEMS.find(i => i.id === id);
  const art = it => `<svg viewBox="0 0 ${it.box[0]} ${it.box[1]}" aria-hidden="true">${it.svg}</svg>`;
  const height = it => it.w * it.box[1] / it.box[0];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const kindOf = it => it.layer === 'rug' ? 'rug' : it.mount === 'wall' ? 'wall' : 'floor';
  const sAt = y => Math.max((y - HZ) / KP, S0);
  const dscale = y => Math.pow(sAt(y) / 0.75, 0.6);                 // weiter hinten = kleiner

  // Begrenzt eine Position auf den erlaubten Bereich (Wand oder Boden) und liefert die Breite in %.
  // Bodenmöbel: y = Fusspunkt. Wand und Teppich: y = Mitte.
  function fit(it, x, y) {
    const k = kindOf(it);
    if (k === 'wall') {
      const w = it.w, h = height(it);
      return { x: clamp(x, BACK[0] + w / 2, BACK[2] - w / 2), y: clamp(y, BACK[1] + h / 2, BACK[3] - 2 - h / 2), w };
    }
    y = k === 'rug' ? clamp(y, 64, 95) : clamp(y, 61, 98);
    const w = it.w * dscale(y);
    const hw = Math.min(50, 99 * sAt(y));
    return { x: clamp(x, 50 - hw + w / 2, 50 + hw - w / 2), y, w };
  }
  // Fläche eines Möbelstücks in Raum-Prozent (oder null)
  function surfaceOf(par, pq) {
    const sf = par.top; if (!sf) return null;
    const g = fit(par, pq.x, pq.y);
    const ph = g.w * par.box[1] / par.box[0];
    const left = g.x - g.w / 2;
    let a = sf.x[0], b = sf.x[1];
    if (pq.f) { const t = a; a = 1 - b; b = 1 - t; }                 // gedrehtes Möbelstück
    return { y: g.y - ph * (1 - sf.y), x0: left + g.w * a, x1: left + g.w * b, py: g.y, z: 100 + Math.round(g.y * 10) };
  }
  // Endgültige Lage eines Gegenstands. Was auf einem Möbelstück steht, folgt diesem.
  function layout(it, q) {
    if (q.p) {
      const par = itemById(q.p), pq = state.room.place[q.p];
      if (par && pq && pq.on && !pq.p) {
        const sf = surfaceOf(par, pq);
        if (sf) return { x: sf.x0 + (sf.x1 - sf.x0) * clamp(q.u == null ? 0.5 : q.u, 0, 1), y: sf.y, w: it.w * dscale(sf.py), z: sf.z + 1 };
      }
    }
    const g = fit(it, q.x, q.y), k = kindOf(it);
    return { x: g.x, y: g.y, w: g.w, z: k === 'wall' ? 10 : k === 'rug' ? 5 : 100 + Math.round(g.y * 10) };
  }
  const css = g => `left:${g.x}%;top:${g.y}%;width:${g.w}%;z-index:${g.z};--o:${Math.max(0.9, Math.min(1.5, 1.25 * dscale(g.y))).toFixed(2)}px`;
  const itemStyle = (it, q) => css(layout(it, q));
  // Ablagefläche in der Nähe von raw (Fusspunkt des gezogenen Gegenstands)
  function findSeat(it, raw) {
    let best = null;
    placed().forEach(par => {
      const pq = state.room.place[par.id];
      if (par.id === it.id || !par.top || pq.p) return;
      if (par.top.kind === 'soft' && it.sits !== 'any') return;
      const sf = surfaceOf(par, pq);
      const dy = Math.abs(raw.y - sf.y);
      if (dy <= 7 && raw.x >= sf.x0 - 5 && raw.x <= sf.x1 + 5 && (!best || dy < best.dy)) best = { id: par.id, sf, dy };
    });
    return best;
  }
  const placed = () => R.ITEMS.filter(it => state.room.owned[it.id] && state.room.place[it.id] && state.room.place[it.id].on);

  const px = (X, s) => (50 + X * s).toFixed(2), py = s => (HZ + KP * s).toFixed(2);
  const quad = (a, b, sa, sb) => `${px(a, sa)},${py(sa)} ${px(b, sa)},${py(sa)} ${px(b, sb)},${py(sb)} ${px(a, sb)},${py(sb)}`;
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

  function roomHtml(selected) {
    const wall = R.WALLS[state.room.wall.v] || R.WALLS.creme;
    const floor = R.FLOORS[state.room.floor.v] || R.FLOORS.holz;
    const dim = (a, b) => `linear-gradient(90deg,rgba(60,40,30,${a}),rgba(60,40,30,${b})),${wall[3]}`;
    return `<div class="room" id="room">${floorSvg(floor)}
      <div class="w back" style="background:linear-gradient(rgba(255,255,255,.2),rgba(60,40,30,.04)),${wall[2]}"></div>
      <div class="w left" style="background:${dim(.16, .03)}"></div>
      <div class="w right" style="background:${dim(.06, .22)}"></div>${TRIM}
      ${placed().map(it => {
        const q = state.room.place[it.id];
        return `<div class="item ${kindOf(it)} ${selected === it.id ? 'sel' : ''}" data-item="${it.id}" tabindex="0" role="button" aria-label="${it.name}"
          style="${itemStyle(it, q)}"><i class="sh"></i><div class="${q.f ? 'flip' : ''}">${art(it)}</div></div>`;
      }).join('')}</div>`;
  }
  const canShop = () => R.ITEMS.some(it => !state.room.owned[it.id] && it.price <= L.coins(state));

  // ---------- Start ----------
  function home() {
    const now = new Date();
    const today = L.roundsOn(state, L.dayKey(now));
    const n = mastered();
    const syncLine = !familyCode || !S.configured() ? ''
      : syncStatus === 'ok' ? '☁️ gespeichert' : syncStatus === 'offline' ? '📴 offline, wird später abgeglichen'
      : syncStatus ? '⚠️ ' + esc(syncStatus) : '☁️ …';
    show('home', `
      <div class="top"><span class="pill">🔥 ${L.streak(state, now)} ${L.streak(state, now) === 1 ? 'Tag' : 'Tage'}</span><span class="pill">🪙 ${L.coins(state)}</span></div>
      <h1>1×1 Studio</h1>
      <button class="preview" data-go="room" aria-label="Mein Zimmer öffnen">${roomHtml()}</button>
      <p class="center"><strong>${today ? '✨ Tagesziel geschafft!' : '🎀 Heute wartet dein Tagesbonus'}</strong><br>
        <span class="muted">${n} von ${L.activeFacts(state).length} Rechnungen gemeistert</span></p>
      <button class="primary" data-play>Los geht's ♡</button>
      <button data-masse>📏 Masse üben</button>
      <div class="grid3">
        <button data-go="room">🛏️ Zimmer</button>
        <button data-go="map">🗺️ Karte</button>
        <button data-go="parents">🔒 Eltern</button>
      </div>
      <p class="top" style="justify-content:center;font-weight:400;font-size:.85rem">${syncLine}</p>`);
    app.querySelectorAll('.preview .item').forEach(el => el.removeAttribute('tabindex'));
    on('[data-play]', play);
    on('[data-masse]', masseMenu);
    on('[data-go]', el => ({ room: () => room(), map, parents: () => parents() }[el.dataset.go])());
  }
  function goHome() { home(); syncNow(); }

  // ---------- Üben ----------
  function play() {
    const queue = L.buildRound(state, new Date()).map(key => ({ key, retry: false }));
    const reduced = L.roundsOn(state, L.dayKey(new Date())) >= L.PAID_ROUNDS_PER_DAY;
    const stats = { right: 0, total: 0, coins: 0, stars: 0 };
    let i = 0;

    function ask() {
      if (i >= queue.length) return done();
      const item = queue[i];
      let [a, b] = item.key.split('x').map(Number);
      if (Math.random() < 0.5) [a, b] = [b, a];
      const result = a * b;
      let typed = '', locked = false, correcting = false, lastKey = 0;
      const started = performance.now();

      show('play', `
        <div class="top"><button class="small" data-quit>✕ Aufhören</button><span class="pill">Diese Runde: ${stats.coins} 🪙</span></div>
        <div class="bar"><i style="width:${(i / queue.length) * 100}%"></i></div>
        <div class="card center">
          <div class="timer" aria-hidden="true"><i id="time"></i></div>
          <div class="worth" id="worth"></div>
          <div class="question">${a} × ${b}</div>
          <div class="answer" id="ans"></div>
          <div class="feedback" id="fb">${item.retry ? 'Nochmals, du schaffst das!' : ''}</div>
        </div>
        <div class="keypad">
          ${[1,2,3,4,5,6,7,8,9].map(d => `<button data-k="${d}">${d}</button>`).join('')}
          <button data-k="del" aria-label="Löschen">⌫</button><button data-k="0">0</button><button data-k="ok" class="ok">OK</button>
        </div>`);
      const ans = app.querySelector('#ans'), fb = app.querySelector('#fb');
      const next = ms => { timer = setTimeout(() => { i++; ask(); }, ms); };

      // Zeitbalken: läuft herunter, die erreichbaren Münzen sinken mit
      const barSec = state.settings.barSec;
      const time = app.querySelector('#time'), worth = app.querySelector('#worth');
      function tick() {
        if (!time.isConnected || locked || correcting) return;
        const ms = performance.now() - started;
        const rest = Math.max(0, 1 - ms / (barSec * 1000));
        time.style.width = rest * 100 + '%';
        time.className = rest > 0.5 ? '' : rest > 0.25 ? 'warn' : 'low';
        worth.textContent = !item.retry ? '+' + L.points(ms, barSec, reduced) + ' 🪙' : '';
        requestAnimationFrame(tick);
      }
      tick();

      function press(k) {
        if (locked) return;
        if (k === 'del') typed = typed.slice(0, -1);
        else if (k === 'ok') return submit();
        else if (typed.length < 3) { typed += k; lastKey = performance.now(); }
        ans.textContent = typed;
      }
      function submit() {
        if (!typed) return;
        const ok = Number(typed) === result;
        if (correcting) {
          if (ok) { locked = true; fb.innerHTML = '<span class="good">Genau!</span>'; next(600); }
          else { typed = ''; ans.textContent = ''; }
          return;
        }
        stats.total++;
        if (ok) stats.right++;
        let gain = 0, res = { fast: false, newlyMastered: false };
        // Wiederholungen in derselben Runde ändern die Stufe nicht
        if (!item.retry) res = L.answer(state, item.key, ok, lastKey - started, new Date());
        const pts = L.points(lastKey - started, barSec, reduced);
        if (ok && !item.retry) gain = pts + (res.newlyMastered ? 10 : 0);
        if (res.newlyMastered) stats.stars++;
        stats.coins += gain;
        save();
        if (ok) {
          locked = true;
          // Balken und Anzeige auf den Moment der letzten Ziffer stellen
          time.style.width = Math.max(0, 1 - (lastKey - started) / (barSec * 1000)) * 100 + '%';
          worth.textContent = '';
          const full = L.points(lastKey - started, barSec);
          const msg = res.newlyMastered ? '⭐ Gemeistert!' : full === 5 ? '✨ Iconic!' : full >= 3 ? 'Mega!' : 'Richtig!';
          fb.innerHTML = `<span class="good">${msg}${gain ? ' +' + gain + ' 🪙' : ''}</span>`;
          next(res.newlyMastered ? 1500 : 800);
        } else {
          correcting = true; typed = ''; ans.textContent = ''; worth.textContent = '';
          fb.innerHTML = `<span class="bad">${a} × ${b} = ${result}. Tippe die Lösung ein.</span>`;
          if (queue.filter(q => q.key === item.key && q.retry).length < 2) {
            queue.splice(Math.min(i + 3, queue.length), 0, { key: item.key, retry: true });
          }
        }
      }
      // Tasten reagieren sofort beim Berühren (nicht erst beim Loslassen), damit auch schnelles
      // Tippen mit überlappenden Fingern jede Ziffer zählt. click (detail 0) bleibt für Tastatur und Screenreader.
      app.querySelectorAll('[data-k]').forEach(el => {
        el.addEventListener('pointerdown', ev => { ev.preventDefault(); press(el.dataset.k); });
        el.addEventListener('click', ev => { if (ev.detail === 0) press(el.dataset.k); });
      });
      on('[data-quit]', () => { goHome(); if (stats.coins) toast('Münzen gibt es erst am Ende der Runde.'); });
      keyHandler = e => {
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === 'Backspace') press('del');
        else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
      };
    }

    function done() {
      const { bonus, firstToday } = L.finishRound(state, deviceId, new Date());
      L.earn(state, deviceId, stats.coins);
      stats.coins += bonus;
      changed();
      show('done', `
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
      on('[data-go]', () => canShop() ? room('shop') : goHome());
      on('[data-again]', play);
      on('[data-home]', goHome);
    }
    ask();
  }

  // ---------- Masse üben (Länge, Gewicht, Hohlmasse, Geld) ----------
  const UO = { store: 'units', barSec: M.BAR_SEC };
  function masseMenu() {
    const part = keys => { const n = keys.filter(k => L.factOf(state, k, 'units').l >= 4).length; return `${n} von ${keys.length} gemeistert`; };
    show('masse', `
      ${header('Masse üben')}
      <p class="center muted">Was möchtest du heute üben?<br>Zum Beispiel: wie viele km sind 3600 m?</p>
      <div class="grid2 cats">
        ${M.CAT_ORDER.map(c => `<button class="cat" data-cat="${c}"><span class="big">${M.CATS[c].icon}</span>${M.CATS[c].name}<small class="muted">${part(M.keysOf(c))}</small></button>`).join('')}
      </div>
      <button class="primary" data-cat="all">✨ Alles gemischt</button>
      <p class="center muted">${part(M.KEYS)}</p>`);
    on('[data-home]', goHome);
    on('[data-cat]', el => masse(el.dataset.cat === 'all' ? '' : el.dataset.cat));
  }

  function masse(cat) {
    const keys = M.keysOf(cat);
    const queue = L.buildRound(state, new Date(), Math.random, { keys, store: 'units', len: M.ROUND_LEN }).map(key => ({ key, retry: false }));
    const reduced = L.roundsOn(state, L.dayKey(new Date())) >= L.PAID_ROUNDS_PER_DAY;
    const stats = { right: 0, total: 0, coins: 0, stars: 0 };
    let i = 0;

    function ask() {
      if (i >= queue.length) return done();
      const item = queue[i];
      const q = M.make(item.key);
      const dec = M.decimalChar(q.unit);
      let typed = '', locked = false, correcting = false, lastKey = 0;
      const started = performance.now();

      show('play', `
        <div class="top"><button class="small" data-quit>✕ Aufhören</button><span class="pill">Diese Runde: ${stats.coins} 🪙</span></div>
        <div class="bar"><i style="width:${(i / queue.length) * 100}%"></i></div>
        <div class="card center">
          <div class="timer" aria-hidden="true"><i id="time"></i></div>
          <div class="worth" id="worth"></div>
          <div class="tag muted">${M.CATS[q.cat].icon} ${M.CATS[q.cat].name}</div>
          <div class="question q-masse">${esc(q.text)}</div>
          <div class="eq"><span class="eqs">=</span><div class="answer" id="ans"></div><span class="unit">${esc(q.unit)}</span></div>
          <div class="feedback" id="fb">${item.retry ? 'Nochmals, du schaffst das!' : ''}</div>
        </div>
        <div class="keypad masse">
          ${[1,2,3,4,5,6,7,8,9].map(d => `<button data-k="${d}">${d}</button>`).join('')}
          <button data-k="dec" aria-label="Komma">${dec}</button><button data-k="0">0</button><button data-k="del" aria-label="Löschen">⌫</button>
          <button data-k="ok" class="ok wide">OK</button>
        </div>`);
      const ans = app.querySelector('#ans'), fb = app.querySelector('#fb');
      const next = ms => { timer = setTimeout(() => { i++; ask(); }, ms); };

      const barSec = M.BAR_SEC;
      const time = app.querySelector('#time'), worth = app.querySelector('#worth');
      function tick() {
        if (!time.isConnected || locked || correcting) return;
        const ms = performance.now() - started;
        const rest = Math.max(0, 1 - ms / (barSec * 1000));
        time.style.width = rest * 100 + '%';
        time.className = rest > 0.5 ? '' : rest > 0.25 ? 'warn' : 'low';
        worth.textContent = !item.retry ? '+' + L.points(ms, barSec, reduced) + ' 🪙' : '';
        requestAnimationFrame(tick);
      }
      tick();

      function press(k) {
        if (locked) return;
        if (k === 'del') typed = typed.slice(0, -1);
        else if (k === 'ok') return submit();
        else if (k === 'dec') { if (typed && !typed.includes(dec)) { typed += dec; lastKey = performance.now(); } }
        else if (typed.length < 9) { typed += k; lastKey = performance.now(); }
        ans.textContent = typed;
      }
      function submit() {
        if (!typed) return;
        const ok = M.isRight(typed, q.answer);
        if (correcting) {
          if (ok) { locked = true; fb.innerHTML = '<span class="good">Genau!</span>'; next(600); }
          else { typed = ''; ans.textContent = ''; }
          return;
        }
        stats.total++;
        if (ok) stats.right++;
        let gain = 0, res = { fast: false, newlyMastered: false };
        if (!item.retry) res = L.answer(state, item.key, ok, lastKey - started, new Date(), UO);
        const pts = L.points(lastKey - started, barSec, reduced);
        if (ok && !item.retry) gain = pts + (res.newlyMastered ? 10 : 0);
        if (res.newlyMastered) stats.stars++;
        stats.coins += gain;
        save();
        if (ok) {
          locked = true;
          time.style.width = Math.max(0, 1 - (lastKey - started) / (barSec * 1000)) * 100 + '%';
          worth.textContent = '';
          const full = L.points(lastKey - started, barSec);
          const msg = res.newlyMastered ? '⭐ Gemeistert!' : full === 5 ? '✨ Iconic!' : full >= 3 ? 'Mega!' : 'Richtig!';
          fb.innerHTML = `<span class="good">${msg}${gain ? ' +' + gain + ' 🪙' : ''}</span>`;
          next(res.newlyMastered ? 1500 : 800);
        } else {
          correcting = true; typed = ''; ans.textContent = ''; worth.textContent = '';
          fb.innerHTML = `<span class="bad">${esc(q.text)} = ${esc(q.shown)} ${esc(q.unit)}. Tippe die Lösung ein.</span>`;
          if (queue.filter(x => x.key === item.key && x.retry).length < 2) {
            queue.splice(Math.min(i + 3, queue.length), 0, { key: item.key, retry: true });
          }
        }
      }
      app.querySelectorAll('[data-k]').forEach(el => {
        el.addEventListener('pointerdown', ev => { ev.preventDefault(); press(el.dataset.k); });
        el.addEventListener('click', ev => { if (ev.detail === 0) press(el.dataset.k); });
      });
      on('[data-quit]', () => { masseMenu(); if (stats.coins) toast('Münzen gibt es erst am Ende der Runde.'); });
      keyHandler = e => {
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === ',' || e.key === '.') press('dec');
        else if (e.key === 'Backspace') press('del');
        else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
      };
    }

    function done() {
      const { bonus, firstToday } = L.finishRound(state, deviceId, new Date());
      L.earn(state, deviceId, stats.coins);
      stats.coins += bonus;
      changed();
      show('done', `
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
        <button data-menu>Anderes Thema</button>
        <button data-home>Zum Start</button>`);
      on('[data-go]', () => canShop() ? room('shop') : goHome());
      on('[data-again]', () => masse(cat));
      on('[data-menu]', masseMenu);
      on('[data-home]', goHome);
    }
    ask();
  }

  // ---------- Mein Zimmer ----------
  function setPlace(id, change) {
    const old = state.room.place[id] || { x: 50, y: 80, f: 0, on: 1, k: 3, t: 0 };
    const q = Object.assign({}, old, change, { k: 3, t: Math.max(Date.now(), old.t + 1) });
    const g = fit(itemById(id), q.x, q.y);
    q.x = Math.round(g.x * 10) / 10; q.y = Math.round(g.y * 10) / 10;
    state.room.place[id] = q;
  }

  function room(tab, selected) {
    tab = tab || 'room';
    const stored = R.ITEMS.filter(it => state.room.owned[it.id] && !(state.room.place[it.id] || {}).on);
    const tabs = `<div class="tabs"><button class="small" data-tab="room" aria-pressed="${tab === 'room'}">Einrichten</button>
      <button class="small" data-tab="shop" aria-pressed="${tab === 'shop'}">Shop</button></div>`;
    let body;
    if (tab === 'room') {
      const sel = selected && itemById(selected);
      const sq = sel && state.room.place[selected];
      const onName = sq && sq.p && state.room.place[sq.p] && state.room.place[sq.p].on ? itemById(sq.p).name : '';
      body = `${roomHtml(selected)}
        <div class="card tools">${sel
          ? `<div class="row"><strong>${sel.name}${onName ? `<br><span class="muted">steht auf: ${onName}</span>` : ''}</strong><span>${onName ? '<button class="small" data-down>↓ Boden</button> ' : ''}<button class="small" data-flip>↔ Drehen</button> <button class="small" data-store>Wegräumen</button></span></div>`
          : `<p class="muted">${Object.keys(state.room.owned).length ? 'Zieh die Sachen mit dem Finger oder der Maus an ihren Platz. Kerzen, Vase, Lampe und Katze rasten auf Tischen, Regal und Hocker ein (die Katze auch auf Sofa, Sessel und Bett). Bilder und Fenster hängen an der Wand.' : 'Noch ist dein Zimmer leer. Im Shop gibt es die ersten Sachen.'}</p>`}</div>
        ${stored.length ? `<div class="card"><h2>Im Lager</h2><div class="goods">${stored.map(it =>
          `<button class="good-card" data-unstore="${it.id}">${art(it)}<span>${it.name}</span></button>`).join('')}</div></div>` : ''}`;
    } else {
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
    const scroll = window.scrollY, same = screen === 'room-' + tab;
    show('room-' + tab, header('Mein Zimmer') + tabs + body);
    if (same) window.scrollTo(0, scroll);

    on('[data-home]', goHome);
    on('[data-tab]', el => room(el.dataset.tab));
    on('[data-flip]', () => { setPlace(selected, { f: state.room.place[selected].f ? 0 : 1 }); changed(); room('room', selected); });
    // alles, was auf diesem Möbelstück steht, kommt auf den Boden davor
    const release = pid => R.ITEMS.forEach(ch => {
      const cq = state.room.place[ch.id], pq = state.room.place[pid];
      if (cq && cq.p === pid) { const l = layout(ch, cq); setPlace(ch.id, { p: null, x: l.x, y: pq.y + 2 }); }
    });
    on('[data-down]', () => {
      const q = state.room.place[selected], l = layout(itemById(selected), q), pq = state.room.place[q.p];
      setPlace(selected, { p: null, x: l.x, y: pq ? pq.y + 2 : l.y + 8 });
      changed(); room('room', selected);
    });
    on('[data-store]', () => { release(selected); setPlace(selected, { on: 0, p: null }); changed(); room('room'); });
    on('[data-unstore]', el => { setPlace(el.dataset.unstore, { on: 1 }); changed(); room('room', el.dataset.unstore); });
    on('[data-buy]', el => {
      const it = itemById(el.dataset.buy);
      const label = el.querySelector('b');
      if (!el.dataset.armed) {
        el.dataset.armed = '1'; const old = label.textContent; label.textContent = 'Kaufen?';
        setTimeout(() => { delete el.dataset.armed; label.textContent = old; }, 3000);
        return;
      }
      if (state.room.owned[it.id] || !L.spend(state, deviceId, it.price)) return;
      state.room.owned[it.id] = Date.now();
      setPlace(it.id, { x: it.at[0], y: it.at[1], on: 1, p: null });
      if (it.sits) {   // gleich auf einen passenden Tisch stellen, falls einer da ist
        const par = placed().find(o => o.top && (o.top.kind === 'table' || it.sits === 'any') && !state.room.place[o.id].p);
        if (par) setPlace(it.id, { p: par.id, u: 0.5 });
      }
      changed(); room('room', it.id);
      toast('Neu! Zieh es an seinen Platz.');
    });
    on('[data-paint]', el => {
      const [kind, key] = el.dataset.paint.split(':');
      const price = (kind === 'wall' ? R.WALLS : R.FLOORS)[key][1];
      if (price && !state.room.owned[kind + ':' + key]) {
        if (!el.dataset.armed) {
          el.dataset.armed = '1'; const label = el.querySelector('b'), old = label.textContent; label.textContent = 'Kaufen?';
          setTimeout(() => { delete el.dataset.armed; label.textContent = old; }, 3000);
          return;
        }
        if (!L.spend(state, deviceId, price)) return;
        state.room.owned[kind + ':' + key] = Date.now();
      }
      state.room[kind] = { v: key, t: Date.now() };
      changed(); room('shop');
    });
    if (tab === 'room') arrange(selected);
  }

  // Ziehen mit Finger oder Maus, Feinschieben mit den Pfeiltasten
  function arrange(selected) {
    const box = app.querySelector('#room');
    box.addEventListener('pointerdown', ev => { if (!ev.target.closest('.item') && selected) room('room'); });
    box.querySelectorAll('.item').forEach(el => {
      const id = el.dataset.item, it = itemById(id);
      // verhindert, dass die Seite beim Ziehen mitscrollt
      el.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
      el.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        const area = box.getBoundingClientRect();
        const start = layout(it, state.room.place[id]);
        const from = { x: ev.clientX, y: ev.clientY };
        let x = start.x, y = start.y, moved = false, seat = null;
        el.setPointerCapture(ev.pointerId);
        el.classList.add('sel');
        const move = m => {
          const dx = m.clientX - from.x, dy = m.clientY - from.y;
          if (!moved && Math.hypot(dx, dy) < 4) return;
          moved = true;
          const raw = { x: start.x + dx / area.width * 100, y: start.y + dy / area.height * 100 };
          const hit = it.sits ? findSeat(it, raw) : null;
          let g;
          if (hit) {
            const { sf } = hit;
            g = { x: clamp(raw.x, sf.x0, sf.x1), y: sf.y, w: it.w * dscale(sf.py), z: sf.z + 1 };
            seat = { p: hit.id, u: sf.x1 > sf.x0 ? (g.x - sf.x0) / (sf.x1 - sf.x0) : 0.5 };
          } else { g = layout(it, { x: raw.x, y: raw.y }); seat = null; }
          x = g.x; y = g.y;
          el.style.cssText = css(g);
          box.querySelectorAll('.item').forEach(o => o.classList.toggle('snap', !!seat && o.dataset.item === seat.p));
        };
        const up = () => {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up);
          el.removeEventListener('pointercancel', up);
          if (moved) { setPlace(id, seat ? { p: seat.p, u: seat.u, x, y } : { p: null, x, y }); changed(); }
          room('room', id);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
      });
      el.addEventListener('keydown', ev => {
        const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[ev.key];
        if (!step && ev.key !== 'Enter') return;
        ev.preventDefault();
        if (step) {
          const q = state.room.place[id];
          if (q.p) { if (step[0]) setPlace(id, { u: clamp((q.u == null ? 0.5 : q.u) + step[0] * 0.025, 0, 1) }); }
          else setPlace(id, { x: q.x + step[0], y: q.y + step[1] });
          changed();
        }
        room('room', id);
        app.querySelector(`[data-item="${id}"]`).focus();
      });
    });
  }

  // ---------- Karte ----------
  const levelClass = f => !f.n ? 'l-new' : f.l <= 1 ? 'l-low' : f.l === 2 ? 'l-mid' : f.l === 3 ? 'l-ok' : 'l-top';
  function mapHtml() {
    const nums = [1,2,3,4,5,6,7,8,9,10,11,12];
    const active = L.activeFacts(state);
    return `<div class="map"><span>×</span>${nums.map(n => `<span>${n}</span>`).join('')}
      ${nums.map(a => `<span>${a}</span>` + nums.map(b => {
        const key = Math.min(a, b) + 'x' + Math.max(a, b), f = L.factOf(state, key);
        return `<span class="${levelClass(f)}${active.includes(key) ? '' : ' off'}" title="${a}×${b}">${f.l >= 4 ? '★' : a * b}</span>`;
      }).join('')).join('')}</div>`;
  }
  function map() {
    show('map', `
      ${header('Meine Karte')}
      <div class="card">${mapHtml()}
        <p class="muted">Grau: noch neu · Rot: üben · Gelb: wird besser · Hellgrün: sitzt fast · ★ gemeistert</p>
        <p class="muted">Einen Stern gibt es nach 3 schnellen richtigen Antworten in Folge, verteilt auf mindestens 2 Tage.</p>
      </div>`);
    on('[data-home]', goHome);
  }

  // ---------- Eltern ----------
  function parents(unlocked) {
    const pin = state.settings.pin;
    if (!unlocked) {
      show('pin', `
        ${header('Eltern')}
        <form class="card">
          <h2>${pin ? 'PIN eingeben' : 'Neue Eltern-PIN festlegen'}</h2>
          <input id="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="4 Ziffern" autocomplete="off">
          <button class="small">Weiter</button>
        </form>`);
      on('[data-home]', goHome);
      app.querySelector('form').addEventListener('submit', e => {
        e.preventDefault();
        const v = app.querySelector('#pin').value;
        if (!pin) { state.settings.pin = v; state.settings.t = Date.now(); changed(); parents(true); }
        else if (v === pin) parents(true);
        else toast('Falsche PIN');
      });
      app.querySelector('#pin').focus();
      return;
    }

    const s = state.settings;
    const now = new Date();
    const week = [];
    for (let d = 6; d >= 0; d--) {
      const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, 12);
      week.push(`<div class="center" style="display:flex;flex-direction:column"><strong>${L.roundsOn(state, L.dayKey(x))}</strong><span class="muted">${['So','Mo','Di','Mi','Do','Fr','Sa'][x.getDay()]}</span></div>`);
    }
    const hard = L.activeFacts(state).filter(k => { const f = L.factOf(state, k); return f.n && f.l < 3; }).map(k => k.replace('x', '×'));

    let syncBox;
    if (!S.configured()) {
      syncBox = '<p class="muted">Noch nicht eingerichtet. Der Fortschritt bleibt nur auf diesem Gerät (siehe ANLEITUNG.md).</p>';
    } else if (!familyCode) {
      syncBox = `<button class="small" data-newcode>Erstes Gerät: Familiencode erzeugen</button>
        <input id="code" placeholder="Weiteres Gerät: Code einfügen" autocapitalize="none" autocomplete="off" spellcheck="false">
        <button class="small" data-join>Verbinden</button>`;
    } else {
      syncBox = `<p class="muted">Familiencode (geheim halten):</p><div class="code">${esc(familyCode)}</div>
        <button class="small" data-copy="code">Code kopieren</button>
        <button class="small" data-copy="link">Link für weiteres Gerät kopieren</button>
        <p class="muted">Status: ${syncStatus === 'ok' ? 'abgeglichen ✓' : esc(syncStatus || 'läuft …')}</p>
        <button class="small" data-sync>Jetzt abgleichen</button>
        <button class="small" data-leave>Dieses Gerät trennen</button>`;
    }

    show('parents', `
      ${header('Eltern')}
      <div class="card"><h2>Runden in den letzten 7 Tagen</h2><div class="row">${week.join('')}</div></div>
      <div class="card"><h2>Stand</h2>${mapHtml()}
        <p class="muted">Gemeistert: ${mastered()} / ${L.activeFacts(state).length}<br>Noch wacklig: ${hard.join(', ') || 'nichts'}</p></div>
      <div class="card"><h2>Welche Reihen üben?</h2>
        <div class="rows">${[1,2,3,4,5,6,7,8,9,10,11,12].map(n =>
          `<label><input type="checkbox" value="${n}" ${s.rows.includes(n) ? 'checked' : ''}>${n}er</label>`).join('')}</div>
        <p class="muted">Nur «12er» angehakt = 1×12 bis 12×12.</p>
        <h2>Schwierigkeit</h2>
        <div class="row"><span>Zeitbalken (Sekunden)</span><input class="num" id="fast" type="number" min="2" max="15" value="${s.barSec}"></div>
        <div class="row"><span>Aufgaben pro Runde</span><input class="num" id="len" type="number" min="5" max="40" value="${s.roundLen}"></div>
        <button class="small" data-save>Speichern</button></div>
      <div class="card"><h2>Geräte abgleichen</h2>${syncBox}</div>
      <div class="card"><button class="small" data-reset>Alles auf null setzen</button><p class="muted">Löscht Fortschritt, Münzen und Zimmer auf allen verbundenen Geräten.</p></div>`);

    on('[data-home]', goHome);
    on('[data-save]', () => {
      const rows = [...app.querySelectorAll('.rows input:checked')].map(i => Number(i.value));
      if (!rows.length) return toast('Bitte mindestens eine Reihe wählen.');
      const num = (v, lo, hi, d) => clamp(Math.round(Number(v)) || d, lo, hi);
      state.settings = Object.assign({}, state.settings, {
        rows, t: Date.now(),
        barSec: num(app.querySelector('#fast').value, 2, 15, 5),
        roundLen: num(app.querySelector('#len').value, 5, 40, 15)
      });
      changed(); parents(true); toast('Gespeichert');
    });
    on('[data-newcode]', async () => {
      familyCode = S.newCode(); store.set('ee-code', familyCode);
      await syncNow(); parents(true);
    });
    on('[data-join]', async () => { await join(app.querySelector('#code').value); parents(true); });
    on('[data-copy]', el => {
      const text = el.dataset.copy === 'code' ? familyCode : location.origin + location.pathname + '#code=' + familyCode;
      navigator.clipboard.writeText(text).then(() => toast('Kopiert'), () => prompt('Zum Kopieren:', text));
    });
    on('[data-sync]', async () => { await syncNow(); parents(true); });
    on('[data-leave]', () => { familyCode = ''; syncStatus = ''; store.del('ee-code'); parents(true); });
    on('[data-reset]', el => {
      if (!sure(el)) return;
      const fresh = L.emptyState();
      fresh.epoch = Date.now();
      fresh.settings = state.settings;
      state = fresh; changed(); parents(true);
    });
  }

  async function join(input) {
    const code = String(input).trim().toLowerCase();
    if (!/^[a-z0-9]{20,40}$/.test(code)) return toast('Das ist kein gültiger Code.');
    try {
      if (!await S.read(code)) return toast('Zu diesem Code gibt es keinen Stand. Tippfehler?');
    } catch (e) { return toast(e.message); }
    state.settings.t = 0; // PIN und Einstellungen vom bestehenden Stand übernehmen
    familyCode = code; store.set('ee-code', code);
    await syncNow();
    toast('Gerät verbunden ✓');
  }

  document.addEventListener('keydown', e => { if (keyHandler) keyHandler(e); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  window.addEventListener('online', syncNow);

  // Zimmer-Version 3 (Perspektive): ältere Positionen auf die neuen Standardplätze setzen
  Object.entries(state.room.place).forEach(([id, q]) => {
    const it = itemById(id);
    if (it && q.k !== 3) state.room.place[id] = { x: it.at[0], y: it.at[1], f: q.f || 0, on: q.on, k: 3, t: Date.now() };
  });
  save();

  home();
  const linked = location.hash.match(/^#code=([a-z0-9]+)$/);
  if (linked && S.configured()) {
    history.replaceState(null, '', location.pathname);
    join(linked[1]).then(home);
  } else syncNow();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
