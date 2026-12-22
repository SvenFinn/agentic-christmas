# File-Organizer

Ein Agent, der lose Dateien in die Ordnerstruktur eines Nutzers einsortiert. Dieses Glossar legt die gemeinsame Sprache des Projekts fest.

## Sprache

### Einsortieren

**Lose Datei**:
Eine Datei, die in einem **Quellordner** liegt und noch keinen passenden Platz in der **Ordnerstruktur** hat.
_Avoid_: unsortierte Datei, Rest

**Quellordner**:
Ein vom Nutzer ausgewählter Ordner, dessen **lose Dateien** einsortiert werden sollen, z. B. Downloads oder ein Reste-Ordner.
_Avoid_: Eingang, Inbox

**Ordnerstruktur**:
Die Ordner des Nutzers, in die einsortiert wird. Der Nutzer behält seine vorhandene bei oder wählt ausdrücklich einen **Neuaufbau**.
_Avoid_: Kategorien, Ablagesystem

**Zielordner**:
Der Ordner, in den eine Datei laut **Vorschlag** gehört. Passt kein Ordner der **Ordnerstruktur**, ist er ein neu vorgeschlagener.
_Avoid_: Kategorie

**Neuaufbau**:
Der vom Nutzer ausdrücklich gewählte Entwurf einer neuen **Ordnerstruktur**, bei dem auch bereits einsortierte Dateien umziehen dürfen.
_Avoid_: komplett neu, Reset

**Ausgeschlossener Ordner**:
Ein Ordner, den der Nutzer gesperrt hat und der weder gelesen noch verändert wird.
_Avoid_: privater Ordner, ignorierter Ordner

**Vorschlag**:
Die Empfehlung eines **Zielordners** für genau eine Datei, mit kurzer Begründung und der Einstufung „sicher“ oder „unsicher“.
_Avoid_: Sortierung, Klassifizierung

**Verschiebung**:
Ein ausgeführter **Vorschlag**. Jede Verschiebung kann rückgängig gemacht werden.
_Avoid_: Sortierung

**Regel**:
Eine aus der **Ordnerstruktur** erkannte Zuordnung einer Art von Dateien zu einem **Zielordner**, die der Nutzer korrigieren kann.
_Avoid_: Regelwerk, Filter

**Durchgang**:
Alle **Verschiebungen**, die gemeinsam ausgeführt wurden und gemeinsam rückgängig gemacht werden können.
_Avoid_: Batch, Lauf

**Bestätigungsmodus**:
Der Modus, in dem ein **Vorschlag** erst nach Zustimmung des Nutzers zur **Verschiebung** wird.
_Avoid_: manueller Modus

**Auto-Modus**:
Der vom Nutzer eingeschaltete Modus, in dem sichere **Vorschläge** ohne einzelne Zustimmung zu **Verschiebungen** werden. Unsichere warten weiter auf Zustimmung.
_Avoid_: automatische Sortierung

### Vergleichen

**Vorschau**:
Die Gegenüberstellung der **Ordnerstruktur** vor und nach den geplanten **Verschiebungen**.
_Avoid_: Diff, Diff-Vergleich

**Versionsvergleich**:
Die Gegenüberstellung zweier Dateien, die Versionen desselben Dokuments sein könnten.
_Avoid_: Diff, Diff-Vergleich

**Duplikat**:
Eine Datei, deren Inhalt mit dem einer anderen Datei identisch ist. Ein gleicher Name allein macht kein Duplikat.
_Avoid_: Kopie, doppelte Datei

**Papierkorb**:
Der Ort in der App, an dem verworfene **Duplikate** liegen, bis sie zurückgeholt werden. Er ist nicht der Windows-Papierkorb.
_Avoid_: Löschen

**Namenskonflikt**:
Zwei Dateien mit gleichem Namen, aber unterschiedlichem Inhalt, die im selben **Zielordner** liegen würden.
_Avoid_: Duplikat

### Oberfläche

**Explorer-Ansicht**:
Die eigene Ansicht der App mit Ordnerbaum und Chat. Sie ist nicht der Windows-Explorer.
_Avoid_: Explorer, Explorer-Integration
