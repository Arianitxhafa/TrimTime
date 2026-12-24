import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { dataISO } from "../lib/datat";

// Data e sotme (YYYY-MM-DD) që ndryshon vetë: telefoni e mban aplikacionin hapur në sfond me ditë të
// tëra, ndaj kontrollohet sa herë kthehet në ekran dhe çdo minutë, për kalimin e mesnatës.
export function useSot(): string {
  const [sot, setSot] = useState(() => dataISO(new Date()));

  useEffect(() => {
    const kontrollo = () => setSot(dataISO(new Date()));
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") kontrollo();
    });
    const ora = setInterval(kontrollo, 60_000);
    return () => {
      abonimi.remove();
      clearInterval(ora);
    };
  }, []);

  return sot;
}
