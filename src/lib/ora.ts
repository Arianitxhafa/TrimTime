import { AppState } from "react-native";

// Ora e përbashkët e ekraneve: ndryshon çdo minutë dhe sa herë aplikacioni kthehet nga sfondi.
// React Compiler e ruan rezultatin e `new Date()` brenda një komponenti, ndaj ekranet nuk e thërrasin
// vetë: me aplikacionin hapur natën, termini i sotëm do të dilte ende "Nesër".
let tani = Date.now();
const degjuesit = new Set<() => void>();
let ndalo: (() => void) | null = null;

function rifresko() {
  tani = Date.now();
  degjuesit.forEach((njofto) => njofto());
}

export function taniEFundit(): number {
  // Pa asnjë dëgjues ora ka mbetur prapa.
  if (degjuesit.size === 0) tani = Date.now();
  return tani;
}

export function degjoOren(njofto: () => void): () => void {
  degjuesit.add(njofto);
  if (!ndalo) {
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") rifresko();
    });
    const minuta = setInterval(rifresko, 60_000);
    ndalo = () => {
      abonimi.remove();
      clearInterval(minuta);
    };
  }
  return () => {
    degjuesit.delete(njofto);
    if (degjuesit.size > 0) return;
    ndalo?.();
    ndalo = null;
  };
}
