export type PergjigjaEHyrjes =
  | { lloji: "tokenat"; access_token: string; refresh_token: string }
  | { lloji: "anuluar" }
  | { lloji: "gabim" };

// Pas hyrjes me Google, Supabase kthehet te aplikacioni me ".../hyrja#access_token=…&refresh_token=…",
// ose me "error=…" (te "?" ose "#"). "access_denied" vjen kur përdoruesi e ndal vetë te faqja e Google.
export function lexoPergjigjenEHyrjes(url: string): PergjigjaEHyrjes {
  const [paraFragmentit, fragmenti = ""] = url.split("#");
  const p = new URLSearchParams(fragmenti);
  const access_token = p.get("access_token");
  const refresh_token = p.get("refresh_token");
  if (access_token && refresh_token) return { lloji: "tokenat", access_token, refresh_token };

  const kerkesa = new URLSearchParams(paraFragmentit.split("?")[1] ?? "");
  const gabimi = p.get("error") ?? kerkesa.get("error");
  return { lloji: gabimi === "access_denied" ? "anuluar" : "gabim" };
}

// Google e jep emrin si "full_name" ose "name"; regjistrimi me email si "emri".
export function emriNgaLlogaria(teDhenat: Record<string, unknown> | undefined): string {
  for (const celesi of ["emri", "full_name", "name"]) {
    const vlera = teDhenat?.[celesi];
    if (typeof vlera === "string" && vlera.trim()) return vlera.trim().slice(0, 80);
  }
  return "";
}
