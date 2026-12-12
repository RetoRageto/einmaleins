// Szene mit Perspektive (Zimmer im Studio): Darstellung, Ziehen, Abstellen, Lager.
// Das Spiel liefert die Gegenstände und den Hintergrund (shell).
(function () {
  'use strict';
  const C = window.Core;

  // Blick in einen Raum: Horizont bei 34 %, Rückwand von (14|10) bis (86|58), Boden läuft zum Fluchtpunkt (50|34).
  const HZ = 34, KP = 66, BACK = [14, 10, 86, 58];
  const S0 = (BACK[3] - HZ) / KP;                                  // Massstab an der Rückwand
  const FLOOR_POLY = '14,58 86,58 100,67.3 100,100 0,100 0,67.3';
  const CEIL_POLY = '0,0 100,0 100,0.7 86,10 14,10 0,0.7';
  const clamp = C.clamp;
  const art = it => `<svg viewBox="0 0 ${it.box[0]} ${it.box[1]}" aria-hidden="true">${it.svg}</svg>`;
  const height = it => it.w * it.box[1] / it.box[0];
  const kindOf = it => it.layer === 'rug' ? 'rug' : it.mount === 'wall' ? 'wall' : 'floor';
  const sAt = y => Math.max((y - HZ) / KP, S0);
  const dscale = y => Math.pow(sAt(y) / 0.75, 0.6);                 // weiter hinten = kleiner
  const px = (X, s) => (50 + X * s).toFixed(2), py = s => (HZ + KP * s).toFixed(2);
  const quad = (a, b, sa, sb) => `${px(a, sa)},${py(sa)} ${px(b, sa)},${py(sa)} ${px(b, sb)},${py(sb)} ${px(a, sb)},${py(sb)}`;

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

  // cfg: { items(): alle Gegenstände, owned(it): gehört dem Kind?, slot(): { owned, place, wall, floor },
  //        shell(): Hintergrund-HTML, hint(): Text ohne Auswahl, label?(it) }
  function create(cfg) {
    const slot = () => cfg.slot();
    const items = () => cfg.items();
    const owned = it => cfg.owned ? cfg.owned(it) : !!slot().owned[it.id];
    const itemById = id => items().find(i => i.id === id);
    const placed = () => items().filter(it => owned(it) && slot().place[it.id] && slot().place[it.id].on);
    const stored = () => items().filter(it => owned(it) && !(slot().place[it.id] || {}).on);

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
        const par = itemById(q.p), pq = slot().place[q.p];
        if (par && pq && pq.on && !pq.p && owned(par)) {
          const sf = surfaceOf(par, pq);
          if (sf) return { x: sf.x0 + (sf.x1 - sf.x0) * clamp(q.u == null ? 0.5 : q.u, 0, 1), y: sf.y, w: it.w * dscale(sf.py), z: sf.z + 1 };
        }
      }
      const g = fit(it, q.x, q.y), k = kindOf(it);
      return { x: g.x, y: g.y, w: g.w, z: k === 'wall' ? 10 : k === 'rug' ? 5 : 100 + Math.round(g.y * 10) };
    }
    const css = g => `left:${g.x}%;top:${g.y}%;width:${g.w}%;z-index:${g.z}`;
    // Ablagefläche in der Nähe von raw (Fusspunkt des gezogenen Gegenstands)
    function findSeat(it, raw) {
      let best = null;
      placed().forEach(par => {
        const pq = slot().place[par.id];
        if (par.id === it.id || !par.top || pq.p) return;
        if (par.top.kind === 'soft' && it.sits !== 'any') return;
        const sf = surfaceOf(par, pq);
        const dy = Math.abs(raw.y - sf.y);
        if (dy <= 7 && raw.x >= sf.x0 - 5 && raw.x <= sf.x1 + 5 && (!best || dy < best.dy)) best = { id: par.id, sf, dy };
      });
      return best;
    }

    function html(selected) {
      return `<div class="room" id="room">${cfg.shell()}
        ${placed().map(it => {
          const q = slot().place[it.id];
          return `<div class="item ${kindOf(it)} ${it.cls || ''} ${selected === it.id ? 'sel' : ''}" data-item="${it.id}" tabindex="0" role="button" aria-label="${C.esc(it.name)}"
            style="${css(layout(it, q))}"><i class="sh"></i><div class="${q.f ? 'flip' : ''}">${art(it)}</div></div>`;
        }).join('')}</div>`;
    }

    function setPlace(id, change) {
      const old = slot().place[id] || { x: 50, y: 80, f: 0, on: 1, k: 3, t: 0 };
      const q = Object.assign({}, old, change, { k: 3, t: Math.max(Date.now(), old.t + 1) });
      const g = fit(itemById(id), q.x, q.y);
      q.x = Math.round(g.x * 10) / 10; q.y = Math.round(g.y * 10) / 10;
      slot().place[id] = q;
    }
    // alles, was auf diesem Möbelstück steht, kommt auf den Boden davor
    const release = pid => items().forEach(ch => {
      const cq = slot().place[ch.id], pq = slot().place[pid];
      if (cq && cq.p === pid) { const l = layout(ch, cq); setPlace(ch.id, { p: null, x: l.x, y: pq.y + 2 }); }
    });
    // gleich auf einen passenden Tisch stellen, falls einer da ist
    function seatNew(it) {
      if (!it.sits) return;
      const par = placed().find(o => o.top && (o.top.kind === 'table' || it.sits === 'any') && !slot().place[o.id].p);
      if (par) setPlace(it.id, { p: par.id, u: 0.5 });
    }

    // Werkzeugleiste und Lager unter der Szene
    function editHtml(selected, storedTitle) {
      const sel = selected && itemById(selected);
      const sq = sel && slot().place[selected];
      const onName = sq && sq.p && slot().place[sq.p] && slot().place[sq.p].on && itemById(sq.p) ? itemById(sq.p).name : '';
      const st = stored();
      return `${html(selected)}
        <div class="card tools">${sel
          ? `<div class="row"><strong>${C.esc(sel.name)}${onName ? `<br><span class="muted">steht auf: ${C.esc(onName)}</span>` : ''}</strong><span>${onName ? '<button class="small" data-down>↓ Boden</button> ' : ''}<button class="small" data-flip>↔ Drehen</button> <button class="small" data-store>Wegräumen</button></span></div>`
          : `<p class="muted">${cfg.hint()}</p>`}</div>
        ${st.length ? `<div class="card"><h2>${storedTitle || 'Im Lager'}</h2><div class="goods">${st.map(it =>
          `<button class="good-card" data-unstore="${it.id}">${art(it)}<span>${C.esc(it.name)}</span></button>`).join('')}</div></div>` : ''}`;
    }
    // rerender(selected) zeichnet den Bildschirm neu
    function bindEdit(selected, rerender) {
      C.on('[data-flip]', () => { setPlace(selected, { f: slot().place[selected].f ? 0 : 1 }); C.changed(); rerender(selected); });
      C.on('[data-down]', () => {
        const q = slot().place[selected], l = layout(itemById(selected), q), pq = slot().place[q.p];
        setPlace(selected, { p: null, x: l.x, y: pq ? pq.y + 2 : l.y + 8 });
        C.changed(); rerender(selected);
      });
      C.on('[data-store]', () => { release(selected); setPlace(selected, { on: 0, p: null }); C.changed(); rerender(); });
      C.on('[data-unstore]', el => { setPlace(el.dataset.unstore, { on: 1 }); C.changed(); rerender(el.dataset.unstore); });
      arrange(selected, rerender);
    }

    // Ziehen mit Finger oder Maus, Feinschieben mit den Pfeiltasten
    function arrange(selected, rerender) {
      const box = C.app.querySelector('#room');
      box.addEventListener('pointerdown', ev => { if (!ev.target.closest('.item') && selected) rerender(); });
      box.querySelectorAll('.item').forEach(el => {
        const id = el.dataset.item, it = itemById(id);
        // verhindert, dass die Seite beim Ziehen mitscrollt
        el.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
        el.addEventListener('pointerdown', ev => {
          ev.preventDefault();
          const area = box.getBoundingClientRect();
          const start = layout(it, slot().place[id]);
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
            if (moved) { setPlace(id, seat ? { p: seat.p, u: seat.u, x, y } : { p: null, x, y }); C.changed(); }
            rerender(id);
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
            const q = slot().place[id];
            if (q.p) { if (step[0]) setPlace(id, { u: clamp((q.u == null ? 0.5 : q.u) + step[0] * 0.025, 0, 1) }); }
            else setPlace(id, { x: q.x + step[0], y: q.y + step[1] });
            C.changed();
          }
          rerender(id);
          C.app.querySelector(`[data-item="${id}"]`).focus();
        });
      });
    }

    return { html, editHtml, bindEdit, setPlace, seatNew, release, placed, stored, itemById, layout };
  }

  window.Scene = { create, art, HZ, KP, BACK, S0, FLOOR_POLY, CEIL_POLY, px, py, quad };
})();
