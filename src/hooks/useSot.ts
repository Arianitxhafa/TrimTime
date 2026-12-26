import { useSyncExternalStore } from "react";
import { dataISO } from "../lib/datat";
import { degjoOren, taniEFundit } from "../lib/ora";

const sot = () => dataISO(new Date(taniEFundit()));

// Data e sotme (YYYY-MM-DD) që ndryshon vetë: telefoni e mban aplikacionin hapur në sfond me ditë të
// tëra. Ekrani vizatohet sërish vetëm kur ndërron dita.
export function useSot(): string {
  return useSyncExternalStore(degjoOren, sot, sot);
}
