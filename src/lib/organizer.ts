import { SOURCE_CANDIDATES } from "./demo-data";
import type {
  AgentRequest,
  Change,
  ChatAction,
  DemoFile,
  ModelFile,
  Move,
  NameConflict,
  RawSuggestion,
  State,
  Suggestion,
} from "./types";

// ---------- Pfade und Namen ----------

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const INVALID = /[<>:"|?*\\/\u0000-\u001f]/;

export function isInside(path: string, parent: string) {
  return same(path, parent) || path.toLowerCase().startsWith(parent.toLowerCase() + "/");
}

export function isExcluded(state: State, folder: string) {
  return state.excluded.some((e) => isInside(folder, e));
}

const isSource = (state: State, folder: string) =>
  [...SOURCE_CANDIDATES, ...state.sources].some((s) => isInside(folder, s));

/** Ordner, in die einsortiert werden darf. */
export function targetFolders(state: State) {
  return state.folders.filter((f) => !isExcluded(state, f) && !isSource(state, f));
}

/** Bereinigt einen Pfad und übernimmt die Schreibweise vorhandener Ordner. Null, wenn unzulässig. */
export function cleanPath(state: State, raw: string): string | null {
  const parts = raw.split(/[\\/]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > 4) return null;
  if (parts.some((p) => INVALID.test(p) || /\.$/.test(p) || p.length > 60)) return null;
  let path = "";
  for (const part of parts) {
    const next = path ? `${path}/${part}` : part;
    path = state.folders.find((f) => same(f, next)) ?? next;
  }
  return path;
}

export function cleanTarget(state: State, raw: string): string | null {
  const path = cleanPath(state, raw);
  // Der Papierkorb ist kein Ordner. Dorthin kommt eine Datei nur über „Verwerfen“.
  if (!path || isInside(path, "Papierkorb")) return null;
  return !isExcluded(state, path) && !isSource(state, path) ? path : null;
}

export function validName(name: string) {
  return name.trim() !== "" && !INVALID.test(name) && !/[. ]$/.test(name) && name.length <= 120;
}

function splitName(name: string): [base: string, ext: string] {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
}

const visible = (state: State, f: DemoFile) => !f.trashed && !isExcluded(state, f.folder);

export const visibleFiles = (state: State) => state.files.filter((f) => visible(state, f));
export const looseFiles = (state: State) =>
  visibleFiles(state).filter((f) => state.sources.includes(f.folder));
export const fileById = (state: State, id: string) => state.files.find((f) => f.id === id);

// ---------- Vergleichen (rein lokal) ----------

function findDuplicate(state: State, file: DemoFile) {
  if (!state.sources.includes(file.folder)) return undefined;
  return visibleFiles(state).find(
    (f) =>
      f.id !== file.id &&
      f.content === file.content &&
      // Bei zwei losen Dateien bleibt die erste, sonst würden beide verworfen.
      (!state.sources.includes(f.folder) ||
        state.files.indexOf(f) < state.files.indexOf(file)),
  );
}

const slug = (s: string) => s.trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "").slice(0, 40);

function fields(content: string) {
  const result = new Map<string, string>();
  for (const line of content.split("\n")) {
    const m = line.match(/^([^:]{2,30}):\s*(.+)$/);
    if (m && !result.has(m[1])) result.set(m[1], m[2]);
  }
  return result;
}

/** Namenszusatz nach Inhalt, z. B. „Bewerbung_Nordlicht“. Ohne klares Merkmal das Datum. */
export function distinguishingSuffixes(a: DemoFile, b: DemoFile): [string, string] {
  const fa = fields(a.content);
  const fb = fields(b.content);
  for (const key of ["Bewerbung", "Firma", "Empfänger", "Projekt", "Fach", "Version"]) {
    const va = slug(fa.get(key) ?? "");
    const vb = slug(fb.get(key) ?? "");
    if (va && vb && !same(va, vb)) return [`${key}_${va}`, `${key}_${vb}`];
  }
  return a.modified !== b.modified
    ? [a.modified, b.modified]
    : [`${a.modified}_1`, `${b.modified}_2`];
}

