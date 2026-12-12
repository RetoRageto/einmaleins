// Gemeinsamer Teil beider Spiele: Speicher, Abgleich, Üben, Karte, Elternbereich.
// Was ein Spiel anders macht (Startseite, Belohnungen, Texte), steht in seinem theme.js.
(function () {
  'use strict';
  const L = window.Logic, S = window.Sync;
  const app = document.getElementById('app');
  let T = null;                       // Theme des Spiels (siehe Core.boot)

  // ---------- Speicher ----------
  const mem = {};
  const store = {
    get(k) { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch (e) { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* nur im Arbeitsspeicher */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* egal */ } }
  };
  let state, deviceId, familyCode = '', key = k => k;
  const save = () => store.set(key('state'), JSON.stringify(state));

  // Stand des Spiels = Logic-Stand + Zusatzteil des Themes (z. B. Kartensammlung)
  const Game = {
    normalize(s) { const n = L.normalize(s); return T && T.normalize ? T.normalize(n) : n; },
    emptyState() { return Game.normalize(L.emptyState()); },
    merge(a, b) {
      if (!(T && T.merge)) return L.merge(a, b);
      const na = Game.normalize(a), nb = Game.normalize(b);
      const out = Game.normalize(L.merge(na, nb));
      if (na.epoch === nb.epoch) T.merge(out, na, nb);
      return out;
    }
  };
  window.Game = Game;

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
      if (screen === 'home') T.home();
    });
    return syncChain;
  }
  const changed = () => { save(); syncNow(); };
  // Uhrzeit: das Theme kann eine geprüfte Zeit liefern (Schutz gegen verstellte Geräte-Uhr)
  const nowD = () => (T && T.now && T.now()) || new Date();
  const coinsNow = () => (T && T.coins ? T.coins() : L.coins(state));
  // Eltern-PIN nur als Prüfsumme speichern (ältere PINs im Klartext werden beim nächsten Eingeben umgestellt)
  async function pinHash(v, salt) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return null;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('1x1:' + salt + ':' + v));
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  }
  async function pinMake(v) {
    const salt = Math.random().toString(36).slice(2, 10), h = await pinHash(v, salt);
    return h ? `h:${salt}:${h}` : v;
  }
  async function pinOk(v, pin) {
    if (!String(pin).startsWith('h:')) return v === pin;
    const [, salt, h] = pin.split(':');
    return (await pinHash(v, salt)) === h;
  }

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
  // wie sure, aber nur für das <b>-Feld einer Kaufkarte
  function armed(el, text) {
    if (el.dataset.armed) return true;
    const label = el.querySelector('b'), old = label.textContent;
    el.dataset.armed = '1'; label.textContent = text || 'Kaufen?';
    setTimeout(() => { delete el.dataset.armed; label.textContent = old; }, 3000);
    return false;
  }
  let toastTimer;
  function toast(text) {
    const t = document.getElementById('toast');
    t.textContent = text; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }
  const header = title => `<div class="top"><button class="small" data-home>← Zurück</button><span>${title}</span><span class="pill">🪙 ${coinsNow()}</span></div>`;
  const mastered = () => L.activeFacts(state).filter(k => L.factOf(state, k).l >= 4).length;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const syncLine = () => !familyCode || !S.configured() ? ''
    : syncStatus === 'ok' ? '☁️ gespeichert' : syncStatus === 'offline' ? '📴 offline, wird später abgeglichen'
    : syncStatus ? '⚠️ ' + esc(syncStatus) : '☁️ …';
  function goHome() { T.home(); syncNow(); }

  // ---------- Üben ----------
  // opts (alles freiwillig):
  //   queue: feste Liste von Rechnungen (sonst L.buildRound)
  //   hud(): HTML über der Aufgabe, z. B. ein Gegner
  //   worth(pts, full): Text für den Wert der laufenden Antwort (pts = Münzen, full = ohne Halbierung)
  //   praise(info): Rückmeldung nach richtiger Antwort, info = { full, gain, newlyMastered, retry }
  //   onAnswer(info): nach jeder ersten Antwort, info = { ok, full, pts, key, newlyMastered, el }
  //   done(stats, info): Abschluss-Bildschirm, nachdem die Münzen gutgeschrieben sind
  //   tasks: statt 1×1 eigene Aufgaben [{ key, q (HTML), a (Zahl), bar (Sekunden), solution (HTML) }]
  //   grade(task, ok, ms): wertet eine erste Antwort auf eine eigene Aufgabe aus, darf { newlyMastered } liefern
  //   minus / comma: Minus- bzw. Komma-Taste anzeigen
  //   factor(item): Münz-Faktor für eine Aufgabe (Standard 1)
  function play(opts) {
    opts = opts || {};
    const keys = opts.tasks ? opts.tasks.map(t => t.key) : opts.queue ? opts.queue.slice() : L.buildRound(state, nowD());
    const queue = opts.tasks ? opts.tasks.map(task => ({ key: task.key, task, retry: false })) : keys.map(key => ({ key, retry: false }));
    // reduced: halbe Münzen (Standard: ab der 5. Runde des Tages; das Theme kann es selbst bestimmen)
    const reduced = opts.reduced != null ? !!opts.reduced : L.roundsOn(state, L.dayKey(nowD())) >= L.PAID_ROUNDS_PER_DAY;
    const stats = { right: 0, total: 0, coins: 0, stars: 0, mastered: [], keys: keys.slice() };
    let i = 0;

    function ask() {
      if (i >= queue.length) return done();
      const item = queue[i], task = item.task;
      let a = 0, b = 0;
      if (!task) { [a, b] = item.key.split('x').map(Number); if (Math.random() < 0.5) [a, b] = [b, a]; }
      const result = task ? Number(task.a) : a * b;
      let typed = '', locked = false, correcting = false, lastKey = 0;
      const started = performance.now();

      show('play', `
        <div class="top"><button class="small" data-quit>✕ Aufhören</button><span class="pill">Diese Runde: ${stats.coins} 🪙</span></div>
        <div class="bar"><i style="width:${(i / queue.length) * 100}%"></i></div>
        ${opts.hud ? opts.hud(item) : ''}
        <div class="card center qcard">
          <div class="timer" aria-hidden="true"><i id="time"></i></div>
          <div class="worth" id="worth"></div>
          <div class="question${task ? ' task' : ''}">${task ? task.q : a + ' × ' + b}</div>
          <div class="answer" id="ans"></div>
          <div class="feedback" id="fb">${item.retry ? 'Nochmals, du schaffst das!' : ''}</div>
        </div>
        <div class="keypad">
          ${[1,2,3,4,5,6,7,8,9].map(d => `<button data-k="${d}">${d}</button>`).join('')}
          ${opts.comma ? '<button data-k="-" aria-label="Minus">−</button><button data-k="0">0</button><button data-k="," aria-label="Komma">,</button><button data-k="del" aria-label="Löschen">⌫</button><button data-k="ok" class="ok wide2">OK</button>'
            : opts.minus ? '<button data-k="-" aria-label="Minus">−</button><button data-k="0">0</button><button data-k="del" aria-label="Löschen">⌫</button><button data-k="ok" class="ok wide">OK</button>'
            : '<button data-k="del" aria-label="Löschen">⌫</button><button data-k="0">0</button><button data-k="ok" class="ok">OK</button>'}
        </div>`);
      const ans = app.querySelector('#ans'), fb = app.querySelector('#fb');
      const next = ms => { timer = setTimeout(() => { i++; ask(); }, ms); };

      // Zeitbalken: läuft herunter, die erreichbaren Münzen sinken mit
      const barSec = task ? task.bar : state.settings.barSec;
      // Münzen für eine Antwort: Punkte des Zeitbalkens mal Faktor der Welt
      const F = opts.factor ? opts.factor(item) : 1;
      // Bei eigenen Aufgaben mit Zeitgewicht tw: ein Teil der Münzen gibt es fürs richtige Resultat, der Rest fürs Tempo
      const tw = task && task.tw != null ? task.tw : 1;
      const fullPts = ms => tw === 1 ? L.points(ms, barSec) : Math.round(5 * (1 - tw) + tw * L.points(ms, barSec));
      const coinPts = ms => {
        if (tw === 1 && F === 1) return L.points(ms, barSec, reduced);
        const v = (tw === 1 ? L.points(ms, barSec, reduced) : (5 * (1 - tw) + tw * L.points(ms, barSec)) / (reduced ? 2 : 1)) * F;
        return Math.max(1, Math.round(v));
      };
      const time = app.querySelector('#time'), worth = app.querySelector('#worth');
      const worthText = (pts, full) => opts.worth ? opts.worth(pts, full) : '+' + pts + ' 🪙';
      function tick() {
        if (!time.isConnected || locked || correcting) return;
        const ms = performance.now() - started;
        const rest = Math.max(0, 1 - ms / (barSec * 1000));
        time.style.width = rest * 100 + '%';
        time.className = rest > 0.5 ? '' : rest > 0.25 ? 'warn' : 'low';
        worth.textContent = !item.retry ? worthText(coinPts(ms), fullPts(ms)) : '';
        requestAnimationFrame(tick);
      }
      tick();

      function press(k) {
        if (locked) return;
        if (k === 'del') typed = typed.slice(0, -1);
        else if (k === 'ok') return submit();
        else if (k === '-') { if (!opts.minus) return; typed = typed[0] === '-' ? typed.slice(1) : '-' + typed; lastKey = performance.now(); }
        else if (k === ',') { if (!opts.comma || typed.includes(',')) return; typed += /\d$/.test(typed) ? ',' : '0,'; lastKey = performance.now(); }
        else if (typed.replace(/[-,]/g, '').length < (task ? 6 : 3)) { typed += k; lastKey = performance.now(); }
        ans.textContent = typed.replace('-', '−');
      }
      function submit() {
        if (!typed || typed === '-') return;
        const ok = Math.abs(Number(typed.replace(',', '.')) - result) < 1e-9;
        if (correcting) {
          if (ok) { locked = true; fb.innerHTML = '<span class="good">Genau!</span>'; next(600); }
          else { typed = ''; ans.textContent = ''; }
          return;
        }
        stats.total++;
        if (ok) stats.right++;
        let gain = 0, res = { fast: false, newlyMastered: false };
        // Wiederholungen in derselben Runde ändern die Stufe nicht
        if (!item.retry) res = task ? Object.assign(res, opts.grade ? opts.grade(task, ok, lastKey - started) : {})
                                    : L.answer(state, item.key, ok, lastKey - started, nowD());
        const pts = coinPts(lastKey - started);
        if (ok && !item.retry) gain = pts + (res.newlyMastered ? 10 : 0);
        if (res.newlyMastered) { stats.stars++; stats.mastered.push(item.key); }
        stats.coins += gain;
        save();
        const full = fullPts(lastKey - started);
        let extra = '';
        if (!item.retry && opts.onAnswer) extra = opts.onAnswer({ ok, full, pts, key: item.key, newlyMastered: res.newlyMastered, el: app }) || '';
        if (ok) {
          locked = true;
          // Balken und Anzeige auf den Moment der letzten Ziffer stellen
          time.style.width = Math.max(0, 1 - (lastKey - started) / (barSec * 1000)) * 100 + '%';
          worth.textContent = '';
          const msg = opts.praise ? opts.praise({ full, gain, newlyMastered: res.newlyMastered, retry: item.retry })
            : (res.newlyMastered ? '⭐ Gemeistert!' : full === 5 ? '✨ Iconic!' : full >= 3 ? 'Mega!' : 'Richtig!') + (gain ? ' +' + gain + ' 🪙' : '');
          fb.innerHTML = `<span class="good">${msg}</span>${extra}`;
          next(res.newlyMastered ? 1500 : 800);
        } else {
          correcting = true; typed = ''; ans.textContent = ''; worth.textContent = '';
          fb.innerHTML = `<span class="bad">${task ? task.solution : a + ' × ' + b + ' = ' + result}. Tippe die Lösung ein.</span>${extra}`;
          if (queue.filter(q => q.key === item.key && q.retry).length < 2) {
            queue.splice(Math.min(i + 3, queue.length), 0, { key: item.key, task, retry: true });
          }
        }
      }
      // Tasten reagieren sofort beim Berühren (nicht erst beim Loslassen), damit auch schnelles
      // Tippen mit überlappenden Fingern jede Ziffer zählt. click (detail 0) bleibt für Tastatur und Screenreader.
      app.querySelectorAll('[data-k]').forEach(el => {
        el.addEventListener('pointerdown', ev => { ev.preventDefault(); press(el.dataset.k); });
        el.addEventListener('click', ev => { if (ev.detail === 0) press(el.dataset.k); });
      });
      on('[data-quit]', () => { goHome(); if (stats.coins) toast(opts.quitText || 'Münzen gibt es erst am Ende der Runde.'); });
      keyHandler = e => {
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === '-') press('-');
        else if (e.key === ',' || e.key === '.') press(',');
        else if (e.key === 'Backspace') press('del');
        else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
      };
    }

    function done() {
      const { bonus, firstToday } = L.finishRound(state, deviceId, nowD());
      L.earn(state, deviceId, stats.coins);
      stats.coins += bonus;
      changed();
      opts.done(stats, { bonus, firstToday, reduced });
    }
    ask();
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
          ${pin ? '' : '<p class="muted">Nur für Eltern: Die PIN schützt Einstellungen und Familiencode. Sie gilt danach für alle verbundenen Geräte.</p>'}
          <input id="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="4 Ziffern" autocomplete="off">
          <button class="small">Weiter</button>
        </form>`);
      on('[data-home]', goHome);
      app.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault();
        const v = app.querySelector('#pin').value;
        if (!pin) { state.settings.pin = await pinMake(v); state.settings.t = Date.now(); changed(); parents(true); }
        else if (await pinOk(v, pin)) {
          if (!String(pin).startsWith('h:')) { const h = await pinMake(v); if (h !== v) { state.settings.pin = h; state.settings.t = Date.now(); changed(); } }
          parents(true);
        }
        else toast('Falsche PIN');
      });
      app.querySelector('#pin').focus();
      return;
    }

    const s = state.settings;
    const now = nowD();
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
      syncBox = `<p class="muted">${T.codeHint || ''}</p>
        <button class="small" data-newcode>Erstes Gerät: Familiencode erzeugen</button>
        <input id="code" placeholder="Weiteres Gerät: Code einfügen" autocapitalize="none" autocomplete="off" spellcheck="false">
        <button class="small" data-join>Verbinden</button>`;
    } else {
      syncBox = `<p class="muted">Familiencode für ${esc(T.title)} (geheim halten):</p><div class="code">${esc(familyCode)}</div>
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
        <p class="muted">Gemeistert: ${mastered()} / ${L.activeFacts(state).length}<br>Noch wacklig: ${hard.join(', ') || 'nichts'}</p>
        ${T.parentsInfo ? T.parentsInfo() : ''}</div>
      <div class="card"><h2>Welche Reihen üben?</h2>
        <div class="rows">${[1,2,3,4,5,6,7,8,9,10,11,12].map(n =>
          `<label><input type="checkbox" value="${n}" ${s.rows.includes(n) ? 'checked' : ''}>${n}er</label>`).join('')}</div>
        <p class="muted">Nur «12er» angehakt = 1×12 bis 12×12.</p>
        <h2>Schwierigkeit</h2>
        <div class="row"><span>Zeitbalken (Sekunden)</span><input class="num" id="fast" type="number" min="2" max="15" value="${s.barSec}"></div>
        <div class="row"><span>Aufgaben pro Runde</span><input class="num" id="len" type="number" min="5" max="40" value="${s.roundLen}"></div>
        <button class="small" data-save>Speichern</button></div>
      <div class="card"><h2>Geräte abgleichen</h2>${syncBox}</div>
      <div class="card"><button class="small" data-reset>Alles auf null setzen</button><p class="muted">${T.resetText}</p></div>`);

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
      familyCode = S.newCode(); store.set(key('code'), familyCode);
      await syncNow(); parents(true);
    });
    on('[data-join]', async el => {
      if (T.joinReplaces && !sure(el)) return;   // Stand dieses Geräts wird ersetzt: nachfragen
      await join(app.querySelector('#code').value); parents(true);
    });
    on('[data-copy]', el => {
      const text = el.dataset.copy === 'code' ? familyCode : location.origin + location.pathname + '#code=' + familyCode;
      navigator.clipboard.writeText(text).then(() => toast('Kopiert'), () => prompt('Zum Kopieren:', text));
    });
    on('[data-sync]', async () => { await syncNow(); parents(true); });
    on('[data-leave]', () => { familyCode = ''; syncStatus = ''; store.del(key('code')); parents(true); });
    on('[data-reset]', el => {
      if (!sure(el)) return;
      const fresh = Game.emptyState();
      fresh.epoch = Date.now();
      fresh.settings = state.settings;
      state = fresh; changed(); parents(true);
    });
    if (T.parentsBind) T.parentsBind(() => parents(true));
  }

  async function join(input) {
    const code = String(input).trim().toLowerCase();
    if (!/^[a-z0-9]{20,40}$/.test(code)) return toast('Das ist kein gültiger Code.');
    let remote;
    try {
      remote = await S.read(code);
      if (!remote) return toast('Zu diesem Code gibt es keinen Stand. Tippfehler?');
      if (S.appOf(remote.state) !== S.appOf(state)) return toast('Dieser Code gehört zum anderen Spiel.');
    } catch (e) { return toast(e.message); }
    // Brainstack: ein neues Gerät übernimmt den Familien-Stand, statt seinen eigenen dazuzumischen
    if (T.joinReplaces && code !== familyCode) { state = Game.normalize(remote.state); save(); }
    state.settings.t = 0; // PIN und Einstellungen vom bestehenden Stand übernehmen
    familyCode = code; store.set(key('code'), code);
    await syncNow();
    toast('Gerät verbunden ✓');
  }

  // ---------- Start ----------
  // theme: { key, title, home(), normalize?(s), merge?(out, a, b), migrate?(state), resetText, codeHint?, parentsInfo?(), parentsBind?(rerender) }
  function boot(theme) {
    T = theme;
    key = k => T.key + '-' + k;
    try { state = Game.normalize(JSON.parse(store.get(key('state')))); } catch (e) { state = Game.emptyState(); }
    deviceId = store.get(key('device'));
    if (!deviceId) { deviceId = 'g' + Math.random().toString(36).slice(2, 10); store.set(key('device'), deviceId); }
    familyCode = store.get(key('code')) || '';

    document.addEventListener('keydown', e => { if (keyHandler) keyHandler(e); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
    window.addEventListener('online', syncNow);

    if (T.migrate) T.migrate(state);
    save();

    T.home();
    const linked = location.hash.match(/^#code=([a-z0-9]+)$/);
    if (linked && S.configured()) {
      history.replaceState(null, '', location.pathname);
      join(linked[1]).then(() => T.home());
    } else syncNow();

    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  const Core = { L, S, Game, app, store, boot, save, changed, syncNow, syncLine, esc, show, on, sure, armed, toast, header,
                 mastered, clamp, goHome, play, map, mapHtml, parents,
                 setKeyHandler(fn) { keyHandler = fn; }, later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); } };
  Object.defineProperty(Core, 'state', { get: () => state, set: v => { state = v; } });
  Object.defineProperty(Core, 'deviceId', { get: () => deviceId });
  Object.defineProperty(Core, 'screen', { get: () => screen });
  Object.defineProperty(Core, 'familyCode', { get: () => familyCode });
  window.Core = Core;
})();
