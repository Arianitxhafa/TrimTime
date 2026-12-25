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

// Supabase nuk kthehet te adresat me numra IP (p.sh. "exp://192.168.1.5:8081/--/hyrja" në Expo Go) as kur
// janë në listën "Redirect URLs", dhe hap Site URL. iOS e njeh kthimin vetëm nga skema "exp://", ndaj
// numrat zëvendësohen me "localhost". Lidhjet me emër (APK-ja, u.expo.dev) mbeten siç janë.
export function adresaEKthimit(url: string): string {
  return url.replace(/^(exps?:\/\/)\d{1,3}(?:\.\d{1,3}){3}(?=[:/]|$)/, "$1localhost");
}

// Google e jep emrin si "full_name" ose "name"; regjistrimi me email si "emri".
export function emriNgaLlogaria(teDhenat: Record<string, unknown> | undefined): string {
  for (const celesi of ["emri", "full_name", "name"]) {
    const vlera = teDhenat?.[celesi];
    if (typeof vlera === "string" && vlera.trim()) return vlera.trim().slice(0, 80);
  }
  return "";
}