function buildConflict(state: State, file: DemoFile, other: DemoFile): NameConflict {
  const taken = new Set(
    state.files
      .filter((f) => !f.trashed && same(f.folder, other.folder) && f.id !== file.id && f.id !== other.id)
      .map((f) => f.name.toLowerCase()),
  );
  const free = (name: string, suffix: string) => {
    const [base, ext] = splitName(name);
    let candidate = `${base}_${suffix}${ext}`;
    for (let n = 2; taken.has(candidate.toLowerCase()); n++) candidate = `${base}_${suffix}_${n}${ext}`;
    taken.add(candidate.toLowerCase());
    return candidate;
  };
  const [sa, sb] = distinguishingSuffixes(file, other);
  return { otherId: other.id, newName: free(file.name, sa), otherNewName: free(other.name, sb) };
}

/** Dateien, die Versionen desselben Dokuments sein könnten. */
export function versionPairs(state: State): [older: DemoFile, newer: DemoFile][] {
  const key = (name: string) =>
    name
      .toLowerCase()
      .replace(/[\s_-]*(\(\d+\)|\bv\d+\b|(?<![a-z])(final|entwurf|kopie|neu|alt)(?![a-z])|\d{4}-\d{2}-\d{2})/g, "");
  const files = visibleFiles(state);
  const pairs: [DemoFile, DemoFile][] = [];
  files.forEach((a, i) => {
    for (const b of files.slice(i + 1)) {
      if (key(a.name) === key(b.name) && a.content !== b.content) {
        pairs.push(a.modified <= b.modified ? [a, b] : [b, a]);
      }
    }
  });
  return pairs;
}

export type DiffLine = { kind: "gleich" | "alt" | "neu"; text: string };

export function diffLines(older: string, newer: string): DiffLine[] {
  const a = older.split("\n");
  const b = newer.split("\n");
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ kind: "gleich", text: a[i++] });
      j++;
    } else if (i < a.length && (j >= b.length || lcs[i + 1][j] >= lcs[i][j + 1])) {
      out.push({ kind: "alt", text: a[i++] });
    } else {
      out.push({ kind: "neu", text: b[j++] });
    }
  }
  return out;
}

// ---------- Vorschläge ----------

/** Alles außer sicheren Vorschlägen in vorhandene Ordner wartet auch im Auto-Modus. */
export function needsConfirmation(s: Suggestion) {
  return (
    s.rebuild ||
    s.newFolder ||
    s.action === "verwerfen" ||
    s.confidence === "unsicher" ||
    s.target === "" ||
    s.conflict !== undefined
  );
}

/** Gleicht offene Vorschläge mit dem aktuellen Dateistand ab. Nach jeder Änderung aufrufen. */
export function refresh(state: State): State {
  const suggestions = state.suggestions.flatMap((s): Suggestion[] => {
    const file = fileById(state, s.fileId);
    if (!file || !visible(state, file)) return [];
    if (s.action === "verwerfen") {
      const other = s.duplicateOf ? fileById(state, s.duplicateOf) : undefined;
      return other && visible(state, other) && other.content === file.content ? [s] : [];
    }
    if (s.target === "") return [s];
    const target = cleanTarget(state, s.target);
    if (!target) {
      return [{ ...s, target: "", selected: false, newFolder: false, conflict: undefined }];
    }
    if (same(target, file.folder)) return [];
    const other = state.files.find(
      (f) => f.id !== file.id && !f.trashed && same(f.folder, target) && same(f.name, file.name),
    );
    const conflict = !other
      ? undefined
      : s.conflict?.otherId === other.id && same(s.target, target)
        ? s.conflict
        : buildConflict(state, file, other);
    return [
      {
        ...s,
        target,
        conflict,
        selected: s.selected && !(conflict && !s.conflict),
        newFolder: !state.folders.includes(target),
      },
    ];
  });
  return { ...state, suggestions };
}

