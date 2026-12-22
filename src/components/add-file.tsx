"use client";

import { useRef, useState } from "react";
import { addTestFile, targetFolders } from "@/lib/organizer";
import type { Update } from "@/lib/store";
import type { State } from "@/lib/types";
import { Button } from "./ui";

/** Lokales Datum als JJJJ-MM-TT. */
function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

export function AddFile({ state, update }: { state: State; update: Update }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [folder, setFolder] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const structure = targetFolders(state);
  const options = [...state.sources, ...structure];
  const chosen = options.includes(folder) ? folder : (options[0] ?? "");

  function submit() {
    const result = addTestFile(state, { name, folder: chosen, content, modified: today() });
    if (typeof result === "string") {
      setError(result);
      return;
    }
    const loose = state.sources.includes(chosen);
    update(() => result, `„${name.trim()}“ liegt jetzt in ${chosen}.${loose ? " Erstelle neue Vorschläge, um sie einzusortieren." : ""}`);
    setName("");
    setContent("");
    dialog.current?.close();
  }

  return (
    <>
      <Button
        className="w-full"
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
      >
        Testdatei hinzufügen
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="add-file-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-5 text-foreground shadow-xl backdrop:bg-black/50"
      >
        <form
          className="space-y-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>
            <h2 id="add-file-title" className="text-lg font-semibold">
              Testdatei hinzufügen
            </h2>
            <p className="mt-1 text-soft">Die Datei gibt es nur in dieser Demo.</p>
          </div>
          <label className="block">
            <span className="font-medium">Dateiname</span>
            <input
              className="field mt-1 w-full"
              placeholder="z. B. Mietvertrag_2026.pdf"
              required
              maxLength={120}
              value={name}
              aria-invalid={error !== ""}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
          </label>
          <label className="block">
            <span className="font-medium">Ordner</span>
            <select className="field mt-1 w-full" value={chosen} onChange={(e) => setFolder(e.target.value)}>
              <optgroup label="Lose Dateien">
                {state.sources.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </optgroup>
              <optgroup label="Schon einsortiert">
                {structure.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="block">
            <span className="font-medium">Inhalt (optional)</span>
            <textarea className="field mt-1 w-full" rows={3} maxLength={2000} value={content} onChange={(e) => setContent(e.target.value)} />
            <span className="mt-1 block text-soft">
              Geht nicht an Groq. Gleicher Inhalt wie bei einer anderen Datei ergibt ein Duplikat.
            </span>
          </label>
          {error && (
            <p role="alert" className="text-warn">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="quiet" onClick={() => dialog.current?.close()}>
              Abbrechen
            </Button>
            <Button type="submit" variant="primary">
              Hinzufügen
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
