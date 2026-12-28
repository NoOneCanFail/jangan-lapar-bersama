# Jangan Lapar Bersama: Hinweise für die Weiterarbeit

Web-App (PWA) fürs Vorkochen zu zweit. Was die App tut, die Einrichtung und das Sicherheitskonzept stehen in [README.md](README.md). Hier steht, was man zum Weiterentwickeln zusätzlich wissen muss. Texte in App, Code-Kommentaren und Commits sind auf Deutsch.

## Aufbau

- Vite und reines JavaScript, kein Framework. Einzige Laufzeit-Abhängigkeit: `@supabase/supabase-js`.
- `src/main.js`: Der Zustand liegt in `ui`. `render()` baut den ganzen Bildschirm als HTML-Text neu, danach hängt `bind()` die Ereignisse an. Alles, was von Personen kommt, durch `esc()` schicken.
- Aktionen laufen über `act(fn, { ok, notify })`: ausführen, Hinweis zeigen, Push an die andere Person, neu laden.
- `src/backend.js`: `supabaseBackend()` und `demoBackend()` haben dieselbe Schnittstelle. Neue Funktionen immer in beiden ergänzen.
- `src/checks.js`: Haken der Einkaufsliste. Sie erscheinen sofort und werden im Hintergrund gespeichert, deshalb nicht über `act()`, das während einer laufenden Aktion weitere Eingaben ignoriert.
- `src/logic.js`: reine Funktionen, getestet in `tests/logic.test.js`.
- `src/data.js`: Gerichte, Zutaten und Gänge. Gerichte-IDs stehen auch in der Datenbank, deshalb vorhandene IDs nicht umbenennen.

## Fachliche Regeln

- Genau zwei Rollen je Haushalt: `esser` fragt an, `koch` kocht.
- Die älteste Anfrage ist als Nächstes dran, höchstens 12 gleichzeitig.
- Kochstatus: `gewuenscht` → `eingekauft` → `gekocht`, dann Übergabe (`handover`). Ab `eingekauft` ist die Anfrage gesperrt.
- Eine Übergabe legt 5 Portionen ins Gefrierfach (`PORTIONS`). Haltbarkeit: Fisch und Meeresfrüchte 1 Monat, sonst 3 Monate.
- Seit dem 4.12.2026 gilt „auf Anfrage“ statt Wochenrhythmus. Tabelle `week_state` und einige Namen im Code stammen noch aus der ersten Fassung.
- Der Erinnerungstext „Give food“ ist wörtlich so gewünscht.
- Alle Gerichte sind vegetarisch, mit Fisch/Meeresfrüchten oder mit Halal-Fleisch, höchstens 60 Minuten und einfrierbar.

## Datenbank

- Änderungen nur als neue Datei in `supabase/migrations/` (`JJJJMMTThhmmss_name.sql`). Bereits eingespielte Dateien nicht ändern.
- Jede neue Tabelle braucht Row Level Security und Tests in `supabase/tests/run_rls_tests.py`.
- Migrationen und die Push-Funktion kommen **nicht** mit der Veröffentlichung auf den Server, sondern nur über den Workflow „Supabase einrichten“. Er braucht ein gültiges Secret `SUPABASE_ACCESS_TOKEN`. Braucht die App eine neue Migration, zuerst diesen Workflow laufen lassen.

## Veröffentlichen

- Jeder Push auf `main` testet, baut und veröffentlicht die App sofort auf GitHub Pages. Deshalb auf einem Branch arbeiten und per Pull Request übernehmen.
- Das Repository ist öffentlich: keine Geheimnisse und nichts Persönliches einchecken.
- Bei geänderten Symbolen oder anderen Dateien ohne Hash im Namen `CACHE` in `public/sw.js` hochzählen.

## Prüfen

```bash
npm ci
npm test          # Logik
npm run test:db   # Zugriffsregeln, braucht Postgres
npm run build
npm run dev       # dann http://localhost:5173/?demo
```

## Fehlersuche

- GitHub schaltet geplante Workflows in öffentlichen Repositories nach 60 Tagen ohne Aktivität ab. Läuft „Datenbank wach halten“ nicht mehr, unter Actions wieder einschalten.
- „Datenbank wach halten“ meldet `Could not resolve host`: Das Supabase-Projekt ist pausiert oder gelöscht. Im Supabase-Dashboard nachsehen und wiederherstellen.
- „Supabase einrichten“ meldet `401 Invalid access token`: Der Token ist abgelaufen oder gelöscht. Neuen Token als Secret hinterlegen und den Workflow erneut starten.
