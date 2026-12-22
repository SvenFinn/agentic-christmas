"use client";

import { fileById, needsConfirmation, setTarget, targetFolders, validName } from "@/lib/organizer";
import type { Update } from "@/lib/store";
import type { State, Suggestion } from "@/lib/types";
import { Badge, Button, formatDate, plural } from "./ui";

type Props = {
  state: State;
  update: Update;
  busy: boolean;
  create: () => void;
  confirm: (fileIds: string[]) => void;
  compare: (a: string, b: string) => void;
};

const canRun = (s: Suggestion) =>
  s.action === "verwerfen" ||
  (s.target !== "" &&
    (!s.conflict ||
      (validName(s.conflict.newName) &&
        validName(s.conflict.otherNewName) &&
        s.conflict.newName.toLowerCase() !== s.conflict.otherNewName.toLowerCase())));

export function Suggestions({ state, update, busy, create, confirm, compare }: Props) {
  const selected = state.suggestions.filter((s) => s.selected && canRun(s));
  const clear = (s: Suggestion) => !needsConfirmation({ ...s, rebuild: false });
  const groups = [
    { title: "Braucht deinen Blick", items: state.suggestions.filter((s) => !clear(s)) },
    { title: "Sicher", items: state.suggestions.filter(clear) },
  ];

  return (
    <div>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-3">
        <Button variant="primary" disabled={selected.length === 0} onClick={() => confirm(selected.map((s) => s.fileId))}>
          {selected.length === 0 ? "Auswahl bestätigen" : `${plural(selected.length, "Vorschlag", "Vorschläge")} bestätigen`}
        </Button>
        <Button disabled={busy} onClick={create}>
          {state.structure === "neuaufbau" ? "Struktur neu entwerfen" : "Vorschläge erstellen"}
        </Button>
        {state.mode === "auto" && (
          <span className="text-xs text-soft">Auto gilt für neu erstellte, sichere Vorschläge.</span>
        )}
      </div>

      {state.suggestions.length === 0 && (
        <p className="px-4 py-10 text-center text-sm text-soft">
          {busy ? "Der Agent überlegt …" : "Keine offenen Vorschläge. Erstelle neue oder frag den Agenten im Chat."}
        </p>
      )}

      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title}>
              <h2 className="px-4 pb-1 pt-4 text-sm font-semibold">
                {title} <span className="font-normal text-soft">({items.length})</span>
              </h2>
              <ul className="divide-y divide-line">
                {items.map((s) => (
                  <Row key={s.fileId} state={state} s={s} update={update} confirm={confirm} compare={compare} />
                ))}
              </ul>
            </section>
          ),
      )}
    </div>
  );
}

function Row({ state, s, update, confirm, compare }: { s: Suggestion } & Pick<Props, "state" | "update" | "confirm" | "compare">) {
  const file = fileById(state, s.fileId);
  if (!file) return null;
  const discard = s.action === "verwerfen";
  const other = s.conflict && fileById(state, s.conflict.otherId);
  const folders = targetFolders(state);
  const patch = (change: Partial<Suggestion>) =>
    update((st) => ({
      ...st,
      suggestions: st.suggestions.map((x) => (x.fileId === s.fileId ? { ...x, ...change } : x)),
    }));

  return (
    <li className="flex gap-3 px-4 py-3">
      <input
        type="checkbox"
        className="mt-1 self-start accent-accent"
        aria-label={`${file.name} auswählen`}
        checked={s.selected && canRun(s)}
        disabled={!canRun(s)}
        onChange={(e) => patch({ selected: e.target.checked })}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="break-all font-medium">{file.name}</span>
          {discard ? (
            <Badge tone="warn">Duplikat</Badge>
          ) : (
            s.target !== "" && <Badge tone={s.confidence === "sicher" ? "good" : "warn"}>{s.confidence}</Badge>
          )}
          {s.newFolder && <Badge tone="warn">neuer Ordner</Badge>}
          {s.conflict && <Badge tone="warn">Namenskonflikt</Badge>}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-soft">{file.folder}</span>
          <span aria-hidden>→</span>
          {discard ? (
            <span>Papierkorb der App</span>
          ) : (
            <select
              aria-label={`Zielordner für ${file.name}`}
              className="field"
              value={s.target}
              onChange={(e) => {
                const target = e.target.value;
                update((st) => setTarget(st, s.fileId, target) ?? st);
              }}
            >
              {s.target === "" && <option value="">Ordner wählen …</option>}
              {s.newFolder && <option value={s.target}>{s.target} (neu)</option>}
              {folders.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="mt-1.5 text-sm text-soft">{s.reason}</p>

        {s.conflict && other && (
          <div className="mt-2 rounded-md bg-muted p-3 text-sm">
            <p>Im Zielordner liegt schon eine Datei mit diesem Namen und anderem Inhalt. Beide werden umbenannt:</p>
            {(
              [
                ["newName", `Neue Datei (${formatDate(file.modified)})`],
                ["otherNewName", `Vorhandene Datei (${formatDate(other.modified)})`],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="mt-2 block">
                <span className="text-xs text-soft">{label}</span>
                <input
                  className="field mt-0.5 w-full"
                  value={s.conflict![field]}
                  aria-invalid={!validName(s.conflict![field])}
                  onChange={(e) => patch({ conflict: { ...s.conflict!, [field]: e.target.value } })}
                />
              </label>
            ))}
            <Button variant="quiet" className="mt-2 -ml-3" onClick={() => compare(file.id, other.id)}>
              Versionen vergleichen
            </Button>
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-stretch gap-1">
        <Button disabled={!canRun(s)} onClick={() => confirm([s.fileId])}>
          {discard ? "Verwerfen" : "Bestätigen"}
        </Button>
        <Button
          variant="quiet"
          onClick={() => update((st) => ({ ...st, suggestions: st.suggestions.filter((x) => x.fileId !== s.fileId) }))}
        >
          {discard ? "Behalten" : "Ablehnen"}
        </Button>
      </div>
    </li>
  );
}
