export type DemoFile = {
  id: string;
  name: string;
  folder: string;
  modified: string;
  /** Bleibt immer in der App. Wird nie an Groq gesendet. */
  content: string;
  trashed: boolean;
};

export type Confidence = "sicher" | "unsicher";
export type Mode = "bestaetigen" | "auto";
export type Structure = "beibehalten" | "neuaufbau";

export type Rule = { pattern: string; target: string };

export type NameConflict = {
  otherId: string;
  /** Neuer Name der einzusortierenden Datei. */
  newName: string;
  /** Neuer Name der Datei, die schon im Zielordner liegt. */
  otherNewName: string;
};

export type Suggestion = {
  fileId: string;
  action: "verschieben" | "verwerfen";
  /** Leer, wenn es keinen gültigen Vorschlag gibt und der Nutzer wählen muss. */
  target: string;
  reason: string;
  confidence: Confidence;
  selected: boolean;
  /** Teil eines Neuaufbaus: braucht immer eine Bestätigung. */
  rebuild: boolean;
  newFolder: boolean;
  duplicateOf?: string;
  conflict?: NameConflict;
};

type Place = Pick<DemoFile, "folder" | "name" | "trashed">;
export type Change = { fileId: string; before: Place; after: Place };
export type Move = { id: string; changes: Change[]; undone: boolean };
export type Run = { id: string; label: string; moves: Move[] };

export type ChatMessage = { role: "user" | "assistant" | "app"; text: string };

export type ChatAction = {
  type:
    | "vorschlaege_erstellen"
    | "ziel_aendern"
    | "ordner_anlegen"
    | "ordner_ausschliessen"
    | "rueckgaengig";
  fileId: string;
  folder: string;
};

export type State = {
  epoch: number;
  phase: "setup" | "main";
  structure: Structure;
  mode: Mode;
  files: DemoFile[];
  folders: string[];
  /** Von der App bei Verschiebungen angelegte Ordner. Undo räumt sie wieder weg, wenn sie leer sind. */
  createdFolders: string[];
  sources: string[];
  excluded: string[];
  rules: Rule[];
  suggestions: Suggestion[];
  history: Run[];
  chat: ChatMessage[];
  /** Ab dieser Stelle darf der Chatverlauf an Groq gehen. Rückt beim Ausschließen eines Ordners vor. */
  chatContextFrom: number;
  notice: { id: number; text: string } | null;
  counter: number;
};

/** Was Groq über eine Datei erfahren darf. Bewusst ohne Inhalt. */
export type ModelFile = {
  id: string;
  name: string;
  type: string;
  modified: string;
  folder: string;
};

export type RawSuggestion = {
  fileId: string;
  target: string;
  reason: string;
  confidence: Confidence;
};

export type AgentRequest =
  | { kind: "rules"; files: ModelFile[]; folders: string[] }
  | { kind: "suggest"; files: ModelFile[]; folders: string[]; rules: Rule[] }
  | { kind: "rebuild"; files: ModelFile[]; folders: string[] }
  | {
      kind: "chat";
      files: ModelFile[];
      folders: string[];
      suggestions: { fileId: string; target: string; reason: string }[];
      moves: { file: string; from: string; to: string }[];
      messages: { role: "user" | "assistant"; text: string }[];
    };

export type AgentResponse = {
  rules: { rules: Rule[] };
  suggest: { suggestions: RawSuggestion[] };
  rebuild: { suggestions: RawSuggestion[] };
  chat: { reply: string; actions: ChatAction[] };
};
