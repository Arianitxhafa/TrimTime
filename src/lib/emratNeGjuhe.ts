import { gjuhaAktuale } from "../i18n/gjuha";

// Emrat e shërbimeve dhe produkteve sipas gjuhës. Baza ruan emrin shqip (`emri`) dhe, opsionalisht,
// atë anglisht (`emri_en`). Terminet, vlerësimet dhe kujtesat vijnë nga serveri vetëm me emrin shqip
// të shërbimit, ndaj këtu mbahet një hartë shqip → anglisht nga shërbimet e ngarkuara.

// Shërbimet e hequra nga lista nuk i vijnë klientit, por emri i tyre del ende te terminet dhe
// vlerësimet e vjetra.
const anglisht = new Map<string, string>([["Prerje moderne (fade)", "Modern haircut (fade)"]]);

// Ekranet që u hapën para se të vinin emrat anglisht vizatohen sërish (hooks/useEmratNeGjuhe).
let versioni = 0;
const degjuesit = new Set<() => void>();
export const versioniIEmrave = () => versioni;
export function degjoEmrat(njofto: () => void): () => void {
  degjuesit.add(njofto);
  return () => void degjuesit.delete(njofto);
}

export function regjistroEmratAnglisht(
  lista: readonly { emri: string; emri_en?: string | null }[],
): void {
  let iRi = false;
  for (const x of lista) {
    if (!x.emri_en || anglisht.get(x.emri) === x.emri_en) continue;
    anglisht.set(x.emri, x.emri_en);
    iRi = true;
  }
  if (!iRi) return;
  // Pas vizatimit: thirret edhe gjatë tij, kur të dhënat vijnë nga cache-i.
  queueMicrotask(() => {
    versioni++;
    degjuesit.forEach((njofto) => njofto());
  });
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

// Adresa në anglisht: "Rruga Skënderbeu 12, Mitrovicë" → "Skënderbeu Street 12, Mitrovica".
const LLOJET_E_RRUGEVE: [RegExp, string][] = [
  [/^(?:rruga|rr\.?)\s+/i, "Street"],
  [/^(?:bulevardi|bul\.?)\s+/i, "Boulevard"],
  [/^sheshi\s+/i, "Square"],
];
export function adresaNeGjuhe(adresa: string, qyteti?: string): string {
  const fundi = qyteti ? `, ${qytetiNeGjuhe(qyteti)}` : "";
  if (gjuhaAktuale() !== "en") return adresa + fundi;
  const vendi = adresa.trim();
  for (const [fillimi, lloji] of LLOJET_E_RRUGEVE) {
    if (!fillimi.test(vendi)) continue;
    const [, emri, pjesaTjeter = ""] = /^([^,\d]+?)(\s*[,\d].*)?$/.exec(vendi.replace(fillimi, "")) ?? [];
    if (emri) return `${emri} ${lloji}${pjesaTjeter}${fundi}`;
  }
  return adresa + fundi;
}

// Përshkrimi për gjuhën aktuale, me të njëjtin rregull.
export function pershkrimiNeGjuhe(
  pershkrimi: string | null,
  pershkrimiEn?: string | null,
): string | null {
  if (gjuhaAktuale() !== "en") return pershkrimi;
  return pershkrimiEn || pershkrimi;
}
