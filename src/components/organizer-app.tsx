"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  acceptSuggestions,
  applyChatAction,
  buildRequest,
  cleanTarget,
  excludeFolder,
  execute,
  executeAuto,
  includeFolder,
  looseFiles,
  undo,
  versionPairs,
} from "@/lib/organizer";
import { createStore } from "@/lib/store";
import type { AgentRequest, AgentResponse, Mode } from "@/lib/types";
import { AddFile } from "./add-file";
import { Chat } from "./chat";
import { FolderTree } from "./folder-tree";
import { Setup } from "./setup";
import { Suggestions } from "./suggestions";
import { Button, plural } from "./ui";
import { History, Preview, Versions } from "./views";

type Kind = AgentRequest["kind"];
type Tab = "vorschlaege" | "vorschau" | "verlauf" | "versionen";

async function callAgent<K extends Kind>(request: AgentRequest): Promise<{ data: AgentResponse[K] } | { error: string }> {
  try {
    const response = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    const body = await response.json();
    return response.ok ? { data: body } : { error: body.error ?? "Unbekannter Fehler." };
  } catch {
    return { error: "Die App erreicht ihren lokalen Server nicht." };
  }
}

export function OrganizerApp() {
  const [store] = useState(createStore);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const { update } = store;
  const [busy, setBusy] = useState<Kind | null>(null);
  const running = useRef(false);
  const [failure, setFailure] = useState<{ error: string; retry: () => void } | null>(null);
  const [tab, setTab] = useState<Tab>("vorschlaege");
  const [filter, setFilter] = useState("");
  const [pair, setPair] = useState<[string, string] | null>(null);

  async function ask<K extends Kind>(kind: K, onData: (data: AgentResponse[K]) => void) {
    if (running.current) return;
    running.current = true;
    setBusy(kind);
    setFailure(null);
    const { epoch } = store.get();
    const result = await callAgent<K>(buildRequest(store.get(), kind));
    running.current = false;
    setBusy(null);
    if (store.get().epoch !== epoch) return; // Demo wurde inzwischen neu gestartet
    if ("error" in result) setFailure({ error: result.error, retry: () => ask(kind, onData) });
    else onData(result.data);
  }

  function createSuggestions() {
    const rebuild = store.get().structure === "neuaufbau";
    if (!rebuild && looseFiles(store.get()).length === 0) {
      update((s) => s, "In den Quellordnern liegen keine losen Dateien mehr.");
      return;
    }
    setTab("vorschlaege");
    ask(rebuild ? "rebuild" : "suggest", ({ suggestions }) => {
      const auto = executeAuto(acceptSuggestions(store.get(), suggestions, rebuild));
      const open = auto.state.suggestions.length;
      update(
        () => auto.state,
        auto.done > 0
          ? `${plural(auto.done, "Datei", "Dateien")} automatisch einsortiert, ${open} warten auf dich.`
          : `${plural(open, "Vorschlag wartet", "Vorschläge warten")} auf deine Bestätigung.`,
      );
    });
  }

  function learnRules(onDone: () => void) {
    ask("rules", ({ rules }) => {
      update((s) => ({
        ...s,
        rules: rules.flatMap((r) => {
          const target = cleanTarget(s, r.target);
          return target && s.folders.includes(target) ? [{ ...r, target }] : [];
        }),
      }));
      onDone();
    });
  }

  function confirm(fileIds: string[]) {
    const before = store.get();
    const result = execute(before, fileIds, "Bestätigt");
    const failed = result.failed.length ? ` ${result.failed.length} nicht möglich: ${result.failed[0].error}` : "";
    // Nach dem Umbau wird wieder in die dann vorhandene Struktur einsortiert.
    const structure = result.done > 0 ? "beibehalten" : before.structure;
    update(() => ({ ...result.state, structure }), `${plural(result.done, "Datei", "Dateien")} erledigt.${failed}`);
  }

  function undoMoves(moveIds: string[]) {
    const result = undo(store.get(), moveIds);
    update(() => result.state, [`${plural(result.done, "Verschiebung", "Verschiebungen")} zurückgenommen.`, ...result.errors].join(" "));
  }

  function send(text: string) {
    update((s) => ({ ...s, chat: [...s.chat, { role: "user", text }] }));
    ask("chat", ({ reply, actions }) => {
      if (reply.trim()) update((s) => ({ ...s, chat: [...s.chat, { role: "assistant", text: reply }] }));
      for (const action of actions) {
        const result = applyChatAction(store.get(), action);
        if (result) update(() => ({ ...result.state, chat: [...result.state.chat, { role: "app", text: result.text }] }));
      }
      if (actions.some((a) => a.type === "vorschlaege_erstellen")) createSuggestions();
    });
  }

  function restart() {
    store.reset();
    setFailure(null);
    setTab("vorschlaege");
    setFilter("");
    setPair(null);
  }

  const setup = state.phase === "setup";
  const tabs: [Tab, string][] = [
    ["vorschlaege", `Vorschläge (${state.suggestions.length})`],
    ["vorschau", "Vorschau"],
    ["verlauf", "Verlauf"],
    ["versionen", `Versionen (${versionPairs(state).length})`],
  ];

  return (
    <div className={`flex flex-1 flex-col ${setup ? "" : "lg:h-dvh lg:flex-none"}`}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2.5">
        <span className="font-semibold">File-Organizer</span>
        <span className="text-sm text-soft">Demo mit erfundenen Dateien, deine Festplatte bleibt unberührt</span>
        <div className="ml-auto flex items-center gap-3">
          {!setup && (
            <fieldset className="flex rounded-md border border-line p-0.5 text-sm">
              <legend className="sr-only">Modus</legend>
              {(
                [
                  ["bestaetigen", "Mit Bestätigung"],
                  ["auto", "Auto"],
                ] as [Mode, string][]
              ).map(([value, label]) => (
                <label key={value} className="cursor-pointer rounded px-2.5 py-1 has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2">
                  <input type="radio" name="mode" className="sr-only" checked={state.mode === value} onChange={() => update((s) => ({ ...s, mode: value }))} />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          <Button variant="quiet" onClick={restart}>
            Neu starten
          </Button>
        </div>
      </header>

      {failure && (
        <div role="alert" className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-warn bg-surface px-4 py-2.5 text-sm shadow-md">
          <p className="flex-1">
            <strong>Groq ist nicht erreichbar.</strong> {failure.error}
          </p>
          <Button onClick={failure.retry}>Erneut versuchen</Button>
        </div>
      )}

      {setup ? (
        <Setup
          key={state.epoch}
          state={state}
          update={update}
          busy={busy !== null}
          learnRules={learnRules}
          finish={() => {
            update((s) => ({ ...s, phase: "main" }));
            createSuggestions();
          }}
        />
      ) : (
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)]">
          <section aria-label="Ordner" className="flex min-h-0 flex-col border-b border-line lg:border-b-0 lg:border-r">
            <div className="space-y-2 border-b border-line p-2.5">
              <input type="search" className="field w-full" aria-label="Dateien nach Namen filtern" placeholder="Dateien filtern" value={filter} onChange={(e) => setFilter(e.target.value)} />
              <AddFile state={state} update={update} />
            </div>
            <div className="max-h-72 min-h-0 flex-1 overflow-y-auto p-2 lg:max-h-none">
              <FolderTree
                state={state}
                filter={filter}
                onToggleExclude={(folder, exclude) =>
                  update((s) => (exclude ? (excludeFolder(s, folder) ?? s) : includeFolder(s, folder)))
                }
              />
            </div>
          </section>

          <section aria-label="Arbeitsbereich" className="flex min-h-0 flex-col bg-surface">
            <nav className="flex overflow-x-auto border-b border-line px-2">
              {tabs.map(([value, label]) => (
                <button key={value} type="button" aria-current={tab === value ? "page" : undefined} onClick={() => setTab(value)} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${tab === value ? "border-accent font-semibold" : "border-transparent text-soft hover:text-foreground"}`}>
                  {label}
                </button>
              ))}
            </nav>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {tab === "vorschlaege" && (
                <Suggestions
                  state={state}
                  update={update}
                  busy={busy !== null}
                  create={createSuggestions}
                  confirm={confirm}
                  compare={(a, b) => {
                    setPair([a, b]);
                    setTab("versionen");
                  }}
                />
              )}
              {tab === "vorschau" && <Preview state={state} />}
              {tab === "verlauf" && <History state={state} undo={undoMoves} />}
              {tab === "versionen" && <Versions state={state} pair={pair} />}
            </div>
          </section>

          <div className="h-96 min-h-0 border-t border-line lg:h-auto lg:border-l lg:border-t-0">
            <Chat messages={state.chat} busy={busy !== null} thinking={busy === "chat"} send={send} />
          </div>
        </main>
      )}

      <Notice key={state.notice?.id} text={state.notice?.text} />
    </div>
  );
}

function Notice({ text }: { text?: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4">
      {text && visible && <p className="rounded-lg bg-foreground px-4 py-2.5 text-sm text-background shadow-lg">{text}</p>}
    </div>
  );
}
