(function () {
  'use strict';
  const L = window.Logic, S = window.Sync, R = window.Room, M = window.Masse, TH = window.Themen;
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

  // ---------- Zimmer (isometrisch, Raster) ----------
  const C = R.C, HW = C.HW, HH = C.HH, BW = C.BASE_W, BH = C.BASE_H;
  let curRoom = store.get('ee-room') || 'r1';          // Zimmer, das gerade angezeigt wird
  if (L.roomDef(curRoom).id !== curRoom || !L.unlocked(state, curRoom)) curRoom = 'r1';
  let GN = 8, GM = 8;                                   // Raumgrösse in Kästchen (aus dem Zimmer)
  const syncSize = () => { const d = L.roomDef(curRoom); GN = d.n; GM = d.m; };
  // Türen des aktuellen Zimmers (aus dem Grundriss in houses.js), mit Symbol und Beschriftung des Ziels
  // Tür zum Flur: führt direkt in das nächste offene Zimmer, das vom Flur aus erreichbar ist (die Tür, die dieser am nächsten liegt)
  const hallTarget = (rid, d) => {
    const H = L.HOUSE, mid = x => x.dir === 'h' ? [x.x + x.len / 2, x.y] : [x.x, x.y + x.len / 2], me = H.doors.find(x => x.id === d.id);
    if (!me) return null;
    const m = mid(me), dist = x => { const p = mid(x); return Math.hypot(p[0] - m[0], p[1] - m[1]); };
    const cand = H.doors.filter(x => x.id !== me.id && x.b && (x.a === d.to || x.b === d.to)).map(x => ({ x, to: x.a === d.to ? x.b : x.a }))
      .filter(c => c.to !== rid && H.space(c.to) && H.space(c.to).kind === 'room' && L.unlocked(state, c.to)).sort((p, q) => dist(p.x) - dist(q.x));
    return cand.length ? cand[0].to : null;
  };
  const doorsOf = rid => L.HOUSE.roomDoors(rid).map(d => {
    let sp = L.HOUSE.space(d.to), via = false;
    if (sp && sp.kind === 'hall') { const t = hallTarget(rid, d); if (t) { sp = L.HOUSE.space(t); via = true; } }
    let icon = '🚪', label = 'Tür nach draussen';
    if (sp && sp.kind === 'room') { const open = L.unlocked(state, sp.id); icon = open ? sp.icon : '🔒'; label = 'Tür zu ' + sp.name + (open ? '' : ' (gesperrt)') + (via ? ' (durch den Flur)' : ''); }
    else if (sp && sp.kind === 'hall') { icon = '🏠'; label = 'Tür zum Flur, Grundriss öffnen'; }
    else if (sp) { icon = '❓'; label = 'Tür zu einem künftigen Zimmer'; }
    return Object.assign({}, d, { icon, label, goes: sp && sp.kind === 'room' ? sp.id : null });
  });
  const doorCells = () => L.HOUSE.roomDoors(curRoom).reduce((a, d) => a.concat(d.cells), []);
  const onDoorCell = (i, j, di, dj) => doorCells().some(c => c.i >= i && c.i < i + di && c.j >= j && c.j < j + dj);
  const look = kind => L.lookOf(state, curRoom, kind);
  const layout = () => R.layout(GN, GM);
  // Kamera: z = 1 ist die höchste Zoomstufe (Kästchen so gross wie im 8x8-Raum), kleinere Werte zoomen heraus.
  // (cx, cy) ist die linke obere Ecke des sichtbaren Ausschnitts in Zeichenkoordinaten.
  const cam = { z: 1, cx: 0, cy: 0 };
  let roomMode = 'view', camReady = false;               // 'view' = Ansehen (zoomen, verschieben), 'edit' = Einrichten (Möbel ziehen)
  const zoomMin = () => { const Ly = layout(); return Math.min(1, BW / Ly.VW, BH / Ly.VH); };
  function camClamp() {
    const Ly = layout(), w = BW / cam.z, h = BH / cam.z;
    cam.z = clamp(cam.z, zoomMin(), 1);
    const w2 = BW / cam.z, h2 = BH / cam.z;
    cam.cx = w2 >= Ly.VW ? (Ly.VW - w2) / 2 : clamp(cam.cx, 0, Ly.VW - w2);
    cam.cy = h2 >= Ly.VH ? (Ly.VH - h2) / 2 : clamp(cam.cy, 0, Ly.VH - h2);
  }
  function camApply(svg) {
    camClamp();
    if (svg) svg.setAttribute('viewBox', `${Math.round(cam.cx * 10) / 10} ${Math.round(cam.cy * 10) / 10} ${Math.round(BW / cam.z * 10) / 10} ${Math.round(BH / cam.z * 10) / 10}`);
  }
  function camFit() { cam.z = zoomMin(); cam.cx = 0; cam.cy = 0; camClamp(); }
  // Ausschnitt auf ein Möbelstück zentrieren (mit der aktuellen Zoomstufe)
  function focusItem(id) {
    const it = itemById(id), q = state.room.place[id];
    if (!it || !q || !q.on) return;
    const g = geom(it, q), Ly = layout();
    const p = g.wall ? (g.wl === 'L' ? R.proj(0, g.s + g.w / 2, g.z + g.h / 2) : R.proj(g.s + g.w / 2, 0, g.z + g.h / 2))
                     : R.proj(g.i + g.di / 2, g.j + g.dj / 2, (g.z || 0) + 20);
    cam.cx = Ly.OX + p[0] - BW / cam.z / 2; cam.cy = Ly.OY + p[1] - BH / cam.z / 2;
    camClamp();
  }
  function setMode(mode) {
    if (mode === 'edit' && cam.z < 1) {                  // zum Einrichten voll hineinzoomen, auf der Mitte des Ausschnitts
      const mx = cam.cx + BW / cam.z / 2, my = cam.cy + BH / cam.z / 2;
      cam.z = 1; cam.cx = mx - BW / 2; cam.cy = my - BH / 2; camClamp();
    }
    roomMode = mode;
  }
  // Möbel gibt es als einzelne Exemplare: das erste heisst wie sein Typ ("stuhl"), weitere "stuhl#ab12". Ein Exemplar erbt alles vom Typ.
  const typeOf = id => String(id).split('#')[0];
  const insts = {};
  const itemById = id => {
    let c = insts[id];
    if (!c) { const t = R.ITEMS.find(i => i.id === typeOf(id)); if (!t) return null; c = insts[id] = Object.assign(Object.create(t), { id, type: t.id }); }
    return c;
  };
  const typeRank = id => R.ITEMS.findIndex(i => i.id === typeOf(id));
  const allItems = () => Object.keys(state.room.owned).filter(k => !k.includes(':') && itemById(k)).sort((a, b) => typeRank(a) - typeRank(b) || a.localeCompare(b)).map(itemById);
  const countOf = type => allItems().filter(it => it.type === type).length;
  const roomOf = q => (q && q.r) || 'r1';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const isWall = it => it.kind === 'wall';
  const isRug = it => it.kind === 'rug';
  const placed = () => allItems().filter(it => { const q = state.room.place[it.id]; return q && q.on && roomOf(q) === curRoom; });
  const dims = (it, f) => (f & 1) ? [it.fp[1], it.fp[0]] : [it.fp[0], it.fp[1]];
  // Drehung f = 0..3 (Vierteldrehungen). Feld (cu, cv) der Oberfläche <-> Feld (wi, wj) relativ zur Ecke des Möbelstücks im Raster
  const loc2w = (it, f, cu, cv) => { const a = it.fp[0], b = it.fp[1]; f = f & 3; return f === 0 ? [cu, cv] : f === 1 ? [b - 1 - cv, cu] : f === 2 ? [a - 1 - cu, b - 1 - cv] : [cv, a - 1 - cu]; };
  const w2loc = (it, f, wi, wj) => { const a = it.fp[0], b = it.fp[1]; f = f & 3; return f === 0 ? [wi, wj] : f === 1 ? [wj, b - 1 - wi] : f === 2 ? [a - 1 - wi, b - 1 - wj] : [a - 1 - wj, wi]; };
  const wallLen = wl => wl === 'L' ? GM : GN;

  // Lage eines Möbelstücks im Raster. Was auf einem Möbelstück steht (q.p), liegt auf einem Feld von dessen Oberfläche.
  function geom(it, q) {
    if (isWall(it)) return { wall: true, wl: q.wl, s: q.s, w: it.w, z: it.z, h: it.h };
    if (q.p) {
      const par = itemById(q.p), pq = state.room.place[q.p];
      if (par && pq && pq.on && !pq.p && par.top) {
        const w = loc2w(par, pq.f || 0, q.cu || 0, q.cv || 0);
        return { i: pq.i + w[0], j: pq.j + w[1], di: 1, dj: 1, z: par.top.z, child: q.p, f: q.f || 0 };
      }
    }
    const [di, dj] = dims(it, q.f);
    return { i: q.i, j: q.j, di, dj, z: 0, f: q.f || 0 };
  }
  const overlap = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;
  // Passt das Möbelstück auf diese Stelle? Teppiche stören nur andere Teppiche, alles andere nur andere Möbel.
  function floorOk(it, f, i, j, except) {
    const [di, dj] = dims(it, f);
    if (i < 0 || j < 0 || i + di > GN || j + dj > GM) return false;
    if (onDoorCell(i, j, di, dj)) return false;   // vor Türen bleibt ein Feld frei
    return !placed().some(o => {
      const q = state.room.place[o.id];
      if (o.id === except || isWall(o) || q.p || isRug(o) !== isRug(it)) return false;
      const [oi, oj] = dims(o, q.f);
      return overlap(i, i + di, q.i, q.i + oi) && overlap(j, j + dj, q.j, q.j + oj);
    });
  }
  function nearestFloor(it, f, i, j, except) {
    let best = null;
    const [di, dj] = dims(it, f);
    for (let a = 0; a + di <= GN; a++) for (let b = 0; b + dj <= GM; b++) {
      if (!floorOk(it, f, a, b, except)) continue;
      const d = (a - i) * (a - i) + (b - j) * (b - j);
      if (!best || d < best.d) best = { i: a, j: b, d };
    }
    return best;
  }
  function wallOk(it, wl, s, except) {
    if (s < 0 || s + it.w > wallLen(wl)) return false;
    if (L.HOUSE.roomDoors(curRoom).some(d => d.wall === wl && overlap(s, s + it.w, d.s, d.s + d.len) && it.z < R.C.DOOR_H + 10)) return false;   // nicht vor oder in eine Tür hängen
    // Ecke: Wandmöbel ragen in den Raum, darum darf an der Ecke nur auf einer der beiden Wände etwas hängen
    if (s === 0 && placed().some(o => { const q = state.room.place[o.id]; return o.id !== except && isWall(o) && q.wl && q.wl !== wl && q.s === 0; })) return false;
    return !placed().some(o => {
      const q = state.room.place[o.id];
      if (o.id === except || !isWall(o) || q.wl !== wl) return false;
      return overlap(s, s + it.w, q.s, q.s + o.w) && overlap(it.z, it.z + it.h, o.z, o.z + o.h);
    });
  }
  function nearestWall(it, wl, s, except) {
    let best = null;
    [wl, wl === 'L' ? 'R' : 'L'].forEach((w, n) => {
      for (let a = 0; a + it.w <= wallLen(w); a++) {
        if (!wallOk(it, w, a, except)) continue;
        const d = Math.abs(a - s) + n * 100;
        if (!best || d < best.d) best = { wl: w, s: a, d };
      }
    });
    return best;
  }
  // Freies Feld auf der Oberfläche eines Möbelstücks (par = Möbel-Id)
  function seatFree(it, par, cu, cv, except) {
    const p = itemById(par), pq = state.room.place[par];
    if (!p || !p.top || !pq || !pq.on || pq.p || par === it.id) return false;
    if (!it.sits || (p.top.kind === 'soft' && it.sits !== 'any') || (p.top.kind === 'water' && it.sits !== 'water')) return false;
    if (cu < 0 || cv < 0 || cu >= p.fp[0] || cv >= p.fp[1]) return false;
    return !placed().some(o => { const q = state.room.place[o.id]; return o.id !== except && q.p === par && (q.cu || 0) === cu && (q.cv || 0) === cv; });
  }
  // Welches Feld einer Oberfläche liegt unter dem Bodenfeld (ci, cj)?
  function seatAt(it, ci, cj) {
    for (const par of placed()) {
      const pq = state.room.place[par.id];
      if (!par.top || pq.p || isWall(par) || par.id === it.id) continue;
      const [di, dj] = dims(par, pq.f), wi = ci - pq.i, wj = cj - pq.j;
      if (wi < 0 || wj < 0 || wi >= di || wj >= dj) continue;
      const [cu, cv] = w2loc(par, pq.f || 0, wi, wj);
      if (seatFree(it, par.id, cu, cv, it.id)) return { p: par.id, cu, cv };
    }
    return null;
  }
  // Neuen oder aus dem Lager geholten Gegenstand an einen freien Platz setzen. Gibt die Lage zurück oder null.
  function autoPlace(it, hint) {
    hint = hint || {};
    if (isWall(it)) {
      const w = nearestWall(it, hint.wl || 'L', hint.s == null ? 2 : hint.s, it.id);
      return w ? { wl: w.wl, s: w.s } : null;
    }
    if (it.sits) {
      for (const par of placed().filter(o => o.top && o.top.kind === (it.sits === 'water' ? 'water' : 'table'))) for (let cu = 0; cu < par.fp[0]; cu++) for (let cv = 0; cv < par.fp[1]; cv++) {
        if (seatFree(it, par.id, cu, cv, it.id)) return { p: par.id, cu, cv, f: 0 };
      }
    }
    const n = nearestFloor(it, 0, hint.i == null ? 3 : hint.i, hint.j == null ? 3 : hint.j, it.id)
      || nearestFloor(it, 1, hint.i == null ? 3 : hint.i, hint.j == null ? 3 : hint.j, it.id);
    if (!n) return null;
    return { i: n.i, j: n.j, f: floorOk(it, 0, n.i, n.j, it.id) ? 0 : 1, p: null };
  }
  function put(id, pos) {
    const old = state.room.place[id] || { t: 0 };
    state.room.place[id] = Object.assign({ k: 4, on: 1, f: pos.f || 0, t: Math.max(Date.now(), (old.t || 0) + 1), r: curRoom }, pos);
  }
  function stow(id) {
    const old = state.room.place[id] || { t: 0 };
    state.room.place[id] = { k: 4, on: 0, t: Math.max(Date.now(), (old.t || 0) + 1) };
  }
  // alles, was auf diesem Möbelstück steht, kommt an einen freien Platz
  function release(pid) {
    placed().forEach(ch => {
      const cq = state.room.place[ch.id];
      if (!cq || !cq.on || cq.p !== pid) return;
      const spot = autoPlace(ch, {});
      if (spot) put(ch.id, spot); else stow(ch.id);
    });
  }
  // Ordnung herstellen: Alles Ungültige (überlappt, ragt hinaus, steht auf nichts) bekommt einen neuen Platz.
  // Dazu werden alle Gegenstände kurz weggeräumt und der Reihe nach (grosse zuerst) wieder hingestellt.
  function repair() {
    const rank = it => (isRug(it) ? 0 : isWall(it) ? 1 : it.sits ? 3 : 2) * 100 - (isWall(it) ? 0 : it.fp[0] * it.fp[1]);
    const order = placed().sort((a, b) => rank(a) - rank(b));
    const keep = {};
    order.forEach(it => { keep[it.id] = state.room.place[it.id]; state.room.place[it.id] = Object.assign({}, keep[it.id], { on: 0 }); });
    let fix = false;
    order.forEach(it => {
      const q = keep[it.id];
      let ok;
      if (isWall(it)) ok = (q.wl === 'L' || q.wl === 'R') && Number.isInteger(q.s) && wallOk(it, q.wl, q.s, it.id);
      else if (q.p) ok = seatFree(it, q.p, q.cu || 0, q.cv || 0, it.id);
      else ok = Number.isInteger(q.i) && Number.isInteger(q.j) && floorOk(it, q.f || 0, q.i, q.j, it.id);
      if (ok) { state.room.place[it.id] = q; return; }
      fix = true;
      const spot = autoPlace(it, { i: q.i, j: q.j, wl: q.wl, s: q.s });
      if (spot) put(it.id, spot); else stow(it.id);
    });
    if (fix) save();
    return fix;
  }

  // Szene aufbauen. over = Gegenstand, der gerade gezogen wird: { id, geom, ok, seatP }. live = Raumseite (nicht die kleine Vorschau)
  function roomOpts(selected, over, live) {
    const things = [], walls = [];
    placed().forEach(it => {
      const q = state.room.place[it.id];
      const g = over && over.id === it.id ? over.geom : geom(it, q);
      if (g.wall) walls.push({ it, id: it.id, wl: g.wl, s: g.s, sel: selected === it.id });
      else things.push({ it, id: it.id, flip: g.f, i: g.i, j: g.j, di: g.di, dj: g.dj, z: g.z, child: g.child, sel: selected === it.id });
    });
    let ghost = null;
    if (over) {
      const g = over.geom;
      if (g.wall) ghost = { wl: g.wl, s: g.s, w: g.w, z: g.z, h: g.h, ok: over.ok };
      else ghost = { i: g.i, j: g.j, di: g.di, dj: g.dj, z: g.z, ok: over.ok };
    }
    return { n: GN, m: GM, wall: look('wall').v, floor: look('floor').v, things, walls, ghost, edit: !!live && roomMode === 'edit', drag: !!over, doors: doorsOf(curRoom) };
  }
  const roomSvg = (selected, over, live) => { syncSize(); return R.scene(roomOpts(selected, over, live)); };
  const zoombar = () => roomMode === 'view' && zoomMin() < 1
    ? '<div class="zoombar"><button data-zoom="in" aria-label="Hineinzoomen">＋</button><button data-zoom="out" aria-label="Herauszoomen">－</button><button data-zoom="fit" aria-label="Ganzer Raum">⤢</button></div>' : '';
  const roomHtml = (selected, live) => `<div class="room${live ? ' live' + (roomMode === 'edit' ? ' editing' : '') : ''}" id="room">${roomSvg(selected, null, live)}${live ? zoombar() : ''}</div>`;
  const thumb = it => R.thumb(it);
  // Möbel mit area (z. B. 'bad') gibt es nur in Zimmern mit passendem furnish
  const shopItems = () => R.ITEMS.filter(it => !it.area || it.area === L.roomDef(curRoom).furnish);
  const canShop = () => shopItems().some(it => !countOf(it.id) && it.price <= L.coins(state));
  // Neue Zimmer, deren Bedingung erfüllt ist, öffnen sich (und bleiben offen)
  function checkUnlocks() {
    const fresh = L.refreshUnlocks(state, TH.keyMap, new Date());
    if (fresh.length) { changed(); toast('🎉 Neues Zimmer: ' + fresh.map(r => L.roomDef(r).name).join(', ') + '!'); }
  }
  function repairAll() {
    const keep = curRoom;
    L.ROOMS.forEach(r => { curRoom = r.id; syncSize(); repair(); });
    curRoom = keep; syncSize();
  }

  // ---------- Start ----------
  function home() {
    const now = new Date();
    checkUnlocks();
    const today = L.roundsOn(state, L.dayKey(now));
    const n = mastered();
    const syncLine = !familyCode || !S.configured() ? ''
      : syncStatus === 'ok' ? '☁️ gespeichert' : syncStatus === 'offline' ? '📴 offline, wird später abgeglichen'
      : syncStatus ? '⚠️ ' + esc(syncStatus) : '☁️ …';
    show('home', `
      <div class="top"><span class="pill">🔥 ${L.streak(state, now)} ${L.streak(state, now) === 1 ? 'Tag' : 'Tage'}</span><span class="pill">🪙 ${L.coins(state)}</span></div>
      <h1>1×1 Studio</h1>
      <button class="preview" data-go="room" aria-label="Zimmer öffnen">${roomHtml()}</button>
      <p class="center"><strong>${today ? '✨ Tagesziel geschafft!' : '🎀 Heute wartet dein Tagesbonus'}</strong><br>
        <span class="muted">${n} von ${L.activeFacts(state).length} Rechnungen gemeistert</span></p>
      <button class="primary" data-play>Los geht's ♡</button>
      <button data-masse>${openTopics().length > 1 ? '📚 Themen üben' : '📏 Masse üben'}</button>
      <div class="grid3">
        <button data-go="room">🛏️ Zimmer</button>
        <button data-go="map">🗺️ Karte</button>
        <button data-go="parents">🔒 Eltern</button>
      </div>
      <p class="top" style="justify-content:center;font-weight:400;font-size:.85rem">${syncLine}</p>`);
    app.querySelectorAll('.preview .item').forEach(el => el.removeAttribute('tabindex'));
    on('[data-play]', play);
    on('[data-masse]', topicsMenu);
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

  // ---------- Themen üben (Masse, Grundrechenarten, Grosses Einmaleins, Brüche) ----------
  // Ein Thema ist übbar, sobald sein Zimmer offen ist.
  const openTopics = () => TH.ORDER.filter(id => L.ROOMS.some(r => r.topic === id && L.unlocked(state, r.id)));
  function topicsMenu() {
    const ids = openTopics();
    if (ids.length === 1) return topicMenu(ids[0]);
    const part = keys => keys.filter(k => L.factOf(state, k, 'units').l >= 4).length;
    show('masse', `
      ${header('Themen üben')}
      <p class="center muted">Was möchtest du heute üben?</p>
      <div class="grid2 cats">
        ${ids.map(id => { const t = TH.TOPICS[id], k = t.mod.KEYS; return `<button class="cat" data-topic="${id}"><span class="big">${t.icon}</span>${esc(t.name)}<small class="muted">${part(k)} von ${k.length} gemeistert</small></button>`; }).join('')}
      </div>`);
    on('[data-home]', goHome);
    on('[data-topic]', el => topicMenu(el.dataset.topic));
  }
  function topicMenu(id) {
    const t = TH.TOPICS[id], mod = t.mod;
    const part = keys => { const n = keys.filter(k => L.factOf(state, k, 'units').l >= 4).length; return `${n} von ${keys.length} gemeistert`; };
    show('masse', `
      ${header(esc(t.name) + ' üben')}
      <p class="center muted">Was möchtest du heute üben?<br>${esc(t.hint)}</p>
      <div class="grid2 cats">
        ${mod.CAT_ORDER.map(c => `<button class="cat" data-cat="${c}"><span class="big">${mod.CATS[c].icon}</span>${esc(mod.CATS[c].name)}<small class="muted">${part(mod.keysOf(c))}</small></button>`).join('')}
      </div>
      <button class="primary" data-cat="all">✨ Alles gemischt</button>
      <p class="center muted">${part(mod.KEYS)}</p>`);
    on('[data-home]', goHome);
    on('[data-cat]', el => masse(id, el.dataset.cat === 'all' ? '' : el.dataset.cat));
  }
  const masseMenu = () => topicMenu('masse');

  function masse(topic, cat) {
    const mod = TH.TOPICS[topic].mod, keys = mod.keysOf(cat);
    const queue = L.buildRound(state, new Date(), Math.random, { keys, store: 'units', len: mod.ROUND_LEN }).map(key => ({ key, retry: false }));
    const reduced = L.roundsOn(state, L.dayKey(new Date())) >= L.PAID_ROUNDS_PER_DAY;
    const stats = { right: 0, total: 0, coins: 0, stars: 0 };
    let i = 0;

    function ask() {
      if (i >= queue.length) return done();
      const item = queue[i];
      const q = mod.make(item.key);
      const dec = mod.decimalChar(q.unit), barSec = mod.barSecOf ? mod.barSecOf(item.key) : mod.BAR_SEC;
      let typed = '', locked = false, correcting = false, lastKey = 0;
      const started = performance.now();

      show('play', `
        <div class="top"><button class="small" data-quit>✕ Aufhören</button><span class="pill">Diese Runde: ${stats.coins} 🪙</span></div>
        <div class="bar"><i style="width:${(i / queue.length) * 100}%"></i></div>
        <div class="card center">
          <div class="timer" aria-hidden="true"><i id="time"></i></div>
          <div class="worth" id="worth"></div>
          <div class="tag muted">${mod.CATS[q.cat].icon} ${esc(mod.CATS[q.cat].name)}</div>
          <div class="question q-masse">${q.html || esc(q.text)}</div>
          <div class="eq"><span class="eqs">=${q.pre ? ' ' + esc(q.pre) : ''}</span><div class="answer" id="ans"></div><span class="unit">${esc(q.unit)}</span></div>
          <div class="feedback" id="fb">${item.retry ? 'Nochmals, du schaffst das!' : ''}</div>
        </div>
        <div class="keypad masse">
          ${[1,2,3,4,5,6,7,8,9].map(d => `<button data-k="${d}">${d}</button>`).join('')}
          ${mod.noDecimal ? '<span></span>' : `<button data-k="dec" aria-label="Komma">${dec}</button>`}<button data-k="0">0</button><button data-k="del" aria-label="Löschen">⌫</button>
          <button data-k="ok" class="ok wide">OK</button>
        </div>`);
      const ans = app.querySelector('#ans'), fb = app.querySelector('#fb');
      const next = ms => { timer = setTimeout(() => { i++; ask(); }, ms); };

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
        const ok = mod.isRight(typed, q.answer);
        if (correcting) {
          if (ok) { locked = true; fb.innerHTML = '<span class="good">Genau!</span>'; next(600); }
          else { typed = ''; ans.textContent = ''; }
          return;
        }
        stats.total++;
        if (ok) stats.right++;
        let gain = 0, res = { fast: false, newlyMastered: false };
        if (!item.retry) res = L.answer(state, item.key, ok, lastKey - started, new Date(), { store: 'units', barSec });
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
          fb.innerHTML = `<span class="bad">${esc(q.solution || (q.text + ' = ' + q.shown + ' ' + q.unit))}. Tippe die Lösung ein.</span>`;
          if (queue.filter(x => x.key === item.key && x.retry).length < 2) {
            queue.splice(Math.min(i + 3, queue.length), 0, { key: item.key, retry: true });
          }
        }
      }
      app.querySelectorAll('[data-k]').forEach(el => {
        el.addEventListener('pointerdown', ev => { ev.preventDefault(); press(el.dataset.k); });
        el.addEventListener('click', ev => { if (ev.detail === 0) press(el.dataset.k); });
      });
      on('[data-quit]', () => { topicMenu(topic); if (stats.coins) toast('Münzen gibt es erst am Ende der Runde.'); });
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
      on('[data-again]', () => masse(topic, cat));
      on('[data-menu]', topicsMenu);
      on('[data-home]', goHome);
    }
    ask();
  }

  // ---------- Haus: Grundriss ----------
  function visitRoom(id) {
    curRoom = id; store.set('ee-room', curRoom);
    syncSize(); camReady = false; room('room');
  }
  // Tipp auf eine Tür: Zimmer wechseln, Grundriss öffnen oder erklären, warum es nicht geht
  function doorTap(id) {
    const d = doorsOf(curRoom).find(x => x.id === id); if (!d) return;
    const sp = L.HOUSE.space(d.to);
    if (!sp) return toast('Die Wohnungstür bleibt zu.');
    if (sp.kind === 'hall') {                                // durch den Flur ins Zimmer gegenüber, sonst Grundriss
      if (d.goes) return visitRoom(d.goes);
      houseSel = null; return room('house');
    }
    if (sp.kind === 'teaser') return toast('Hier entsteht bald ein neues Zimmer.');
    if (L.unlocked(state, sp.id)) return visitRoom(sp.id);
    const from = L.roomDef(sp.need.from);
    toast('🔒 ' + sp.name + ' öffnet, wenn du ' + sp.need.pct + ' % beim ' + from.topicName + ' gemeistert hast.');
  }
  let shopCat = '', shopStyle = '';                      // Shop: gewählter Reiter und Stil
  let houseSel = null;                                   // im Grundriss angetipptes Zimmer
  // Karte der Wohnung. Alles stammt aus den Daten in houses.js (Flächen, Wände, Türen).
  function houseMap() {
    const H = L.HOUSE, s = 14, pad = 8, W = H.w * s + pad * 2, VH = H.h * s + pad * 2 + 4;
    const X = x => pad + x * s, Y = y => pad + y * s;
    let g = '';
    H.spaces.filter(sp => sp.kind === 'hall').forEach(sp => {
      g += sp.rects.map(([x, y, w, h]) => `<rect x="${X(x)}" y="${Y(y)}" width="${w * s}" height="${h * s}" fill="#f1e7df"/>`).join('');
      const [x, y, w, h] = sp.rects[sp.rects.length - 1];
      g += `<text class="hs" x="${X(x + w / 2)}" y="${Y(y + h / 2)}" text-anchor="middle" dominant-baseline="central">${sp.name || ''}</text>`;
    });
    H.doors.filter(d => d.entrance && d.label).forEach(d => {   // Beschriftung der Wohnungstür, innen neben der Tür
      const inside = H.ownerAt(d.dir === 'v' ? d.x : d.x, d.dir === 'v' ? d.y : d.y) === d.a ? 0 : -1;
      const mx = d.dir === 'v' ? d.x + (inside ? -2.2 : 2.2) : d.x + d.len / 2, my = d.dir === 'v' ? d.y + d.len / 2 : d.y + (inside ? -2.2 : 2.2);
      g += `<text class="hs" x="${X(mx)}" y="${Y(my)}" text-anchor="middle" dominant-baseline="central">${d.label}</text>`;
    });
    H.spaces.filter(sp => sp.kind === 'teaser').forEach(sp => {
      const [x0, y0, w0, h0] = sp.rects[0];
      g += `<g data-teaser tabindex="0" role="button" aria-label="Hier entsteht bald ein neues Zimmer: ${sp.name}">` +
        sp.rects.map(([x, y, w, h]) => `<rect x="${X(x)}" y="${Y(y)}" width="${w * s}" height="${h * s}" fill="#faf5ef" stroke="#c9b8ac" stroke-dasharray="4 3"/>`).join('') +
        `<text class="hb" x="${X(x0 + w0 / 2)}" y="${Y(y0 + h0 / 2) - 5}" text-anchor="middle" dominant-baseline="central">?</text>
        <text class="hs" x="${X(x0 + w0 / 2)}" y="${Y(y0 + h0 / 2) + 10}" text-anchor="middle" dominant-baseline="central">${sp.name}</text></g>`;
    });
    L.ROOMS.forEach(r => {
      const open = L.unlocked(state, r.id), x = X(r.x), y = Y(r.y), w = r.n * s, h = r.m * s, cx = x + w / 2, cy = y + h / 2;
      let inner;
      if (open) inner = `<text class="hb" x="${cx}" y="${cy - 6}" text-anchor="middle" dominant-baseline="central">${r.icon}</text><text class="hl" x="${cx}" y="${cy + 12}" text-anchor="middle" dominant-baseline="central">${r.name}</text>`;
      else {
        const from = L.roomDef(r.need.from), pct = L.mastery(state, from.topic, TH.keyMap), bw = Math.min(w - 20, 80), fill = Math.min(1, pct / r.need.pct);
        inner = `<text class="hb" x="${cx}" y="${cy - 16}" text-anchor="middle" dominant-baseline="central">🔒</text><text class="hl" x="${cx}" y="${cy + 3}" text-anchor="middle" dominant-baseline="central">${r.name}</text>
          <rect x="${cx - bw / 2}" y="${cy + 14}" width="${bw}" height="5" rx="2.5" fill="#d9cdc2"/><rect x="${cx - bw / 2}" y="${cy + 14}" width="${Math.round(bw * fill)}" height="5" rx="2.5" fill="#5f7d5a"/>
          <text class="hs" x="${cx}" y="${cy + 29}" text-anchor="middle" dominant-baseline="central">${pct} von ${r.need.pct} %</text>`;
      }
      g += `<g data-pick="${r.id}" tabindex="0" role="button" aria-label="${r.name}${open ? '' : ', gesperrt'}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${open ? '#f3d9d5' : '#e7dfd6'}" stroke="#4a3a35" stroke-width="${houseSel === r.id ? 3 : 1.5}"/>${inner}${curRoom === r.id ? `<text class="hs" x="${x + 5}" y="${y + 9}">📍 hier</text>` : ''}</g>`;
    });
    H.edges.forEach(e => {
      g += `<line x1="${X(e.x1)}" y1="${Y(e.y1)}" x2="${X(e.x2)}" y2="${Y(e.y2)}" stroke="#4a3a35" stroke-width="${e.outer ? 3.5 : 1.5}" stroke-linecap="square" pointer-events="none"/>`;
    });
    H.doors.forEach(d => {
      const x1 = X(d.x), y1 = Y(d.y), x2 = d.dir === 'v' ? x1 : X(d.x + d.len), y2 = d.dir === 'v' ? Y(d.y + d.len) : y1;
      g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${d.entrance ? '#b4535c' : '#d3a56c'}" stroke-width="5" stroke-linecap="butt"${d.faint ? ' opacity=".45"' : ''} pointer-events="none"/>`;
    });
    return `<svg class="house" viewBox="0 0 ${W} ${VH}" role="group" aria-label="Grundriss der Wohnung">${g}</svg>`;
  }
  // Karte zu einem Zimmer (unter dem Grundriss)
  function roomCard(r) {
    if (L.unlocked(state, r.id)) {
      const n = allItems().filter(it => { const q = state.room.place[it.id]; return q && q.on && roomOf(q) === r.id; }).length;
      return `<div class="card"><div class="row"><h2>${r.icon} ${r.name}</h2><span class="muted">${r.n}×${r.m} Felder</span></div>
        <p class="muted">Thema: ${r.topicName} · ${n} ${n === 1 ? 'Möbelstück' : 'Möbelstücke'} drin</p>
        <div class="row"><button class="small" data-practise="${r.topic}">${r.topicName} üben</button><button class="small go" data-visit="${r.id}">${r.id === curRoom ? 'Zimmer ansehen' : 'Besuchen'}</button></div></div>`;
    }
    const from = L.roomDef(r.need.from), pct = L.mastery(state, from.topic, TH.keyMap), w = Math.min(100, Math.round(pct / r.need.pct * 100));
    return `<div class="card locked"><div class="row"><h2>🔒 ${r.name}</h2><span class="muted">${r.n}×${r.m} Felder</span></div>
      <p class="muted">Thema: ${r.topicName}. Das Zimmer öffnet, wenn du ${r.need.pct} % beim ${from.topicName} gemeistert hast.</p>
      <div class="bar"><i style="width:${w}%"></i></div>
      <div class="row"><span class="muted">Jetzt: ${pct} % von ${r.need.pct} %</span><button class="small" data-practise="${from.topic}">${from.topicName} üben</button></div></div>`;
  }

  // ---------- Mein Zimmer ----------
  function room(tab, selected) {
    tab = tab || 'room';
    syncSize();
    if (!camReady) { camReady = true; roomMode = 'view'; camFit(); }
    checkUnlocks();
    if (tab === 'room') repair();
    const rd = L.roomDef(curRoom);
    const stored = allItems().filter(it => !(state.room.place[it.id] || {}).on);
    const tabs = `<div class="tabs"><button class="small" data-tab="room" aria-pressed="${tab === 'room'}">Zimmer</button>
      <button class="small" data-tab="house" aria-pressed="${tab === 'house'}">Haus</button>
      <button class="small" data-tab="shop" aria-pressed="${tab === 'shop'}">Shop</button></div>`;
    let body;
    if (tab === 'room') {
      const sel = selected && itemById(selected);
      const sq = sel && state.room.place[selected];
      const par = sq && sq.p && itemById(sq.p);
      const edit = roomMode === 'edit', big = zoomMin() < 1;
      const selRow = sel
        ? `<div class="row"><strong>${sel.name}${par ? `<br><span class="muted">steht auf: ${par.name}</span>` : ''}</strong><span>${par ? '<button class="small" data-down>↓ Boden</button> ' : ''}${isWall(sel) || isRug(sel) ? '' : '<button class="small" data-flip>↻ Drehen</button> '}<button class="small" data-store>Wegräumen</button></span></div>`
        : `<p class="muted">${Object.keys(state.room.owned).length ? 'Zieh die Sachen mit dem Finger oder der Maus auf ein Feld im Raster. Kerzen, Vase, Lampe und Katze kannst du auf Tische, Regale und Hocker stellen (die Katze auch auf Sofa, Sessel und Bett). Bilder, Fenster und Lichterkette hängen an der Wand.' : 'Noch ist dein Zimmer leer. Im Shop gibt es die ersten Sachen.'}</p>`;
      body = `${roomHtml(selected, true)}
        <div class="card tools">${edit
          ? `${selRow}<div class="row"><span class="muted">${big ? 'Mit zwei Fingern kannst du verschieben.' : ''}</span><button class="small" data-mode="view">✓ Fertig</button></div>`
          : `<p class="muted">${big ? 'Mit einem Finger verschieben, mit zwei Fingern zoomen. Zum Umstellen der Möbel tippe auf Einrichten.' : 'Zum Umstellen der Möbel tippe auf Einrichten.'}</p><div class="row"><span></span><button class="small" data-mode="edit">✏️ Einrichten</button></div>`}</div>
        ${edit && stored.length ? `<div class="card"><h2>Im Lager</h2><div class="goods">${stored.map(it =>
          `<button class="good-card" data-unstore="${it.id}">${thumb(it)}<span>${it.name}</span></button>`).join('')}</div></div>` : ''}`;
    } else if (tab === 'house') {
      if (!houseSel || L.roomDef(houseSel).id !== houseSel) houseSel = curRoom;
      body = `<div class="card">${houseMap()}</div>${roomCard(L.roomDef(houseSel))}`;
    } else {
      const have = L.coins(state);
      const swatches = (kind, list) => Object.entries(list).map(([key, [name, price, bg]]) => {
        const mine = !price || state.room.owned[kind + ':' + key];
        const active = look(kind).v === key;
        return `<button class="good-card" data-paint="${kind}:${key}" ${mine || have >= price ? '' : 'disabled'} aria-pressed="${active}">
          <i style="background:${bg}"></i><span>${name}</span><b>${active ? '✓ aktiv' : mine ? 'verwenden' : price + ' 🪙'}</b></button>`;
      }).join('');
      const all = shopItems(), cats = R.CATEGORIES.filter(c => all.some(it => it.cat === c[0]));
      if (!cats.some(c => c[0] === shopCat)) shopCat = cats.length ? cats[0][0] : '';
      const inCat = all.filter(it => it.cat === shopCat), styles = R.STYLES.filter(st => inCat.some(it => it.style === st[0]));
      if (shopStyle && !styles.some(st => st[0] === shopStyle)) shopStyle = '';
      const shown = inCat.filter(it => !shopStyle || !it.style || it.style === shopStyle);
      const subs = [...new Set(shown.map(it => it.sub || ''))];
      const goodCard = it => { const n = countOf(it.id);
        return `<button class="good-card" data-buy="${it.id}" ${have >= it.price ? '' : 'disabled'}>
            ${thumb(it)}<span>${it.name}${n ? ` <i class="own">×${n}</i>` : ''}</span><b>${it.price} 🪙</b></button>`; };
      body = `<div class="card"><h2>Möbel &amp; Deko</h2><p class="muted">Neue Sachen kommen in: ${rd.icon} ${rd.name}. Du kannst jedes Möbelstück mehrmals kaufen.</p>
          <div class="chips" role="tablist">${cats.map(c => `<button class="chip" data-shopcat="${c[0]}" aria-pressed="${c[0] === shopCat}">${c[1]} ${c[2]}</button>`).join('')}</div>
          ${styles.length ? `<div class="chips styles"><button class="chip" data-style="" aria-pressed="${!shopStyle}">Alle Stile</button>${styles.map(st => `<button class="chip" data-style="${st[0]}" aria-pressed="${st[0] === shopStyle}"><i style="background:${st[2]}"></i>${st[1]}</button>`).join('')}</div>` : ''}
          ${subs.map(sb => `${sb && subs.length > 1 ? `<h3 class="sub">${sb}</h3>` : ''}<div class="goods">${shown.filter(it => (it.sub || '') === sb).map(goodCard).join('')}</div>`).join('')}</div>
        <div class="card"><h2>Wandfarbe (${rd.name})</h2><div class="goods">${swatches('wall', R.WALLS)}</div></div>
        <div class="card"><h2>Boden (${rd.name})</h2><div class="goods">${swatches('floor', R.FLOORS)}</div></div>`;
    }
    const scroll = window.scrollY, same = screen === 'room-' + tab;
    show('room-' + tab, header(rd.name) + tabs + body);
    if (same) window.scrollTo(0, scroll);

    on('[data-home]', goHome);
    on('[data-tab]', el => { if (el.dataset.tab === 'house') houseSel = null; room(el.dataset.tab); });
    on('[data-flip]', () => {
      const q = state.room.place[selected], it = itemById(selected), f0 = (q.f || 0) & 3;
      if (q.p) { put(selected, Object.assign({}, q, { f: (f0 + 1) & 3 })); changed(); return room('room', selected); }
      // Erst eine Vierteldrehung versuchen; passt sie nicht, dann eine halbe (gleiche Grundfläche, passt immer)
      let f = (f0 + 1) & 3, n = nearestFloor(it, f, q.i, q.j, selected);
      if (!n || n.d > 10) {
        f = (f0 + 2) & 3; n = nearestFloor(it, f, q.i, q.j, selected);
        if (!n) return toast('Hier ist kein Platz zum Drehen.');
        toast('Für eine Vierteldrehung ist kein Platz, darum halb herum gedreht.');
      }
      put(selected, { i: n.i, j: n.j, f, p: null });
      changed(); room('room', selected);
    });
    on('[data-mode]', el => { setMode(el.dataset.mode); room('room', el.dataset.mode === 'edit' ? selected : null); });
    on('[data-pick]', el => { houseSel = el.dataset.pick; room('house'); });
    on('[data-teaser]', () => toast('Hier entsteht bald ein neues Zimmer.'));
    on('[data-visit]', el => visitRoom(el.dataset.visit));
    on('[data-practise]', el => el.dataset.practise === 'einmaleins' ? play() : topicMenu(el.dataset.practise));
    on('[data-down]', () => {
      const it = itemById(selected), q = state.room.place[selected], g = geom(it, q);
      const n = nearestFloor(it, 0, g.i, g.j, selected);
      if (!n) return toast('Auf dem Boden ist gerade kein Platz.');
      put(selected, { i: n.i, j: n.j, f: 0, p: null });
      changed(); room('room', selected);
    });
    on('[data-store]', () => { stow(selected); release(selected); changed(); room('room'); });
    on('[data-unstore]', el => {
      const it = itemById(el.dataset.unstore), spot = autoPlace(it, {});
      if (!spot) return toast('Im Zimmer ist kein Platz mehr frei.');
      put(it.id, spot); focusItem(it.id); changed(); room('room', it.id);
    });
    on('[data-shopcat]', el => { shopCat = el.dataset.shopcat; shopStyle = ''; room('shop'); });
    on('[data-style]', el => { shopStyle = el.dataset.style; room('shop'); });
    on('[data-buy]', el => {
      const type = el.dataset.buy, base = R.ITEMS.find(i => i.id === type);
      const label = el.querySelector('b');
      if (!el.dataset.armed) {
        el.dataset.armed = '1'; const old = label.textContent; label.textContent = 'Kaufen?';
        setTimeout(() => { delete el.dataset.armed; label.textContent = old; }, 3000);
        return;
      }
      if (!L.spend(state, deviceId, base.price)) return;
      let id = countOf(type) ? type + '#' + Math.random().toString(36).slice(2, 6) : type;
      while (state.room.owned[id]) id = type + '#' + Math.random().toString(36).slice(2, 6);
      state.room.owned[id] = Date.now();
      const it = itemById(id), spot = autoPlace(it, {});
      if (spot) put(it.id, spot); else stow(it.id);
      setMode('edit'); cam.z = 1; if (spot) focusItem(it.id);
      changed(); room('room', spot ? it.id : null);
      toast(spot ? 'Neu! Zieh es an seinen Platz.' : 'Gekauft! Im Zimmer ist gerade kein Platz, es liegt im Lager.');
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
      L.setLook(state, curRoom, kind, key, Date.now());
      changed(); room('shop');
    });
    if (tab === 'room') arrange(selected);
  }

  // Ansehen: mit einem Finger verschieben, mit zwei Fingern zoomen (Mausrad geht auch).
  // Einrichten: Möbel ziehen (rastet im Raster ein, am Rand scrollt der Ausschnitt mit), mit zwei Fingern verschieben, Zoom ist gesperrt.
  // Feinschieben mit den Pfeiltasten.
  function arrange(selected) {
    const box = app.querySelector('#room');
    const svgEl = () => box.querySelector('svg');
    const edit = roomMode === 'edit';
    camApply(svgEl());
    // Zeigerposition in Zeichenkoordinaten des Raums
    const toView = ev => { const s = svgEl(), m = s.getScreenCTM().inverse(), p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m); return { x: p.x, y: p.y }; };
    // Verschiebung in Kästchen (Bodenebene)
    const cells = (dx, dy) => ({ di: (dx / HW + dy / HH) / 2, dj: (dy / HH - dx / HW) / 2 });
    const rectOf = () => svgEl().getBoundingClientRect();
    // Ausschnitt so ändern, dass der Punkt unter (fx, fy) (Bildschirm) jetzt unter (tx, ty) liegt, mit neuem Zoom z2
    const camMove = (fx, fy, tx, ty, z2) => {
      const r = rectOf(), u0 = (BW / cam.z) / r.width, vx = cam.cx + (fx - r.left) * u0, vy = cam.cy + (fy - r.top) * u0;
      cam.z = clamp(z2, zoomMin(), 1);
      const u1 = (BW / cam.z) / r.width;
      cam.cx = vx - (tx - r.left) * u1; cam.cy = vy - (ty - r.top) * u1;
      camApply(svgEl());
    };
    box.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
      const r = rectOf(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, k = b.dataset.zoom;
      if (k === 'fit') { camFit(); camApply(svgEl()); } else camMove(cx, cy, cx, cy, cam.z * (k === 'in' ? 1.5 : 1 / 1.5));
    }));
    if (!edit) box.addEventListener('wheel', ev => { ev.preventDefault(); camMove(ev.clientX, ev.clientY, ev.clientX, ev.clientY, cam.z * Math.exp(-ev.deltaY * 0.0015)); }, { passive: false });
    const updateDyn = (id, over) => {
      const sv = svgEl(); sv.classList.toggle('drag', !!over);
      sv.querySelector('#dyn').innerHTML = R.dynamic(roomOpts(id, over, true));
    };

    // Zeiger verwalten: ein Finger auf einem Möbel (Einrichten) = ziehen, sonst ein Finger = verschieben (Ansehen), zwei Finger = Zoom/Verschieben
    const ptrs = new Map();
    let gest = null, dragging = false, dragAbort = null;
    const mid = () => { const [a, b] = [...ptrs.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    box.addEventListener('pointerdown', ev => {
      if (ev.target.closest('.zoombar')) return;
      ev.preventDefault();
      try { box.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (dragging) {   // zweiter Finger, bevor das Möbel bewegt wurde: stattdessen verschieben
        if (ptrs.size === 2 && dragAbort && dragAbort()) { dragging = false; gest = Object.assign({ type: 'two' }, mid()); }
        return;
      }
      if (ptrs.size === 1) {
        const el = ev.target.closest('[data-item]');
        if (edit && el) { dragging = true; return startDrag(ev, el); }
        const dr = ev.target.closest('[data-door]');
        gest = { type: 'one', x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, moved: false, door: dr ? dr.dataset.door : null };
      } else if (ptrs.size === 2) gest = Object.assign({ type: 'two' }, mid());
    });
    box.addEventListener('pointermove', ev => {
      const p = ptrs.get(ev.pointerId); if (!p) return;
      p.x = ev.clientX; p.y = ev.clientY;
      if (dragging || !gest) return;
      if (gest.type === 'one' && ptrs.size === 1) {
        if (Math.hypot(ev.clientX - gest.sx, ev.clientY - gest.sy) > 6) gest.moved = true;
        if (!edit && gest.moved) camMove(gest.x, gest.y, ev.clientX, ev.clientY, cam.z);
        gest.x = ev.clientX; gest.y = ev.clientY;
      } else if (gest.type === 'two' && ptrs.size === 2) {
        const m = mid();
        camMove(gest.x, gest.y, m.x, m.y, edit || !gest.d ? cam.z : cam.z * m.d / gest.d);
        gest = Object.assign({ type: 'two' }, m);
      }
    });
    const end = ev => {
      if (!ptrs.delete(ev.pointerId) || dragging) return;
      if (gest && gest.type === 'one' && ptrs.size === 0) {
        const door = gest.door, tapped = !gest.moved; gest = null;
        if (tapped && door) { if (edit) toast('Zum Durchgehen in den Ansehen-Modus wechseln.'); else doorTap(door); }
        else if (tapped && edit && selected) room('room');            // Tippen auf den Hintergrund: Auswahl aufheben
      } else if (gest && gest.type === 'two' && ptrs.size === 1) {
        const [r] = [...ptrs.values()]; gest = { type: 'one', x: r.x, y: r.y, sx: r.x, sy: r.y, moved: true };
      } else if (ptrs.size === 0) gest = null;
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);

    function startDrag(ev, el) {
      const id = el.dataset.item, it = itemById(id), q0 = state.room.place[id], g0 = geom(it, q0);
      const from = toView(ev);
      let moved = false, over = null, last = ev, loop = 0;
      const redraw = () => updateDyn(id, over);
      const move = m => {
        const cur = toView(m), dx = cur.x - from.x, dy = cur.y - from.y;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        if (!moved) { moved = true; box.classList.add('moving'); loop = requestAnimationFrame(edge); }
        let next;
        if (g0.wall) {
          const OX = layout().OX, L = cur.x < OX, along = L ? (OX - cur.x) / HW : (cur.x - OX) / HW;
          const wl = L ? 'L' : 'R', s = clamp(Math.round(along - it.w / 2), 0, wallLen(wl) - it.w);
          next = { geom: { wall: true, wl, s, w: it.w, z: it.z, h: it.h }, ok: wallOk(it, wl, s, id), pos: { wl, s } };
        } else {
          const d = cells(dx, dy);
          const ci = Math.round(g0.i + d.di), cj = Math.round(g0.j + d.dj);
          const seat = it.sits ? seatAt(it, ci, cj) : null;
          if (seat) {
            const par = itemById(seat.p), pq = state.room.place[seat.p];
            const sw = loc2w(par, pq.f || 0, seat.cu, seat.cv), gi = pq.i + sw[0], gj = pq.j + sw[1];
            next = { geom: { i: gi, j: gj, di: 1, dj: 1, z: par.top.z, child: seat.p, f: q0.f || 0 }, ok: true, pos: Object.assign({ f: q0.f || 0 }, seat) };
          } else {
            const [di, dj] = dims(it, g0.f), i = clamp(ci, 0, GN - di), j = clamp(cj, 0, GM - dj);
            next = { geom: { i, j, di, dj, z: 0, f: g0.f }, ok: floorOk(it, g0.f, i, j, id), pos: { i, j, f: g0.f, p: null } };
          }
        }
        over = Object.assign({ id }, next);
        if (!move.raf) move.raf = requestAnimationFrame(() => { move.raf = 0; redraw(); });
      };
      // Am Rand des Ausschnitts scrollt die Ansicht mit
      const edge = () => {
        const r = rectOf(), mg = 38, sp = 8;
        const dx = last.clientX < r.left + mg ? -sp : last.clientX > r.right - mg ? sp : 0;
        const dy = last.clientY < r.top + mg ? -sp : last.clientY > r.bottom - mg ? sp : 0;
        if (dx || dy) {
          const ox = cam.cx, oy = cam.cy, u = (BW / cam.z) / r.width;
          cam.cx += dx * u; cam.cy += dy * u; camApply(svgEl());
          if (cam.cx !== ox || cam.cy !== oy) move(last);
        }
        loop = requestAnimationFrame(edge);
      };
      const mv = m => { if (m.pointerId !== ev.pointerId) return; last = m; move(m); };
      dragAbort = () => {
        if (moved) return false;
        box.removeEventListener('pointermove', mv); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up);
        cancelAnimationFrame(loop); dragAbort = null; return true;
      };
      const up = m => {
        if (m.pointerId !== ev.pointerId) return;
        box.removeEventListener('pointermove', mv);
        box.removeEventListener('pointerup', up);
        box.removeEventListener('pointercancel', up);
        cancelAnimationFrame(move.raf); cancelAnimationFrame(loop); dragAbort = null;
        if (moved && over) {
          let pos = over.pos;
          if (!over.ok) {   // nicht erlaubt: nächstes freies Feld
            if (g0.wall) { const w = nearestWall(it, pos.wl, pos.s, id); pos = w ? { wl: w.wl, s: w.s } : null; }
            else { const n = nearestFloor(it, g0.f, pos.i, pos.j, id); pos = n ? { i: n.i, j: n.j, f: g0.f, p: null } : null; }
          }
          if (pos) { put(id, Object.assign({ p: null }, pos)); changed(); }
        }
        room('room', id);
      };
      box.addEventListener('pointermove', mv);
      box.addEventListener('pointerup', up);
      box.addEventListener('pointercancel', up);
    }
    // Tastatur: Pfeile verschieben um ein Feld
    box.addEventListener('keydown', ev => {
      const dr = ev.target.closest && ev.target.closest('[data-door]');
      if (dr && (ev.key === 'Enter' || ev.key === ' ') && !edit) { ev.preventDefault(); return doorTap(dr.dataset.door); }
      if (!edit) return;
      const el = ev.target.closest('[data-item]'); if (!el) return;
      const id = el.dataset.item, it = itemById(id), q = state.room.place[id];
      const step = { ArrowRight: [1, -1], ArrowLeft: [-1, 1], ArrowUp: [-1, -1], ArrowDown: [1, 1] }[ev.key];
      if (!step && ev.key !== 'Enter') return;
      ev.preventDefault();
      if (step) {
        if (isWall(it)) {
          const ds = step[0] + step[1] === 0 ? (step[0] > 0 ? 1 : -1) : 0;
          const L = q.wl === 'L', t = ds * (L ? -1 : 1) + q.s;
          if (ds && wallOk(it, q.wl, t, id)) { put(id, { wl: q.wl, s: t }); changed(); }
        } else if (!q.p) {
          const n = floorOk(it, q.f || 0, q.i + step[0], q.j + step[1], id);
          if (n) { put(id, { i: q.i + step[0], j: q.j + step[1], f: q.f || 0, p: null }); changed(); }
        }
      }
      room('room', id);
      const again = app.querySelector(`[data-item="${id}"]`); if (again) again.focus();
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
      <div class="card"><h2>Zimmer</h2>${L.ROOMS.filter(r => r.need).map(r => L.unlocked(state, r.id)
          ? `<p class="muted">${r.icon} ${r.name}: freigeschaltet ✓</p>`
          : `<div class="row"><span>${r.icon} ${r.name}</span><button class="small" data-unlockroom="${r.id}">Jetzt freischalten</button></div>`).join('')}</div>
      <div class="card"><h2>Geräte abgleichen</h2>${syncBox}</div>
      <div class="card"><button class="small" data-reset>Alles auf null setzen</button><p class="muted">Löscht Fortschritt, Münzen und Zimmer auf allen verbundenen Geräten.</p></div>`);

    on('[data-home]', goHome);
    on('[data-unlockroom]', el => {
      if (!sure(el)) return;
      state.room.unlocked[el.dataset.unlockroom] = Date.now(); changed(); parents(true);
    });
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

  // Zimmer-Version 4 (Raster): ältere Positionen (Prozentwerte) auf freie Felder umsetzen
  syncSize();
  (function migrate() {
    const old = Object.entries(state.room.place).filter(([id, q]) => q.k !== 4 && itemById(id));  // läuft im ersten Zimmer
    if (!old.length) return;
    const oldQ = {}; old.forEach(([id, q]) => { oldQ[id] = q; state.room.place[id] = { k: 4, on: 0, t: Date.now() }; });
    const rank = it => (isRug(it) ? 0 : isWall(it) ? 1 : it.sits ? 3 : 2) * 100 - (isWall(it) ? 0 : it.fp[0] * it.fp[1]);
    old.map(([id]) => itemById(id)).sort((a, b) => rank(a) - rank(b)).forEach(it => {
      const q = oldQ[it.id];
      if (!q.on) return;
      const x = (q.x == null ? 50 : q.x) / 100, y = clamp(((q.y == null ? 80 : q.y) - 55) / 45, 0, 1);
      const spot = autoPlace(it, { i: Math.round(y * (GN - 1)), j: Math.round(x * (GM - 1)), wl: x < 0.5 ? 'L' : 'R', s: Math.round((x < 0.5 ? x * 2 : (x - 0.5) * 2) * (GM - it.w)) });
      if (spot) { put(it.id, spot); if (q.f && !isWall(it) && !spot.p) { const n = nearestFloor(it, 1, spot.i, spot.j, it.id); if (n && n.d === 0) put(it.id, { i: n.i, j: n.j, f: 1, p: null }); } }
    });
  })();
  repairAll();
  save();

  home();
  const linked = location.hash.match(/^#code=([a-z0-9]+)$/);
  if (linked && S.configured()) {
    history.replaceState(null, '', location.pathname);
    join(linked[1]).then(home);
  } else syncNow();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
