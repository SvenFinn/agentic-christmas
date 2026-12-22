# Plan

Grober Plan vom Mockup zur echten App. Die Begründungen stehen in [ENTSCHEIDUNGEN.md](ENTSCHEIDUNGEN.md).

## Stand: Mockup

| Feature aus `Features.md` | Votes | Im Mockup |
|---|---|---|
| Diff-Vergleich | 5 | Vorschau und Versionsvergleich |
| Auswählen, was sortiert wird | 5 | Quellordner wählen, Ordner ausschließen, Vorschläge einzeln auswählen; nicht nach Inhalt |
| Explorer mit Chat-Integration | 5 | Ordnerbaum und Chat in der App |
| Suche | 5 | Nur ein Namensfilter |
| Initial-Setup | 5 | Setup mit Struktur, Quellordnern, Ausschlüssen und Regeln |
| Initiale Analyse | 4 | Regeln aus der vorhandenen Ordnerstruktur |
| Notifications (in Windows) | 3 | Nur Hinweise in der App |
| Freitext-Regeln | 3 | Fehlt, siehe Schritt 3 |
| Trennung Lokal und Remote Model | 2 | Nur Cloud-Modell, siehe Schritt 2 |
| Browser-Extension | 1 | Fehlt, siehe Schritt 5 |
| Terminal Integration | 1 | Fehlt, siehe Schritt 5 |
| Maskottchen | 0 | Nicht geplant |

## Nächste Schritte

### 1. Echte Dateien

- Dateizugriff in einer lokalen App, zuerst nur Windows
- Verlauf dauerhaft speichern, damit Undo auch nach einem Neustart geht
- Ausgeschlossene Ordner schon beim Einlesen überspringen
- Echte Fälle abfangen: geöffnete Dateien, fehlende Rechte, OneDrive und Nextcloud

**Fertig, wenn** ein Durchgang mit einem Testordner vollständig rückgängig gemacht werden kann, auch nach einem Absturz mittendrin.

### 2. Lokales Modell für Vertrauliches

- Ein lokales Modell prüft zuerst, ob eine Datei vertraulich ist, und darf dafür den Inhalt lesen
- Vertrauliche Dateien sortiert es selbst ein. Von ihnen geht nichts in die Cloud, auch nicht der Name
- Jeder Vorschlag zeigt, ob er lokal oder in der Cloud entstanden ist
- Namenszusätze nach Inhalt kommen dann vom lokalen Modell

**Fertig, wenn** kein vertrauliches Testdokument in einer Cloud-Anfrage auftaucht. Vor diesem Schritt sollte die App nicht mit echten privaten Dateien und dem Cloud-Modell laufen.

### 3. Regeln und Suche

- Regeln in eigenen Worten, z. B. „Rechnungen nach Jahr“
- Aus geänderten Vorschlägen lernen
- Suche nach Bedeutung statt nur nach Namen

Vorher kurz nachfragen, wie schwer den Befragten das Wiederfinden wirklich fällt.

### 4. Duplikate und alte Versionen

- Mehrere Speicherorte vergleichen: Festplatten, OneDrive, Nextcloud
- Gewollte Spiegelungen von echten Duplikaten unterscheiden

Das trifft vor allem Person 6 und 7.

### 5. Näher an Windows

1. Desktop-Hülle mit Windows-Benachrichtigungen
2. Browser-Erweiterung, die nach einem Download einen Vorschlag macht
3. Bedienung im Terminal und im Kontextmenü des Windows-Explorers

## Größte Risiken

| Risiko | Gegenmittel |
|---|---|
| Eine Datei landet falsch und fällt nicht auf | Bestätigung als Standard, Verlauf, Undo |
| Vertrauliches geht in die Cloud | Schritt 2 vor dem Einsatz mit echten Dateien |
| Nutzer vertrauen dem Agenten nicht | Mockup mit den Interviewten testen, bevor Schritt 1 beginnt |
| Groq-Limits oder Ausfall | Klare Meldung, später lokales Modell als zweite Möglichkeit |