export function acceptSuggestions(state: State, raw: RawSuggestion[], rebuild: boolean): State {
  const scope = rebuild ? visibleFiles(state) : looseFiles(state);
  const suggestions = scope.map((file): Suggestion => {
    const base = { fileId: file.id, selected: false, rebuild, newFolder: false };
    const duplicate = findDuplicate(state, file);
    if (duplicate) {
      return {
        ...base,
        action: "verwerfen",
        target: "",
        reason: `Inhalt ist identisch mit „${duplicate.name}“ in ${duplicate.folder}.`,
        confidence: "unsicher",
        duplicateOf: duplicate.id,
      };
    }
    const match = raw.find((r) => r.fileId === file.id);
    const target = match ? cleanTarget(state, match.target) : null;
    if (!match || !target) {
      return {
        ...base,
        action: "verschieben",
        target: "",
        reason: "Kein gültiger Vorschlag vom Modell. Bitte selbst einen Ordner wählen.",
        confidence: "unsicher",
      };
    }
    return { ...base, action: "verschieben", target, reason: match.reason, confidence: match.confidence };
  });
  const next = refresh({ ...state, suggestions });
  return {
    ...next,
    suggestions: next.suggestions.map((s) => ({
      ...s,
      selected:
        s.action === "verschieben" && s.target !== "" && s.confidence === "sicher" && !s.conflict &&
        (rebuild || !s.newFolder),
    })),
  };
}

export function setTarget(state: State, fileId: string, raw: string, reason = "Von dir gewählt."): State | null {
  const file = fileById(state, fileId);
  const target = cleanTarget(state, raw);
  if (!file || !target || !visible(state, file)) return null;
  const old = state.suggestions.find((s) => s.fileId === fileId);
  if (!old && !state.sources.includes(file.folder)) return null;
  const next: Suggestion = {
    fileId,
    action: "verschieben",
    target,
    reason,
    confidence: "sicher",
    selected: true,
    rebuild: old?.rebuild ?? false,
    newFolder: false,
  };
  return refresh({
    ...state,
    suggestions: old
      ? state.suggestions.map((s) => (s === old ? next : s))
      : [...state.suggestions, next],
  });
}

// ---------- Verschieben ----------

const place = ({ folder, name, trashed }: DemoFile) => ({ folder, name, trashed });

function applyChanges(files: DemoFile[], changes: Change[], side: "before" | "after") {
  return files.map((f) => {
    const change = changes.find((c) => c.fileId === f.id);
    return change ? { ...f, ...change[side] } : f;
  });
}

/** Prüft, ob die geänderten Dateien am neuen Platz mit einer anderen Datei kollidieren. */
function collides(files: DemoFile[], changes: Change[]) {
  return files.some(
    (f) =>
      !f.trashed &&
      changes.some((c) => c.fileId === f.id) &&
      files.some((o) => o.id !== f.id && !o.trashed && same(o.folder, f.folder) && same(o.name, f.name)),
  );
}

function withFolder(folders: string[], path: string) {
  const parts = path.split("/");
  const missing = parts.map((_, i) => parts.slice(0, i + 1).join("/")).filter((p) => !folders.includes(p));
  return { folders: [...folders, ...missing], missing };
}

