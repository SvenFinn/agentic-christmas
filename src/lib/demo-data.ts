import type { DemoFile, State } from "./types";

/** Ordner, in denen sich lose Dateien sammeln. Sie sind nie Zielordner. */
export const SOURCE_CANDIDATES = ["Downloads", "Desktop", "Reste-Ordner"];

const FOLDERS = [
  ...SOURCE_CANDIDATES,
  "Arbeit",
  "Arbeit/Verträge",
  "Bewerbungen",
  "Finanzen",
  "Finanzen/Bank",
  "Finanzen/Rechnungen",
  "Fotos",
  "Fotos/2026",
  "Musik",
  "Musik/Noten",
  "Privat",
  "Privat/Arzt",
  "Projekte",
  "Projekte/Portfolio",
  "Software",
  "Uni",
  "Uni/Analysis",
  "Uni/Programmieren",
  "Uni/Statistik",
];

const SKRIPT = "Analysis I\nKapitel 1: Folgen\nKapitel 2: Reihen\nKapitel 3: Stetigkeit";

// Alle Personen, Firmen und Inhalte sind erfunden.
const ENTRIES: [folder: string, name: string, modified: string, content: string][] = [
  ["Downloads", "Analysis_VL07_Folien.pdf", "2026-12-01", "Vorlesung 7: Differenzierbarkeit"],
  ["Downloads", "Statistik_Uebungsblatt_04.pdf", "2026-11-24", "Übungsblatt 4: Verteilungen"],
  ["Downloads", "prog_aufgabe5_loesung.py", "2026-12-04", "print('Aufgabe 5')"],
  ["Downloads", "Rechnung_Buchhandel_2026-11.pdf", "2026-11-18", "Rechnung über 42,90 EUR"],
  [
    "Downloads",
    "Lebenslauf.pdf",
    "2026-11-12",
    "Lebenslauf\nName: Alex Beispiel\nBewerbung: Nordlicht Software\nStudium: Informatik, 5. Semester\nErfahrung: Tutor für Programmieren\nErfahrung: Portfolio-Webseite",
  ],
  ["Downloads", "Anschreiben_Nordlicht_Werkstudent.docx", "2026-11-12", "Anschreiben an Nordlicht Software"],
  ["Downloads", "IMG_4821.jpg", "2026-08-14", "[Foto: Strand]"],
  ["Downloads", "IMG_4822.jpg", "2026-08-14", "[Foto: Hafen]"],
  ["Downloads", "Notenprogramm-Setup-4.2.exe", "2026-10-02", "[Installationsdatei Notenprogramm 4.2]"],
  ["Downloads", "Kontoauszug_Oktober_2026.pdf", "2026-11-02", "Kontoauszug Oktober"],
  ["Downloads", "Analysis_Skript (1).pdf", "2026-10-20", SKRIPT],
  ["Downloads", "Fahrradpass_Rahmennummer.pdf", "2026-05-09", "Fahrradpass"],
  ["Downloads", "Clair_de_Lune_Klaviernoten.pdf", "2026-09-30", "[Noten: Clair de Lune]"],
  ["Downloads", "Arbeitsvertrag_Nachtrag.pdf", "2026-10-28", "Nachtrag zum Arbeitsvertrag"],
  ["Downloads", "scan_0093.pdf", "2026-12-10", "[Scan]"],
  ["Desktop", "Portfolio_Skizze.png", "2026-11-05", "[Skizze]"],
  ["Desktop", "Statistik_Formelsammlung.pdf", "2026-11-29", "Formeln"],
  ["Reste-Ordner", "Semesterticket_WS26.pdf", "2026-10-01", "Semesterticket"],
  ["Reste-Ordner", "Lohnabrechnung_September.pdf", "2026-09-30", "Lohnabrechnung"],
  ["Uni/Analysis", "Analysis_Skript.pdf", "2026-10-12", SKRIPT],
  ["Uni/Analysis", "Analysis_VL06_Folien.pdf", "2026-11-24", "Vorlesung 6"],
  ["Uni/Programmieren", "prog_aufgabe4_loesung.py", "2026-11-20", "print('Aufgabe 4')"],
  ["Uni/Statistik", "Statistik_Uebungsblatt_03.pdf", "2026-11-17", "Übungsblatt 3"],
  [
    "Uni/Statistik",
    "Hausarbeit_Entwurf.docx",
    "2026-11-02",
    "Hausarbeit Statistik\nEinleitung\nWir untersuchen 40 Antworten.\nMethode: Mittelwertvergleich\nFazit: folgt noch",
  ],
  [
    "Uni/Statistik",
    "Hausarbeit_final.docx",
    "2026-11-27",
    "Hausarbeit Statistik\nEinleitung\nWir untersuchen 52 Antworten.\nMethode: Mittelwertvergleich\nErgebnis: kein deutlicher Unterschied\nFazit: größere Stichprobe nötig",
  ],
  [
    "Bewerbungen",
    "Lebenslauf.pdf",
    "2026-03-01",
    "Lebenslauf\nName: Alex Beispiel\nBewerbung: Stadtbibliothek\nStudium: Informatik, 3. Semester\nErfahrung: Tutor für Programmieren",
  ],
  ["Bewerbungen", "Anschreiben_Stadtbibliothek.docx", "2026-03-01", "Anschreiben"],
  ["Finanzen/Rechnungen", "Rechnung_Strom_2026-09.pdf", "2026-09-15", "Rechnung Strom"],
  ["Finanzen/Bank", "Kontoauszug_September_2026.pdf", "2026-10-02", "Kontoauszug September"],
  ["Fotos/2026", "IMG_4790.jpg", "2026-07-21", "[Foto: Berge]"],
  ["Musik/Noten", "Mondscheinsonate_Klaviernoten.pdf", "2026-04-11", "[Noten: Mondscheinsonate]"],
  ["Arbeit/Verträge", "Arbeitsvertrag.pdf", "2026-04-01", "Arbeitsvertrag"],
  ["Projekte/Portfolio", "Portfolio_Konzept.md", "2026-10-15", "Konzept"],
  ["Software", "Editor-Setup-1.9.exe", "2026-02-10", "[Installationsdatei Editor 1.9]"],
  ["Privat/Arzt", "Befund_MRT.pdf", "2026-06-03", "[vertraulich]"],
];

export function initialState(epoch = 0): State {
  const files: DemoFile[] = ENTRIES.map(([folder, name, modified, content], i) => ({
    id: `d${i + 1}`,
    folder,
    name,
    modified,
    content,
    trashed: false,
  }));
  return {
    epoch,
    phase: "setup",
    structure: "beibehalten",
    mode: "bestaetigen",
    files,
    folders: FOLDERS,
    createdFolders: [],
    sources: ["Downloads"],
    excluded: ["Privat/Arzt"],
    rules: [],
    suggestions: [],
    history: [],
    chat: [],
    chatContextFrom: 0,
    notice: null,
    counter: 0,
  };
}
