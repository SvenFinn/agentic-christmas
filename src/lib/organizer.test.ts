import { describe, expect, test } from "bun:test";
import { parseRequest, parseResponse } from "./agent";
import { initialState } from "./demo-data";
import {
  acceptSuggestions, addTestFile, applyChatAction, buildRequest, diffLines, excludeFolder, execute, executeAuto,
  fileById, looseFiles, needsConfirmation, setTarget, undo, versionPairs,
} from "./organizer";
import type { RawSuggestion, State } from "./types";

const id = (s: State, name: string, folder = "Downloads") =>
  s.files.find((f) => f.name === name && f.folder === folder)!.id;
const raw = (fileId: string, target: string, confidence: RawSuggestion["confidence"] = "sicher") => ({
  fileId, target, reason: "Test", confidence,
});
const s0 = initialState();
const VL = id(s0, "Analysis_VL07_Folien.pdf");
const CV = id(s0, "Lebenslauf.pdf");
const OLD_CV = id(s0, "Lebenslauf.pdf", "Bewerbungen");
const DUP = id(s0, "Analysis_Skript (1).pdf");
const BIKE = id(s0, "Fahrradpass_Rahmennummer.pdf");
const SCAN = id(s0, "scan_0093.pdf");
const RAW = [
  raw(VL, "uni/analysis"), raw(CV, "Bewerbungen"), raw(BIKE, "Fahrrad"), raw(SCAN, "Finanzen", "unsicher"),
];
const get = (s: State, fileId: string) => s.suggestions.find((x) => x.fileId === fileId)!;
const allMoves = (s: State) => s.history.flatMap((r) => r.moves.map((m) => m.id));

describe("Vorschläge", () => {
  const s = acceptSuggestions(s0, RAW, false);
  test("nutzt die Schreibweise vorhandener Ordner", () => expect(get(s, VL).target).toBe("Uni/Analysis"));
  test("verschiebt beim Vorschlagen nichts", () => expect(s.files).toEqual(s0.files));
  test("jede lose Datei bekommt einen Eintrag", () =>
    expect(s.suggestions.length).toBe(looseFiles(s0).length));
  test("Namenskonflikt benennt beide nach Inhalt um", () =>
    expect(get(s, CV).conflict).toEqual({
      otherId: OLD_CV,
      newName: "Lebenslauf_Bewerbung_Nordlicht_Software.pdf",
      otherNewName: "Lebenslauf_Bewerbung_Stadtbibliothek.pdf",
    }));
  test("nur das echte Duplikat wird zum Verwerfen vorgeschlagen", () => {
    const all = acceptSuggestions({ ...s0, sources: ["Downloads", "Desktop", "Reste-Ordner"] }, RAW, false);
    expect(all.suggestions.filter((x) => x.action === "verwerfen").map((x) => x.fileId)).toEqual([DUP]);
  });
  test("unzulässige Ziele werden abgelehnt", () => {
    for (const t of ["Privat/Arzt", "privat/arzt/x", "Downloads", "Downloads/x", "../x", "a:b", "Papierkorb", "papierkorb/x", ""])
      expect(get(acceptSuggestions(s0, [raw(VL, t)], false), VL).target).toBe("");
  });
});

describe("Modi", () => {
  test("Bestätigungsmodus verschiebt nie von selbst", () =>
    expect(executeAuto(acceptSuggestions(s0, RAW, false)).done).toBe(0));
  test("Auto verschiebt nur sichere, konfliktfreie Vorschläge", () => {
    const r = executeAuto(acceptSuggestions({ ...s0, mode: "auto" }, RAW, false));
    expect(r.done).toBe(1);
    expect(fileById(r.state, VL)!.folder).toBe("Uni/Analysis");
    for (const f of [CV, DUP, BIKE, SCAN]) expect(fileById(r.state, f)!.folder).toBe("Downloads");
    expect(fileById(r.state, DUP)!.trashed).toBe(false);
  });
  test("Neuaufbau wartet auch im Auto-Modus", () => {
    const s = acceptSuggestions({ ...s0, mode: "auto" }, RAW, true);
    expect(s.suggestions.every(needsConfirmation)).toBe(true);
    expect(executeAuto(s).done).toBe(0);
  });
});

describe("Ausführen und Undo", () => {
  const s = acceptSuggestions(s0, RAW, false);
  const run = execute(s, [VL, CV, DUP, BIKE], "Test");
  test("führt alles aus", () => {
    expect(run.done).toBe(4);
    expect(run.failed).toEqual([]);
    expect(run.state.folders).toContain("Fahrrad");
    expect(fileById(run.state, DUP)!.trashed).toBe(true);
    expect(run.state.files.length).toBe(s0.files.length);
  });
  test("ganzer Durchgang lässt sich vollständig zurücknehmen", () => {
    const u = undo(run.state, allMoves(run.state));
    expect(u.errors).toEqual([]);
    expect(u.state.files).toEqual(s0.files);
    expect(u.state.folders).toEqual(s0.folders);
  });
  test("zweimal Undo ändert nichts", () => {
    const u = undo(run.state, allMoves(run.state));
    expect(undo(u.state, allMoves(run.state)).done).toBe(0);
  });
  test("Undo rührt ausgeschlossene Ordner nicht an", () => {
    const ex = excludeFolder(run.state, "Bewerbungen")!;
    const u = undo(ex, allMoves(ex));
    expect(u.errors.length).toBe(1);
    expect(fileById(u.state, CV)!.folder).toBe("Bewerbungen");
  });
  test("zwei gleichnamige Dateien überschreiben sich nie", () => {
    const files = s0.files.map((f) => (f.id === SCAN ? { ...f, name: "Analysis_VL07_Folien.pdf" } : f));
    const t = acceptSuggestions({ ...s0, files }, [raw(VL, "Fotos"), raw(SCAN, "Fotos")], false);
    const r = execute(t, [VL, SCAN], "Test");
    expect(r.done).toBe(1);
    expect(r.failed.length).toBe(1);
    expect(get(r.state, SCAN).conflict).toBeDefined();
  });
});

