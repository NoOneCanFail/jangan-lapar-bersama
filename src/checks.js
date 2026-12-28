// Haken der Einkaufsliste: sofort anzeigen, im Hintergrund speichern.
// Schnelles Tippen wird gesammelt, bei fehlendem Netz wird später erneut gespeichert. Getestet in tests/checks.test.js.

/**
 * save(checked): speichert den ganzen Stand.
 * onError(err): zeigt den Fehler an. true zurückgeben = Haken behalten und später erneut versuchen.
 */
export function createChecks({ save, onError, retryMs = 5000 }) {
  let base = {};     // zuletzt gespeicherter Stand
  let pending = {};  // getippt, aber noch nicht gespeichert
  let running = null, timer = null, version = 0;

  async function run() {
    while (Object.keys(pending).length) {
      const snap = { ...pending }, v = version, next = { ...base, ...snap };
      await save(next);
      if (v !== version) return; // zwischendurch zurückgesetzt
      base = next; version++;
      for (const k of Object.keys(snap)) if (pending[k] === snap[k]) delete pending[k];
    }
  }

  function flush() {
    clearTimeout(timer);
    running ||= run()
      .catch(e => { if (onError(e)) timer = setTimeout(flush, retryMs); else pending = {}; })
      .finally(() => { running = null; });
    return running;
  }

  return {
    current: () => ({ ...base, ...pending }),
    set(key, value) { pending[key] = value; return flush(); },
    flush,
    /** Vor dem Laden aufrufen und das Ergebnis an loaded() geben. */
    token: () => version,
    /** Geladenen Stand übernehmen, außer er ist älter als das letzte Speichern. */
    loaded(token, checked) { if (token === version) base = { ...checked }; },
    /** Neues Gericht oder abgemeldet: alles vergessen. */
    reset() { clearTimeout(timer); base = {}; pending = {}; version++; },
  };
}