function executeOne(state: State, s: Suggestion): { state: State; changes: Change[] } | string {
  const file = fileById(state, s.fileId);
  if (!file || !visible(state, file)) return "Datei ist nicht mehr verfügbar.";
  let changes: Change[];
  let next = state;

  if (s.action === "verwerfen") {
    const other = s.duplicateOf ? fileById(state, s.duplicateOf) : undefined;
    if (!other || !visible(state, other) || other.content !== file.content)
      return "Es gibt kein identisches Gegenstück mehr.";
    changes = [{ fileId: file.id, before: place(file), after: { ...place(file), trashed: true } }];
  } else {
    const target = cleanTarget(state, s.target);
    if (!target) return "Kein gültiger Zielordner.";
    changes = [
      {
        fileId: file.id,
        before: place(file),
        after: { folder: target, name: s.conflict?.newName ?? file.name, trashed: false },
      },
    ];
    if (s.conflict) {
      const other = fileById(state, s.conflict.otherId);
      if (!other || other.trashed || !same(other.folder, target)) return "Der Namenskonflikt hat sich geändert.";
      if (!validName(s.conflict.newName) || !validName(s.conflict.otherNewName)) return "Ungültiger Dateiname.";
      changes.push({
        fileId: other.id,
        before: place(other),
        after: { ...place(other), name: s.conflict.otherNewName },
      });
    }
    const { folders, missing } = withFolder(state.folders, target);
    next = { ...state, folders, createdFolders: [...state.createdFolders, ...missing] };
  }

  const files = applyChanges(state.files, changes, "after");
  if (collides(files, changes)) return "Namenskonflikt im Zielordner.";
  return { state: { ...next, files }, changes };
}

export type ExecuteResult = { state: State; done: number; failed: { fileId: string; error: string }[] };

/** Führt Vorschläge als einen Durchgang aus. Was nicht geht, bleibt als offener Vorschlag stehen. */
export function execute(state: State, fileIds: string[], label: string): ExecuteResult {
  let next = state;
  const moves: Move[] = [];
  const failed: ExecuteResult["failed"] = [];
  for (const s of state.suggestions.filter((x) => fileIds.includes(x.fileId))) {
    const result = executeOne(next, s);
    if (typeof result === "string") {
      failed.push({ fileId: s.fileId, error: result });
      continue;
    }
    const counter = next.counter + 1;
    next = {
      ...result.state,
      counter,
      suggestions: next.suggestions.filter((x) => x.fileId !== s.fileId),
    };
    moves.push({ id: `m${counter}`, changes: result.changes, undone: false });
  }
  if (moves.length > 0) {
    const counter = next.counter + 1;
    next = { ...next, counter, history: [...next.history, { id: `r${counter}`, label, moves }] };
  }
  return { state: refresh(next), done: moves.length, failed };
}

export function executeAuto(state: State): ExecuteResult {
  if (state.mode !== "auto") return { state, done: 0, failed: [] };
  const ids = state.suggestions.filter((s) => !needsConfirmation(s)).map((s) => s.fileId);
  return execute(state, ids, "Auto-Modus");
}

export function undo(state: State, moveIds: string[]): { state: State; done: number; errors: string[] } {
  let next = state;
  let done = 0;
  const errors: string[] = [];
  const moves = state.history
    .flatMap((r) => r.moves)
    .filter((m) => moveIds.includes(m.id) && !m.undone)
    .reverse();
  for (const move of moves) {
    const name = move.changes[0].before.name;
    if (move.changes.some((c) => isExcluded(next, c.before.folder) || isExcluded(next, c.after.folder))) {
      errors.push(`„${name}“: Ein beteiligter Ordner ist ausgeschlossen.`);
      continue;
    }
    const untouched = move.changes.every((c) => {
      const f = fileById(next, c.fileId);
      return f && f.folder === c.after.folder && f.name === c.after.name && f.trashed === c.after.trashed;
    });
    const files = applyChanges(next.files, move.changes, "before");
    if (!untouched || collides(files, move.changes)) {
      errors.push(`„${name}“: Nimm zuerst die spätere Änderung an dieser Datei zurück.`);
      continue;
    }
    // Von der App angelegte Ordner verschwinden wieder, sobald sie leer sind.
    const obsolete = next.createdFolders.filter(
      (folder) =>
        move.changes.some((c) => isInside(c.after.folder, folder)) &&
        !files.some((f) => isInside(f.folder, folder)),
    );
    next = {
      ...next,
      files,
      folders: next.folders.filter((f) => !obsolete.includes(f)),
      createdFolders: next.createdFolders.filter((f) => !obsolete.includes(f)),
      history: next.history.map((r) => ({
        ...r,
        moves: r.moves.map((m) => (m.id === move.id ? { ...m, undone: true } : m)),
      })),
    };
    done++;
  }
  return { state: refresh(next), done, errors };
}