describe("Datenschutz", () => {
  test("Anfragen enthalten weder Inhalte noch ausgeschlossene Ordner", () => {
    const s = acceptSuggestions(s0, RAW, false);
    for (const kind of ["rules", "suggest", "rebuild", "chat"] as const) {
      const json = JSON.stringify(buildRequest(s, kind));
      expect(json).not.toContain("Arzt");
      expect(json).not.toContain("Befund");
      expect(json).not.toContain("content");
      expect(json).not.toContain("Alex Beispiel");
    }
  });
  test("nach dem Ausschließen verschwindet der Ordner aus Regeln, Vorschlägen und Chatverlauf", () => {
    const s = acceptSuggestions(
      { ...s0, rules: [{ pattern: "x", target: "Bewerbungen" }], chat: [{ role: "user", text: "Bewerbungen sperren" }] },
      RAW, false,
    );
    const json = JSON.stringify(buildRequest(excludeFolder(s, "Bewerbungen")!, "chat"));
    expect(json).not.toContain("Bewerbungen");
    expect(excludeFolder(s, "Bewerbungen")!.rules).toEqual([]);
  });
  test("der Server verwirft unbekannte Felder", () => {
    const r = parseRequest({ kind: "suggest", files: [{ id: "1", name: "a", content: "geheim" }], folders: [], rules: [] });
    expect(JSON.stringify(r)).not.toContain("geheim");
    expect(parseRequest({ kind: "x" })).toBeNull();
  });
});

describe("Testdateien", () => {
  const input = { name: "Mietvertrag.pdf", folder: "Downloads", content: "", modified: "2026-12-22" };
  const add = (s: State, change = {}) => addTestFile(s, { ...input, ...change });
  test("neue Dateien sind lose, eindeutig und gehen ohne Inhalt an Groq", () => {
    const s = add(add(s0) as State, { name: "Zweite.pdf", content: "" }) as State;
    const added = s.files.slice(-2);
    expect(new Set(s.files.map((f) => f.id)).size).toBe(s.files.length);
    expect(added[0].content).not.toBe(added[1].content);
    expect(looseFiles(s).length).toBe(looseFiles(s0).length + 2);
    const json = JSON.stringify(buildRequest(add(s0, { content: "streng geheim" }) as State, "suggest"));
    expect(json).toContain("Mietvertrag.pdf");
    expect(json).not.toContain("streng geheim");
  });
  test("gleicher Inhalt ergibt ein Duplikat", () => {
    const s = add(s0, { content: "Vorlesung 6" }) as State;
    expect(get(acceptSuggestions(s, [], false), s.files.at(-1)!.id).action).toBe("verwerfen");
  });
  test("ungültige Angaben werden abgelehnt", () => {
    for (const change of [{ name: " " }, { name: "a/b.pdf" }, { name: "lebenslauf.pdf" }, { folder: "Privat/Arzt" }, { folder: "Gibt es nicht" }])
      expect(typeof add(s0, change)).toBe("string");
  });
});

describe("Chat und Vergleich", () => {
  test("Chat ändert nur den Vorschlag, verschiebt aber nicht", () => {
    const r = applyChatAction(s0, { type: "ziel_aendern", fileId: SCAN, folder: "Finanzen" })!;
    expect(get(r.state, SCAN).target).toBe("Finanzen");
    expect(r.state.files).toEqual(s0.files);
  });
  test("Chat kann keine bereits einsortierte oder gesperrte Datei anfassen", () => {
    expect(setTarget(s0, OLD_CV, "Finanzen")).toBeNull();
    expect(applyChatAction(s0, { type: "ziel_aendern", fileId: SCAN, folder: "Privat/Arzt" })!.state).toBe(s0);
  });
  test("Chat kann ein Duplikat nicht am Klick vorbei in den Papierkorb legen", () => {
    const s = acceptSuggestions(s0, RAW, false);
    expect(applyChatAction(s, { type: "ziel_aendern", fileId: DUP, folder: "Papierkorb" })!.state).toBe(s);
    expect(applyChatAction(s, { type: "ziel_aendern", fileId: VL, folder: "Uni/Analysis" })).toBeNull();
  });
  test("unbekannte Aktionen fallen weg", () =>
    expect(parseResponse("chat", '{"reply":"ok","actions":[{"type":"loeschen","fileId":"d1","folder":""}]}')).toEqual({
      reply: "ok", actions: [],
    }));
  test("erkennt genau die vorbereiteten Versionspaare", () =>
    expect(versionPairs(s0).map((p) => p.map((f) => f.name))).toEqual([
      ["Lebenslauf.pdf", "Lebenslauf.pdf"], ["Hausarbeit_Entwurf.docx", "Hausarbeit_final.docx"],
    ]));
  test("Zeilenvergleich", () =>
    expect(diffLines("a\nb\nc", "a\nx\nc").map((l) => l.kind)).toEqual(["gleich", "alt", "neu", "gleich"]));
});
