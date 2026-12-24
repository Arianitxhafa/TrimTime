import { gjuhaAktuale } from "../i18n";

// Emrat e shërbimeve dhe produkteve sipas gjuhës. Baza ruan emrin shqip (`emri`) dhe, opsionalisht,
// atë anglisht (`emri_en`). Terminet, vlerësimet dhe kujtesat vijnë nga serveri vetëm me emrin shqip
// të shërbimit, ndaj këtu mbahet një hartë shqip → anglisht nga shërbimet e ngarkuara.

const anglisht = new Map<string, string>();

export function regjistroEmratAnglisht(
  lista: readonly { emri: string; emri_en?: string | null }[],
): void {
  for (const x of lista) {
    if (x.emri_en) anglisht.set(x.emri, x.emri_en);
  }
}

// Emri për gjuhën aktuale: anglisht kur gjuha është English dhe emri ka përkthim, përndryshe shqip.
export function emriNeGjuhe(emri: string, emriEn?: string | null): string {
  if (gjuhaAktuale() !== "en") return emri;
  // Termini me disa shërbime vjen si "Qethja + Mjekrra" (shih lib/vizitat): përkthehet secili.
  return (
    emriEn ||
    anglisht.get(emri) ||
    emri
      .split(" + ")
      .map((x) => anglisht.get(x) ?? x)
      .join(" + ")
  );
}

// Qyteti në anglisht: qytetet e Kosovës shkruhen në trajtën e shquar ("Mitrovicë" → "Mitrovica",
// "Prishtinë" → "Prishtina"); emrat pa -ë ("Prizren", "Ferizaj") mbeten si janë.
export function qytetiNeGjuhe(qyteti: string): string {
  if (gjuhaAktuale() !== "en") return qyteti;
  return qyteti.replace(/ë(?=\s*$)/, "a").replace(/Ë(?=\s*$)/, "A");
}

// Përshkrimi për gjuhën aktuale, me të njëjtin rregull.
export function pershkrimiNeGjuhe(
  pershkrimi: string | null,
  pershkrimiEn?: string | null,
): string | null {
  if (gjuhaAktuale() !== "en") return pershkrimi;
  return pershkrimiEn || pershkrimi;
}
