# Projekt: File-Organizer

Hackathon-Projekt: ein Agent, der lose Dateien (z. B. aus Downloads) in die vorhandene Ordnerstruktur der Nutzer einsortiert. Grundlage sind die Interviews in `interviews.md`.

## Produktanforderungen: Verhalten des File-Organizers

Diese Regeln beschreiben, wie sich der File-Organizer, also die App, die wir bauen, gegenüber den Dateien seiner Nutzer verhält. Sie gelten nicht für Coding-Agenten (Claude Code, Codex usw.), die an diesem Repo arbeiten: Diese dürfen Projektdateien normal anlegen, ändern, verschieben und löschen, müssen die Regeln aber im Code umsetzen.

- Erst einen Zielordner mit kurzer Begründung vorschlagen, dann nach Bestätigung verschieben. Das ist der Standard.
- Nur im ausdrücklich eingeschalteten Auto-Modus dürfen sichere Vorschläge ohne Bestätigung verschoben werden. Unsichere Vorschläge, neue Ordner, Namenskonflikte, Duplikate und ein Neuaufbau warten immer auf Bestätigung.
- Dateien nie endgültig löschen. Identische Dateien dürfen nach einem Klick in den Papierkorb der App, veraltete Versionen nur anzeigen.
- Dateien nie überschreiben. Bei gleichem Namen und anderem Inhalt beide umbenennen.
- Jede Verschiebung muss rückgängig gemacht werden können (Undo).
- Vorhandene Ordnerstruktur nutzen, keine neue aufzwingen. Einen Neuaufbau gibt es nur, wenn der Nutzer ihn ausdrücklich wählt.
- Von Nutzern ausgeschlossene Ordner weder lesen noch verändern.
- Dateiinhalte nicht ungefragt an ein Cloud-Modell senden. Standard sind nur Dateiname, Typ, Datum und Ordnernamen, nichts davon aus ausgeschlossenen Ordnern.

## Technik (für die Entwicklung)

- Next.js 16 mit App Router, Code liegt in `src/app`.
- Bun statt npm: `bun install`, `bun dev`, `bun run build`, `bun run lint`, `bun test`.
- Das Mockup arbeitet nur mit simulierten Dateien. Regeln für Verschieben, Undo und Datenschutz liegen in `src/lib/organizer.ts` und sind getestet.
- Begriffe stehen in `GLOSSARY.md`, Entscheidungen in `docs/ENTSCHEIDUNGEN.md`, das weitere Vorgehen in `docs/PLAN.md`.

## Zusammenarbeit (für Team und Coding-Agenten)

- Code auf einem eigenen Branch entwickeln und per PR nach `main` bringen. Kleine Doku-Änderungen dürfen direkt auf `main`.
- Vor dem Arbeiten `git pull`. Dateien nicht über die GitHub-Website hochladen, das überschreibt Änderungen anderer.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
