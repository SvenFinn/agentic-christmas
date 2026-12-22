"use client";

import { useState } from "react";
import type { DemoFile, State } from "@/lib/types";
import { isExcluded, isInside } from "@/lib/organizer";
import { Icon } from "./ui";

type Props = {
  state: State;
  filter?: string;
  highlight?: Set<string>;
  /** Nur Ordner zeigen, die hervorgehobene Dateien enthalten. */
  onlyHighlighted?: boolean;
  onToggleExclude?: (folder: string, excluded: boolean) => void;
};

export function FolderTree({ state, filter = "", highlight, onlyHighlighted = false, onToggleExclude }: Props) {
  const [closed, setClosed] = useState<string[]>([]);
  const query = filter.trim().toLowerCase();
  const shown = (f: DemoFile) =>
    !f.trashed &&
    !isExcluded(state, f.folder) &&
    (!query || f.name.toLowerCase().includes(query)) &&
    (!onlyHighlighted || highlight?.has(f.id));
  const files = state.files.filter(shown);
  const narrowed = query !== "" || onlyHighlighted;
  const folders = [...state.folders]
    .sort((a, b) => a.localeCompare(b, "de"))
    .filter((folder) => !narrowed || files.some((f) => isInside(f.folder, folder)))
    .filter((folder) => !closed.some((c) => c !== folder && isInside(folder, c)));

  if (folders.length === 0) return <p className="px-2 py-3 text-sm text-soft">Keine Dateien gefunden.</p>;

  return (
    <ul className="text-sm">
      {folders.map((folder) => {
        const depth = folder.split("/").length - 1;
        const excluded = isExcluded(state, folder);
        const ownLock = state.excluded.includes(folder);
        const inside = files.filter((f) => f.folder === folder).sort((a, b) => a.name.localeCompare(b.name, "de"));
        const isClosed = closed.includes(folder);
        const label = folder.split("/").at(-1);
        return (
          <li key={folder}>
            <div className="group flex items-center gap-1 rounded pr-1 hover:bg-muted" style={{ paddingLeft: depth * 14 }}>
              <button
                type="button"
                aria-expanded={!isClosed}
                className={`flex min-w-0 flex-1 items-center gap-1.5 py-1 pl-1.5 text-left ${excluded ? "text-soft" : "font-medium"}`}
                onClick={() => setClosed(isClosed ? closed.filter((c) => c !== folder) : [...closed, folder])}
              >
                <Icon name={excluded ? "lock" : "folder"} className={excluded ? "" : "text-accent"} />
                <span className="truncate">{label}</span>
                {isClosed && <span className="text-xs text-soft">…</span>}
              </button>
              {onToggleExclude && (!excluded || ownLock) && (
                <button
                  type="button"
                  className="rounded px-1.5 py-0.5 text-xs text-soft opacity-0 hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                  aria-label={excluded ? `${folder} freigeben` : `${folder} ausschließen`}
                  onClick={() => onToggleExclude(folder, !excluded)}
                >
                  {excluded ? "freigeben" : "ausschließen"}
                </button>
              )}
            </div>
            {!isClosed &&
              inside.map((f) => (
                <div
                  key={f.id}
                  title={f.name}
                  className={`flex items-center gap-1.5 rounded py-0.5 pr-1 ${highlight?.has(f.id) ? "bg-accent/12 font-medium" : "text-soft"}`}
                  style={{ paddingLeft: (depth + 1) * 14 + 6 }}
                >
                  <Icon name="file" />
                  <span className="truncate">{f.name}</span>
                </div>
              ))}
          </li>
        );
      })}
    </ul>
  );
}
