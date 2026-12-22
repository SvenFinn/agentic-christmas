"use client";

import { useState, type ReactNode } from "react";
import { SOURCE_CANDIDATES } from "@/lib/demo-data";
import { excludeFolder, includeFolder, isExcluded, targetFolders } from "@/lib/organizer";
import type { Update } from "@/lib/store";
import type { State, Structure } from "@/lib/types";
import { Button, Icon } from "./ui";

type Props = {
  state: State;
  update: Update;
  busy: boolean;
  learnRules: (onDone: () => void) => void;
  finish: () => void;
};

const STRUCTURES: { value: Structure; title: string; text: string }[] = [
  { value: "beibehalten", title: "Alte Struktur beibehalten", text: "Lose Dateien kommen in die Ordner, die du schon hast." },
  { value: "neuaufbau", title: "Komplett neu aufbauen", text: "Der Agent entwirft neue Ordner. Auch einsortierte Dateien können umziehen, aber erst nach deiner Bestätigung." },
];

export function Setup({ state, update, busy, learnRules, finish }: Props) {
  const [step, setStep] = useState(0);
  const rebuild = state.structure === "neuaufbau";
  const steps = ["Struktur", "Quellordner", "Ausschließen", ...(rebuild ? [] : ["Regeln"])];
  const folders = targetFolders(state);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <ol className="mb-6 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {steps.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className={i === step ? "font-semibold" : "text-soft"}>
            {i + 1}. {name}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <Step title="Wie sollen deine Dateien sortiert werden?">
          <div className="grid gap-3 sm:grid-cols-2">
            {STRUCTURES.map((option) => (
              <label key={option.value} className="cursor-pointer rounded-lg border border-line bg-surface p-4 has-checked:border-accent has-checked:ring-1 has-checked:ring-accent">
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name="structure"
                    className="accent-accent"
                    checked={state.structure === option.value}
                    onChange={() => update((s) => ({ ...s, structure: option.value }))}
                  />
                  {option.title}
                </span>
                <span className="mt-1.5 block text-sm text-soft">{option.text}</span>
              </label>
            ))}
          </div>
        </Step>
      )}

      {step === 1 && (
        <Step title="Wo sammeln sich lose Dateien?">
          <CheckList
            items={SOURCE_CANDIDATES.map((folder) => ({
              folder,
              checked: state.sources.includes(folder),
              hint: `${state.files.filter((f) => f.folder === folder).length} Dateien`,
            }))}
            onChange={(folder, checked) =>
              update((s) => ({ ...s, sources: checked ? [...s.sources, folder] : s.sources.filter((x) => x !== folder) }))
            }
          />
        </Step>
      )}

      {step === 2 && (
        <Step title="Welche Ordner sind tabu?" text="Ausgeschlossene Ordner werden weder gelesen noch verändert. Auch ihre Namen gehen nicht an Groq.">
          <CheckList
            items={state.folders
              .filter((f) => !SOURCE_CANDIDATES.includes(f))
              .map((folder) => {
                const own = state.excluded.includes(folder);
                return { folder, checked: isExcluded(state, folder), disabled: isExcluded(state, folder) && !own };
              })}
            onChange={(folder, checked) =>
              update((s) => (checked ? (excludeFolder(s, folder) ?? s) : includeFolder(s, folder)))
            }
          />
          <p className="mt-4 rounded-md bg-muted p-3 text-sm">
            Mit dem nächsten Schritt gehen Dateinamen, Typ, Datum und Ordnernamen an das Cloud-Modell bei Groq. Dateiinhalte
            nie.
          </p>
        </Step>
      )}

      {step === 3 && (
        <Step title="Stimmen diese Regeln?" text="Aus deinen vorhandenen Ordnern erkannt. Ändere das Ziel oder entferne, was nicht passt.">
          {state.rules.length === 0 && <p className="text-sm text-soft">Keine Regeln. Der Agent richtet sich dann nur nach den Ordnernamen.</p>}
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {state.rules.map((rule, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 p-3 text-sm">
                <span className="min-w-40 flex-1">{rule.pattern}</span>
                <span aria-hidden>→</span>
                <select
                  aria-label={`Zielordner für ${rule.pattern}`}
                  className="field"
                  value={rule.target}
                  onChange={(e) => {
                    const target = e.target.value;
                    update((s) => ({ ...s, rules: s.rules.map((r, j) => (j === i ? { ...r, target } : r)) }));
                  }}
                >
                  {folders.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <Button variant="quiet" aria-label={`Regel ${rule.pattern} entfernen`} onClick={() => update((s) => ({ ...s, rules: s.rules.filter((_, j) => j !== i) }))}>
                  Entfernen
                </Button>
              </li>
            ))}
          </ul>
        </Step>
      )}

      <div className="mt-8 flex flex-wrap justify-between gap-2">
        <Button variant="quiet" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>
          Zurück
        </Button>
        <div className="flex gap-2">
          {step === 2 && !rebuild && (
            <Button disabled={busy} onClick={() => setStep(3)}>
              Ohne Regeln weiter
            </Button>
          )}
          {step < 2 && (
            <Button variant="primary" disabled={step === 1 && state.sources.length === 0} onClick={() => setStep(step + 1)}>
              Weiter
            </Button>
          )}
          {step === 2 && (
            <Button variant="primary" disabled={busy} onClick={() => (rebuild ? finish() : learnRules(() => setStep(3)))}>
              {busy ? "Ordner werden analysiert …" : rebuild ? "Neue Struktur entwerfen" : "Regeln erkennen"}
            </Button>
          )}
          {step === 3 && (
            <Button variant="primary" disabled={busy} onClick={finish}>
              Vorschläge erstellen
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}

function Step({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {text && <p className="mt-1.5 text-soft">{text}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function CheckList({
  items,
  onChange,
}: {
  items: { folder: string; checked: boolean; disabled?: boolean; hint?: string }[];
  onChange: (folder: string, checked: boolean) => void;
}) {
  return (
    <div className="divide-y divide-line rounded-lg border border-line bg-surface">
      {items.map(({ folder, checked, disabled, hint }) => (
        <label key={folder} className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm">
          <input type="checkbox" className="accent-accent" checked={checked} disabled={disabled} onChange={(e) => onChange(folder, e.target.checked)} />
          <Icon name="folder" className="text-accent" />
          <span className="flex-1">{folder}</span>
          {hint && <span className="text-soft">{hint}</span>}
        </label>
      ))}
    </div>
  );
}
