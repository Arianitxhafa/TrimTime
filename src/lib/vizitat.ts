import { emriNeGjuhe } from "./emratNeGjuhe";
import type { StatusiTerminit, TerminiIKlientit } from "./tipet";

// Në databazë çdo shërbim është një rresht i vetëm. Klienti i ka rezervuar bashkë, ndaj në ekran
// shfaqen si një vizitë: "Qethja + Mjekrra", me orën e shërbimit të parë dhe çmimin e përbashkët.

// Shërbimi i anuluar ose i humbur veçohet nga pjesa tjetër e vizitës.
function celesi(x: TerminiIKlientit): string {
  const gjendja =
    x.statusi === "anuluar" || x.statusi === "nuk_erdhi" ? x.statusi : "vlen";
  return x.vizita ? `${x.vizita}|${x.berberi_id}|${gjendja}` : x.id;
}

// Vizita quhet e konfirmuar vetëm kur janë konfirmuar të gjitha shërbimet.
const RENDI: StatusiTerminit[] = ["ne_pritje", "konfirmuar", "perfunduar"];

function bashko(rreshtat: TerminiIKlientit[]): TerminiIKlientit {
  if (rreshtat.length === 1) return rreshtat[0];
  const sipasOres = [...rreshtat].sort(
    (a, b) => Date.parse(a.fillon_me) - Date.parse(b.fillon_me),
  );
  const iPari = sipasOres[0];
  const iFundit = sipasOres[sipasOres.length - 1];
  const shuma = (vlera: (x: TerminiIKlientit) => number) =>
    sipasOres.reduce((s, x) => s + vlera(x), 0);
  const vleresimi =
    sipasOres.find((x) => x.vleresimi_yjet !== null)?.vleresimi_yjet ?? null;

  return {
    ...iPari,
    sherbimi_emri: sipasOres
      .map((x) => emriNeGjuhe(x.sherbimi_emri))
      .join(" + "),
    kohezgjatja_min:
      (Date.parse(iFundit.fillon_me) - Date.parse(iPari.fillon_me)) / 60_000 +
      iFundit.kohezgjatja_min,
    statusi:
      RENDI.find((s) => sipasOres.some((x) => x.statusi === s)) ??
      iPari.statusi,
    cmimi_centa: shuma((x) => (x.shperblim ? 0 : x.cmimi_centa)),
    cmimi_baze_centa: shuma((x) => x.cmimi_baze_centa),
    zbritja_centa: shuma((x) => x.zbritja_centa),
    shperblim: sipasOres.every((x) => x.shperblim),
    vleresimi_yjet: vleresimi,
    // Një vlerësim mjafton për gjithë vizitën.
    mund_te_vleresohet: vleresimi === null && iPari.mund_te_vleresohet,
    idte: sipasOres.map((x) => x.id),
  };
}

// Ruan renditjen e listës që vjen nga serveri.
export function bashkoVizitat(terminet: TerminiIKlientit[]): TerminiIKlientit[] {
  const vizitat = new Map<string, TerminiIKlientit[]>();
  for (const x of terminet) {
    const c = celesi(x);
    vizitat.set(c, [...(vizitat.get(c) ?? []), x]);
  }
  return [...vizitat.values()].map(bashko);
}

// Njoftimet e vjetra mund të mbajnë id-në e shërbimit të dytë të vizitës.
export function gjejViziten(
  terminet: TerminiIKlientit[] | undefined,
  id: string,
): TerminiIKlientit | undefined {
  return terminet?.find((x) => x.id === id || x.idte?.includes(id));
}
