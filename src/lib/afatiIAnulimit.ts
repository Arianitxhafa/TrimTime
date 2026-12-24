import type { TFunction } from "i18next";
import type { Lokali } from "./tipet";

// Afati i anulimit falas në minuta. Para migrimit 20261224150000 Studio e ka vetëm në orë.
export function afatiIAnulimit(
  l: Pick<Lokali, "anulimi_deri_min" | "anulimi_deri_ore">,
): number {
  return l.anulimi_deri_min ?? l.anulimi_deri_ore * 60;
}

// "30 minuta", "1 orë", "2 orë".
export function formatoAfatin(minuta: number, t: TFunction): string {
  if (minuta === 60) return t("rezervimi.afatiNjeOre");
  return minuta % 60 === 0
    ? t("rezervimi.afatiOre", { numri: minuta / 60 })
    : t("rezervimi.afatiMin", { numri: minuta });
}
