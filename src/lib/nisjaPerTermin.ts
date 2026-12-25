import { dataISO } from "./datat";
import type { TerminiIKlientit } from "./tipet";

type Termini = Pick<
  TerminiIKlientit,
  "fillon_me" | "data_lokale" | "ora_lokale" | "statusi"
>;

// Pak kohë për të parkuar ose për të hyrë brenda.
const REZERVA_MS = 5 * 60_000;

// Kur duhet nisur klienti që të arrijë në kohë te termini i sotëm; null kur sot s'ka termin.
export function nisjaPerTermin(
  terminet: Termini[],
  rruga_s: number,
  tani: number,
): { nisja: Date; ora: string; vone: boolean } | null {
  const sot = dataISO(new Date(tani));
  const iRadhes = terminet
    .filter(
      (t) =>
        (t.statusi === "ne_pritje" || t.statusi === "konfirmuar") &&
        t.data_lokale === sot &&
        new Date(t.fillon_me).getTime() > tani,
    )
    .sort((a, b) => a.fillon_me.localeCompare(b.fillon_me))[0];
  if (!iRadhes) return null;
  const nisja = new Date(iRadhes.fillon_me).getTime() - rruga_s * 1000 - REZERVA_MS;
  return { nisja: new Date(nisja), ora: iRadhes.ora_lokale, vone: nisja <= tani };
}
