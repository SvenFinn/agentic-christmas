"use client";

import { useState } from "react";
import { diffLines, execute, fileById, versionPairs } from "@/lib/organizer";
import type { DemoFile, State } from "@/lib/types";
import { FolderTree } from "./folder-tree";
import { Badge, Button, Icon, formatDate, plural } from "./ui";

const Empty = ({ children }: { children: string }) => (
  <p className="px-4 py-10 text-center text-sm text-soft">{children}</p>
);

export function Preview({ state }: { state: State }) {
  const [all, setAll] = useState(false);
  const ids = state.suggestions.filter((s) => s.selected).map((s) => s.fileId);
  if (ids.length === 0) return <Empty>Wähle Vorschläge aus, um die Vorschau zu sehen.</Empty>;

  const result = execute(state, ids, "Vorschau");
  const changed = new Set(result.state.history.at(-1)?.moves.flatMap((m) => m.changes.map((c) => c.fileId)));
  const discarded = result.state.files.filter((f) => changed.has(f.id) && f.trashed);

  return (
    <div className="p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>{plural(result.done, "Datei zieht um", "Dateien ziehen um")}. Noch ist nichts passiert.</p>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" className="accent-accent" checked={all} onChange={(e) => setAll(e.target.checked)} />
          Alle Ordner zeigen
        </label>
      </div>
      {result.failed.length > 0 && (
        <p className="mb-3 text-sm text-warn">
          {plural(result.failed.length, "Vorschlag bleibt", "Vorschläge bleiben")} wegen eines Konflikts offen.
        </p>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-lg border border-line p-2">
          <h2 className="px-1.5 pb-1 text-sm font-semibold">Vorher</h2>
          <FolderTree state={state} highlight={changed} onlyHighlighted={!all} />
        </section>
        <section className="rounded-lg border border-line p-2">
          <h2 className="px-1.5 pb-1 text-sm font-semibold">Nachher</h2>
          <FolderTree state={result.state} highlight={changed} onlyHighlighted={!all} />
          {discarded.map((f) => (
            <p key={f.id} className="flex items-center gap-1.5 px-1.5 py-1 text-sm text-soft">
              <Icon name="trash" /> {f.name} (Papierkorb)
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}

export function History({ state, undo }: { state: State; undo: (moveIds: string[]) => void }) {
  if (state.history.length === 0) return <Empty>Noch keine Verschiebungen.</Empty>;
  return (
    <ul className="divide-y divide-line">
      {state.history.toReversed().map((run) => {
        const open = run.moves.filter((m) => !m.undone);
        return (
          <li key={run.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {run.label} <span className="font-normal text-soft">({plural(run.moves.length, "Datei", "Dateien")})</span>
              </h2>
              <Button disabled={open.length === 0} onClick={() => undo(open.map((m) => m.id))}>
                Ganzen Durchgang rückgängig
              </Button>
            </div>
            <ul className="mt-2 space-y-1.5 text-sm">
              {run.moves.map((move) => {
                const [main, ...renamed] = move.changes;
                return (
                  <li key={move.id} className={`flex items-start justify-between gap-3 ${move.undone ? "text-soft line-through" : ""}`}>
                    <span className="min-w-0 break-words">
                      {main.before.name}
                      {main.after.name !== main.before.name && ` (jetzt ${main.after.name})`}
                      <span className="text-soft">
                        {" "}
                        {main.before.folder} → {main.after.trashed ? "Papierkorb" : main.after.folder}
                      </span>
                      {renamed.map((c) => (
                        <span key={c.fileId} className="block text-soft">
                          Umbenannt: {c.before.name} → {c.after.name}
                        </span>
                      ))}
                    </span>
                    {!move.undone && (
                      <Button variant="quiet" className="-my-1" aria-label={`${main.before.name} rückgängig`} onClick={() => undo([move.id])}>
                        Rückgängig
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

export function Versions({ state, pair }: { state: State; pair: [string, string] | null }) {
  const pairs = versionPairs(state);
  // Das angefragte Paar zuerst.
  const isAsked = (p: DemoFile[]) => pair !== null && p.every((f) => pair.includes(f.id));
  const asked = pair?.map((id) => fileById(state, id));
  if (asked?.[0] && asked[1] && !pairs.some(isAsked)) {
    const [a, b] = [asked[0], asked[1]];
    pairs.push(a.modified <= b.modified ? [a, b] : [b, a]);
  }
  pairs.sort((a, b) => Number(isAsked(b)) - Number(isAsked(a)));
  if (pairs.length === 0) return <Empty>Keine ähnlichen Dateien gefunden.</Empty>;

  return (
    <div className="space-y-5 p-4">
      <p className="text-sm text-soft">
        Diese Dateien könnten Versionen desselben Dokuments sein. Der Vergleich läuft nur in der App, gelöscht wird nichts.
      </p>
      {pairs.map(([older, newer]) => (
        <section key={older.id + newer.id} className="overflow-hidden rounded-lg border border-line">
          <div className="grid gap-2 border-b border-line bg-muted p-3 text-sm sm:grid-cols-2">
            <FileHead file={older} />
            <FileHead file={newer} newer={newer.modified > older.modified} />
          </div>
          <div className="overflow-x-auto py-2 font-mono text-xs leading-6">
            {diffLines(older.content, newer.content).map((line, i) => (
              <div key={i} className={`whitespace-pre px-3 ${line.kind === "neu" ? "bg-good/12" : line.kind === "alt" ? "bg-warn/14" : ""}`}>
                <span className="mr-2 inline-block w-8 select-none text-soft">{line.kind === "gleich" ? "" : line.kind}</span>
                {line.text}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FileHead({ file, newer = false }: { file: DemoFile; newer?: boolean }) {
  return (
    <div>
      <p className="break-all font-medium">
        {file.name} {newer && <Badge tone="good">vermutlich aktueller</Badge>}
      </p>
      <p className="text-soft">
        {file.folder}, geändert am {formatDate(file.modified)}
      </p>
    </div>
  );
}
