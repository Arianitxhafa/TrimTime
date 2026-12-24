import type { StatusiTerminit } from "./tipet";

// Çka ndryshoi te terminet ndërsa aplikacioni ishte i hapur, nga dy lexime radhazi të listës.
// Pa rrjet dhe pa React, që rregullat të provohen veç (shih __tests__/njoftimetNeApp.test.ts).

type Termini = { id: string; idte?: string[]; statusi: StatusiTerminit; fillon_me: string };

export type LlojiINjoftimit = "kerkese" | "ndryshim" | "anulim" | "konfirmim";
export type Ndryshimi<T> = { lloji: LlojiINjoftimit; termini: T };

const idteE = (x: Termini) => x.idte ?? [x.id];

export function ndryshimetETermineve<T extends Termini>(
  para: T[],
  tani: T[],
  kush: "stafi" | "klienti",
  // Veprimet e këtij telefoni nuk njoftohen: përdoruesi sapo i bëri vetë.
  eBeraVete: (id: string) => boolean = () => false,
): Ndryshimi<T>[] {
  const meParshem = new Map<string, T>();
  for (const x of para) for (const id of idteE(x)) meParshem.set(id, x);

  const ndryshimet: Ndryshimi<T>[] = [];
  for (const x of tani) {
    const idte = idteE(x);
    if (idte.some(eBeraVete)) continue;
    const p = idte.map((id) => meParshem.get(id)).find((y) => y !== undefined);
    const lloji = p ? llojiINdryshimit(p, x, kush) : kush === "stafi" && x.statusi === "ne_pritje" ? "kerkese" : null;
    if (lloji) ndryshimet.push({ lloji, termini: x });
  }
  return ndryshimet;
}

function llojiINdryshimit(p: Termini, x: Termini, kush: "stafi" | "klienti"): LlojiINjoftimit | null {
  const ishteAktiv = p.statusi === "ne_pritje" || p.statusi === "konfirmuar";
  if (x.statusi === "anuluar") return ishteAktiv ? "anulim" : null;
  const oraTjeter = Date.parse(p.fillon_me) !== Date.parse(x.fillon_me);
  // Edhe termini i konfirmuar që stafi e zhvendos në një orë tjetër.
  if (kush === "klienti") {
    return x.statusi === "konfirmuar" && (p.statusi === "ne_pritje" || oraTjeter) ? "konfirmim" : null;
  }
  // Klienti që e ndryshon orën e kthen terminin në pritje.
  return x.statusi === "ne_pritje" && oraTjeter ? "ndryshim" : null;
}

const KUJTOHET_MS = 60_000;
const veprimet = new Map<string, number>();

export function shenoVeprimin(idte: string[]) {
  for (const id of idte) veprimet.set(id, Date.now());
}

export function eBeraNgaKyTelefon(id: string): boolean {
  return Date.now() - (veprimet.get(id) ?? 0) < KUJTOHET_MS;
}