// ---------- Ordner ----------

export function createFolder(state: State, raw: string): State | null {
  const path = cleanTarget(state, raw);
  if (!path) return null;
  return refresh({ ...state, folders: withFolder(state.folders, path).folders });
}

export function excludeFolder(state: State, raw: string): State | null {
  const path = cleanPath(state, raw);
  if (!path || !state.folders.includes(path) || isExcluded(state, path)) return null;
  const next = { ...state, excluded: [...state.excluded.filter((e) => !isInside(e, path)), path] };
  return refresh({
    ...next,
    sources: next.sources.filter((s) => !isExcluded(next, s)),
    rules: next.rules.filter((r) => !isExcluded(next, r.target)),
    // Vorschläge in den gesperrten Ordner fallen weg, ihre Begründung nennt ihn.
    suggestions: next.suggestions.filter((s) => !isExcluded(next, s.target)),
    chatContextFrom: next.chat.length,
  });
}

export function includeFolder(state: State, path: string): State {
  return refresh({ ...state, excluded: state.excluded.filter((e) => e !== path) });
}

// ---------- Testdateien für die Demo ----------

/** Legt eine erfundene Datei an. Gibt bei ungültigen Angaben eine Fehlermeldung zurück. */
export function addTestFile(
  state: State,
  input: { name: string; folder: string; content: string; modified: string },
): State | string {
  const name = input.name.trim();
  if (!validName(name)) return "Dieser Dateiname ist nicht erlaubt.";
  if (!state.folders.includes(input.folder) || isExcluded(state, input.folder))
    return "Diesen Ordner gibt es nicht oder er ist ausgeschlossen.";
  if (state.files.some((f) => !f.trashed && same(f.folder, input.folder) && same(f.name, name)))
    return "In diesem Ordner gibt es schon eine Datei mit diesem Namen.";
  const counter = state.counter + 1;
  const file: DemoFile = {
    id: `t${counter}`,
    name,
    folder: input.folder,
    modified: input.modified,
    // Ohne eigenen Inhalt wären zwei leere Testdateien Duplikate.
    content: input.content.trim() || `[Testdatei ${counter}]`,
    trashed: false,
  };
  return refresh({ ...state, counter, files: [...state.files, file] });
}

// ---------- Chat-Aktionen ----------

