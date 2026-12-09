// Abgleich über die Firestore-REST-Schnittstelle. Keine Zusatzbibliothek nötig.
(function (root) {
  'use strict';
  const cfg = () => root.SYNC_CONFIG || {};
  const configured = () => !!(cfg().projectId && cfg().apiKey);
  const url = code => 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg().projectId) +
    '/databases/(default)/documents/familien/' + encodeURIComponent(code) + '?key=' + encodeURIComponent(cfg().apiKey);

  async function read(code) {
    const r = await fetch(url(code), { cache: 'no-store' });
    if (r.status === 404) {
      const body = await r.json().catch(() => ({}));
      // "database does not exist" ist ein Einrichtungsfehler, kein leerer Stand
      if (/database/i.test((body.error || {}).message || '') && /not exist/i.test(body.error.message)) {
        throw new Error('Die Firestore-Datenbank wurde noch nicht angelegt.');
      }
      return null;
    }
    if (!r.ok) throw new Error(r.status === 403 ? 'Zugriff verweigert (Regeln prüfen).' : 'Serverfehler ' + r.status);
    const doc = await r.json();
    return { state: JSON.parse(doc.fields.data.stringValue), updateTime: doc.updateTime };
  }

  // Lesen, zusammenführen, schreiben. Hat inzwischen ein anderes Gerät geschrieben, nochmals.
  async function sync(code, getLocal, setLocal) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await read(code);
      const merged = root.Logic.merge(getLocal(), remote ? remote.state : null);
      setLocal(merged);
      const data = JSON.stringify(merged);
      if (remote && data === JSON.stringify(root.Logic.normalize(remote.state))) return;
      const cond = remote ? '&currentDocument.updateTime=' + encodeURIComponent(remote.updateTime)
                          : '&currentDocument.exists=false';
      const r = await fetch(url(code) + cond, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { data: { stringValue: data } } })
      });
      if (r.ok) return;
      if (r.status !== 400 && r.status !== 409 && r.status !== 412) {
        throw new Error(r.status === 403 ? 'Zugriff verweigert (Regeln prüfen).' : 'Serverfehler ' + r.status);
      }
    }
    throw new Error('Abgleich fehlgeschlagen, bitte später nochmals.');
  }

  function newCode() {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => abc[b % abc.length]).join('');
  }

  root.Sync = { configured, read, sync, newCode };
})(this);
