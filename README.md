# File-Organizer

Ein Agent, der lose Dateien in deine vorhandenen Ordner einsortiert. Dieses Repo enthält ein Mockup aus einem dreistündigen Mini-Hackathon: Die Dateien sind erfunden, die KI ist echt. Auf deine Festplatte greift die App nicht zu.

## Starten

1. `bun install`
2. Im Projektordner eine Datei `.env.local` mit deinem [Groq-Key](https://console.groq.com/keys) anlegen:

   ```
   GROQ_API_KEY=dein_key
   ```

3. `bun dev` und <http://localhost:3000> öffnen

Ohne Key startet die App auch, meldet dann aber, dass Groq nicht erreichbar ist.

## Vorführung

1. „Alte Struktur beibehalten“ wählen, Quellordner und Ausschlüsse prüfen, Regeln erkennen lassen.
2. Vorschläge ansehen: Namenskonflikt beim Lebenslauf, Duplikat beim Analysis-Skript, neuer Ordner für den Fahrradpass.
3. Vorschau öffnen, bestätigen und im Verlauf rückgängig machen.
4. Im Chat ein Ziel ändern, z. B. „Leg scan_0093.pdf in Finanzen“.
5. Neu starten und den Auto-Modus oder „Komplett neu aufbauen“ zeigen.

„Neu starten“ setzt die Demo jederzeit zurück.

## Mehr

- [Entscheidungen](docs/ENTSCHEIDUNGEN.md) und [Plan](docs/PLAN.md)
- [Glossar](GLOSSARY.md), [Interviews](interviews.md), [Features](Features.md)
- Prüfen: `bun test`, `bun run lint`, `bun run build`
