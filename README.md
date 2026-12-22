# File-Organizer

Ein Agent, der lose Dateien, z. B. aus Downloads, in deine vorhandenen Ordner einsortiert. Er schlägt einen Zielordner mit Begründung vor, du bestätigst, und jede Verschiebung lässt sich rückgängig machen.

Dieses Repo enthält ein Mockup aus einem dreistündigen Mini-Hackathon. Die Dateien sind erfunden, die KI ist echt. Auf deine Festplatte greift die App nicht zu.

## Starten

Du brauchst [Bun](https://bun.sh) und einen [Groq-Key](https://console.groq.com/keys).

1. Abhängigkeiten installieren:

   ```bash
   bun install
   ```

2. Im Projektordner eine Datei `.env.local` anlegen. Git ignoriert sie, jeder braucht eine eigene:

   ```
   GROQ_API_KEY=dein_key
   ```

3. App starten und <http://localhost:3000> öffnen:

   ```bash
   bun dev
   ```

## Funktionen

- **Setup:** vorhandene Struktur beibehalten oder neu aufbauen, Quellordner wählen, Ordner ausschließen, erkannte Regeln prüfen
- **Vorschläge:** Zielordner mit Begründung, eingestuft als „sicher“ oder „unsicher“
- **Vorschau:** Ordner vorher und nachher, bevor etwas passiert
- **Zwei Modi:** „Mit Bestätigung“ ist Standard. „Auto“ verschiebt nur sichere Vorschläge, Sonderfälle warten weiter auf dich
- **Verlauf:** einzelne Verschiebungen oder einen ganzen Durchgang rückgängig machen
- **Duplikate und Namenskonflikte:** Identische Dateien kommen erst nach einem Klick in den Papierkorb der App, gleichnamige werden umbenannt und nie überschrieben
- **Versionsvergleich:** Unterschiede zwischen zwei Fassungen eines Dokuments
- **Chat:** nach Gründen fragen, Ziele ändern, Ordner anlegen oder ausschließen, Verschiebungen zurücknehmen

## Vorführung

1. „Alte Struktur beibehalten“ wählen, Quellordner und Ausschlüsse prüfen, Regeln erkennen lassen.
2. Vorschläge ansehen: Namenskonflikt beim Lebenslauf, Duplikat beim Analysis-Skript, meist ein neuer Ordner für den Fahrradpass.
3. Vorschau öffnen, bestätigen und im Verlauf rückgängig machen.
4. Im Chat ein Ziel ändern, z. B. „Leg scan_0093.pdf in Finanzen“.
5. Links über „Testdatei hinzufügen“ einen Dateinamen aus dem Publikum ergänzen und neue Vorschläge erstellen.
6. Neu starten und den Auto-Modus oder „Komplett neu aufbauen“ zeigen.

„Neu starten“ oder Neuladen setzt die Demo zurück, auch hinzugefügte Testdateien. Dauerhafte Beispiele stehen in `src/lib/demo-data.ts`. Die Antworten kommen von einem echten Modell und können jedes Mal etwas anders ausfallen.

## Datenschutz

An Groq gehen Dateiname, Typ, Datum und Ordnernamen, dazu Regeln, Vorschläge, die letzten Verschiebungen und Chatnachrichten. **Dateiinhalte und ausgeschlossene Ordner sendet die App nicht.** Duplikate und Versionen vergleicht sie selbst.

## Wenn etwas nicht klappt

| Meldung | Lösung |
|---|---|
| `Failed to resolve package babel-plugin-react-compiler` | `bun install` im selben Ordner ausführen, in dem auch `bun dev` läuft |
| Kein `GROQ_API_KEY` eingetragen | `.env.local` in diesem Ordner anlegen und `bun dev` neu starten |
| Groq hat den API-Key abgelehnt | Key in `.env.local` prüfen |
| Anfragelimit bei Groq erreicht | Kurz warten, dann „Erneut versuchen“. Im Test lag das Limit bei 8.000 Tokens pro Minute, also etwa drei bis vier Anfragen kurz hintereinander |

## Aufbau

| Ort | Inhalt |
|---|---|
| `src/lib/organizer.ts` | Vorschläge, Verschieben, Undo und was an Groq gehen darf |
| `src/lib/agent.ts` | Prompts und Prüfung der Modellantworten |
| `src/lib/demo-data.ts` | Erfundene Dateien und Ordner |
| `src/app/api/agent/route.ts` | Anfrage an Groq, Modell `openai/gpt-oss-120b` |
| `src/components/` | Oberfläche |

Technik: Next.js 16, React 19, Tailwind CSS 4, Bun. Vor einem PR prüfen:

```bash
bun test
bun run lint
bun run build
```

## Mehr

- [Entscheidungen](docs/ENTSCHEIDUNGEN.md): was wir festgelegt haben und warum
- [Plan](docs/PLAN.md): vom Mockup zur echten App
- [Glossar](GLOSSARY.md), [Interviews](interviews.md) und [Features](Features.md)
- [AGENTS.md](AGENTS.md): Regeln für das Produkt und die Zusammenarbeit