/** Führt nur erlaubte Aktionen aus. Verschieben gehört bewusst nicht dazu. */
export function applyChatAction(state: State, action: ChatAction): { state: State; text: string } | null {
  switch (action.type) {
    case "vorschlaege_erstellen":
      return null; // braucht eine eigene Anfrage, erledigt die Oberfläche
    case "ziel_aendern": {
      const file = fileById(state, action.fileId);
      const current = state.suggestions.find((s) => s.fileId === action.fileId)?.target;
      if (current && current === cleanTarget(state, action.folder)) return null; // nichts zu ändern
      const next = setTarget(state, action.fileId, action.folder, "Im Chat geändert.");
      if (!next || !file) return { state, text: "Nicht ausgeführt: Datei oder Zielordner ist nicht zulässig." };
      return {
        state: next,
        text: `Vorschlag geändert: „${file.name}“ → ${cleanTarget(state, action.folder)}. Noch nicht verschoben.`,
      };
    }
    case "ordner_anlegen": {
      const next = createFolder(state, action.folder);
      return next
        ? { state: next, text: `Ordner angelegt: ${cleanTarget(state, action.folder)}` }
        : { state, text: "Nicht ausgeführt: Dieser Ordner kann nicht angelegt werden." };
    }
    case "ordner_ausschliessen": {
      const next = excludeFolder(state, action.folder);
      return next
        ? { state: next, text: `Ordner ausgeschlossen: ${cleanPath(state, action.folder)}` }
        : { state, text: "Nicht ausgeführt: Diesen Ordner gibt es nicht oder er ist schon ausgeschlossen." };
    }
    case "rueckgaengig": {
      const open = state.history.flatMap((r) => r.moves).filter((m) => !m.undone);
      const lastRun = state.history.findLast((r) => r.moves.some((m) => !m.undone));
      const ids = action.fileId
        ? open.filter((m) => m.changes[0].fileId === action.fileId).slice(-1).map((m) => m.id)
        : (lastRun?.moves.map((m) => m.id) ?? []);
      const result = undo(state, ids);
      if (result.done === 0)
        return { state, text: result.errors[0] ?? "Es gibt nichts zum Zurücknehmen." };
      return {
        state: result.state,
        text: [`${result.done === 1 ? "Eine Verschiebung" : `${result.done} Verschiebungen`} zurückgenommen.`, ...result.errors].join(" "),
      };
    }
  }
}

// ---------- Was an Groq geht ----------

/** Ältere Begründungen können einen Ordner nennen, der inzwischen ausgeschlossen ist. */
const mentions = (text: string, folder: string) =>
  text.toLowerCase().includes(folder.split("/").at(-1)!.toLowerCase());

const toModelFile = (f: DemoFile): ModelFile => ({
  id: f.id,
  name: f.name,
  type: splitName(f.name)[1].slice(1).toLowerCase() || "unbekannt",
  modified: f.modified,
  folder: f.folder,
});

export function buildRequest(state: State, kind: AgentRequest["kind"]): AgentRequest {
  const folders = targetFolders(state);
  // Duplikate erkennt die App selbst, sie müssen nicht zum Modell.
  const unique = (files: DemoFile[]) => files.filter((f) => !findDuplicate(state, f)).map(toModelFile);
  switch (kind) {
    case "rules":
      return { kind, folders, files: visibleFiles(state).filter((f) => folders.includes(f.folder)).map(toModelFile) };
    case "suggest":
      return { kind, folders, files: unique(looseFiles(state)), rules: state.rules };
    case "rebuild":
      return { kind, folders, files: unique(visibleFiles(state)) };
    case "chat": {
      const open = new Set(state.suggestions.map((s) => s.fileId));
      return {
        kind,
        folders,
        files: visibleFiles(state)
          .filter((f) => open.has(f.id) || state.sources.includes(f.folder) ||
            state.history.some((r) => r.moves.some((m) => !m.undone && m.changes[0].fileId === f.id)))
          .map(toModelFile),
        suggestions: state.suggestions.map(({ fileId, target, reason, action }) => ({
          fileId,
          target: action === "verwerfen" ? "Papierkorb" : target,
          reason: state.excluded.some((e) => mentions(reason, e)) ? "" : reason,
        })),
        moves: state.history
          .flatMap((r) => r.moves)
          .filter((m) => !m.undone && m.changes.every((c) => !isExcluded(state, c.before.folder) && !isExcluded(state, c.after.folder)))
          .slice(-30)
          .map(({ changes: [c] }) => ({
            file: c.after.name,
            from: c.before.folder,
            to: c.after.trashed ? "Papierkorb" : c.after.folder,
          })),
        messages: state.chat
          .slice(state.chatContextFrom)
          .flatMap((m) => (m.role === "app" ? [] : [{ role: m.role, text: m.text }]))
          .slice(-8),
      };
    }
  }
}
