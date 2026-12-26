import { useSyncExternalStore } from "react";
import { degjoOren, taniEFundit } from "../lib/ora";

// Çasti i tanishëm në milisekonda, i rifreskuar çdo minutë dhe në kthimin nga sfondi.
export function useTani(): number {
  return useSyncExternalStore(degjoOren, taniEFundit, taniEFundit);
}
