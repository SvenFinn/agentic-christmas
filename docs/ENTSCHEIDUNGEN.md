# Entscheidungen

Was wir am 22.12.2026 für das Mockup besprochen haben und warum. Grundlage sind [interviews.md](../interviews.md) und [Features.md](../Features.md), die Begriffe stehen in [GLOSSARY.md](../GLOSSARY.md), das weitere Vorgehen in [PLAN.md](PLAN.md).

## Rahmen

| Thema | Entscheidung | Grund |
|---|---|---|
| Ziel | Mockup im Browser für eine theoretische Umsetzung | Mini-Hackathon mit 3 Stunden |
| Kernablauf | Lose Dateien einsortieren: vorschlagen, bestätigen, verschieben, Undo | Alle 7 Befragten haben schon eine Ordnerstruktur, bei Person 2, 4 und 5 sammelt sich trotzdem ein Rest an |
| Ausführung | Lokal auf `localhost` | Ein gehosteter Server sieht die Dateien der Nutzer nicht |
| Dateien | Simuliert, Neuladen setzt alles zurück | Spart Zeit, und in der Vorführung kann nichts verloren gehen |
| KI | Echt, `openai/gpt-oss-120b` über Groq | Vorschläge und Chat sollen wirklich funktionieren |

## Verhalten

**Struktur.** Beim Start wählt der Nutzer zwischen „Alte beibehalten“ (Vorauswahl) und einem Neuaufbau. Beim Neuaufbau dürfen auch einsortierte Dateien umziehen, ausgeschlossene Ordner nicht. Er braucht immer eine Bestätigung. Leere alte Ordner bleiben stehen.

**Bestätigen oder Auto.** Bestätigen ist Standard, Auto wird bewusst eingeschaltet. Folgendes wartet auch im Auto-Modus:

- unsichere Vorschläge
- neue Ordner
- Namenskonflikte
- Duplikate
- ein Neuaufbau

**Kein passender Ordner.** Das Modell schlägt einen neuen Ordner vor, der als „neu“ markiert ist.

**Gleicher Name, anderer Inhalt.** Es wird nie überschrieben. Beide Dateien bekommen einen Zusatz nach Inhalt, z. B. `Lebenslauf_Bewerbung_Stadtbibliothek.pdf`, ohne klares Merkmal das Datum. Die Namen lassen sich vor dem Bestätigen ändern.

**Gleicher Inhalt.** Die App schlägt vor, die lose Datei zu verwerfen. Nach einem Klick landet sie im Papierkorb der App und lässt sich zurückholen.

**Undo.** Einzeln oder für einen ganzen Durchgang, solange die Seite offen ist.

**„Diff-Vergleich“** aus der Feature-Liste sind zwei Dinge: die *Vorschau* (Ordner vorher und nachher) und der *Versionsvergleich* (zwei Dateien).

**„Explorer mit Chat“** ist eine eigene Ansicht in der App, keine Erweiterung des Windows-Explorers.

**Chat.** Er darf Vorschläge erstellen, ein Ziel ändern, einen Ordner anlegen oder ausschließen und Verschiebungen zurücknehmen. Dateien verschieben oder verwerfen kann er nicht, das geht nur per Klick. Die App prüft jede Aktion selbst.

## Datenschutz

- An Groq gehen Dateiname, Typ, Datum und Ordnernamen, dazu Regeln, offene Vorschläge und die letzten Chatnachrichten.
- Dateiinhalte und die Namen ausgeschlossener Ordner werden nicht gesendet. Der Server übernimmt zusätzlich nur bekannte Felder.
- Duplikate, Versionsvergleich und Namenszusätze berechnet die App selbst, weil sie dafür den Inhalt braucht.
- Auch ein Dateiname kann vertraulich sein. Für das Mockup mit erfundenen Dateien nehmen wir das hin, für echte Dateien ist ein lokales Modell vorgesehen.

## Wenn Groq nicht erreichbar ist

Die App sagt das mit Grund und bietet „Erneut versuchen“ an. Vorbereitete Ersatzantworten gibt es bewusst nicht.

Zwei Eigenschaften von Groq prägen den Aufbau (Doku, Stand 22.12.2026):

- Die Doku nennt für das Modell 10 Anfragen pro Minute und 100 pro Tag, dazu 8.000 Tokens pro Minute. Das Token-Limit haben wir im Test erreicht. Deshalb geht eine Anfrage für alle Dateien zusammen raus.
- Das feste Antwortformat lässt sich nicht mit Tool-Aufrufen oder Streaming kombinieren. Der Chat liefert deshalb Text und gewünschte Aktionen in einer Antwort.

## Geänderte Regeln in AGENTS.md

| Bisher | Jetzt |
|---|---|
| Nie ohne Bestätigung verschieben | Ausnahme: der bewusst eingeschaltete Auto-Modus für sichere Vorschläge |
| Duplikate nur anzeigen | Identische Dateien dürfen nach einem Klick in den Papierkorb der App |
| Keine neue Struktur aufzwingen | Bleibt, ein Neuaufbau ist auf ausdrücklichen Wunsch möglich |
| Nur Dateiname, Typ und Datum | Zusätzlich Ordnernamen, außer von ausgeschlossenen Ordnern |

## Offen

- Die Interviews haben nicht nach der Haltung zu einem Agenten gefragt. Ob Nutzer dem Auto-Modus vertrauen, wissen wir nicht.
- Das Wiederfinden von Dateien wurde nicht durchgehend abgefragt, obwohl die Suche 5 Votes hat.
- Alle Befragten haben Uni-Bezug, die Stichprobe ist klein.
