import { useQuery } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { adresaEKthimit, lexoPergjigjenEHyrjes } from "../lib/pergjigjaEHyrjes";
import { supabase } from "../lib/supabase";
import { dergoMireseardhjen } from "./konfirmimet";

// Vetëm në web: mbyll dritaren e Google kur ajo kthehet te aplikacioni.
WebBrowser.maybeCompleteAuthSession();

// A është ndezur Google te Supabase (Authentication → Sign In / Providers). Butoni shfaqet vetëm
// atëherë, ndaj ndezja dhe fikja s'kërkojnë version të ri të aplikacionit.
export function useGoogleINdezur() {
  return useQuery({
    queryKey: ["hyrja-me-google"],
    queryFn: async () => {
      const pergjigja = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "" },
      });
      if (!pergjigja.ok) throw new Error(`settings ${pergjigja.status}`);
      const { external } = (await pergjigja.json()) as { external?: { google?: boolean } };
      return external?.google === true;
    },
  });
}

// Hap faqen e Google në shfletuesin e sistemit dhe, kur kthehet, hap sesionin. Llogaria me të njëjtin
// email lidhet vetë nga Supabase; ndryshe krijohet një e re, si klient.
export async function hyrMeGoogle(): Promise<"brenda" | "anuluar"> {
  // Skema e vjetër: është ajo që Supabase e ka te "Redirect URLs". Klientit nuk i shfaqet askund.
  const kthimi = adresaEKthimit(Linking.createURL("/hyrja", { scheme: "trimtime" }));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    // "select_account": në telefon të përbashkët zgjidhet llogaria, në vend që të merret e fundit.
    options: { redirectTo: kthimi, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  if (error) throw error;

  const rezultati = await WebBrowser.openAuthSessionAsync(data.url, kthimi);
  if (rezultati.type !== "success") return "anuluar";

  const pergjigja = lexoPergjigjenEHyrjes(rezultati.url);
  if (pergjigja.lloji === "anuluar") return "anuluar";
  if (pergjigja.lloji === "gabim") throw new Error("Google: përgjigje pa sesion");

  const { data: hyrja, error: gabimi } = await supabase.auth.setSession({
    access_token: pergjigja.access_token,
    refresh_token: pergjigja.refresh_token,
  });
  if (gabimi) throw gabimi;
  // Llogari e sapokrijuar: hyrja e parë është në të njëjtin çast me krijimin.
  const u = hyrja.user;
  if (u?.last_sign_in_at && Math.abs(Date.parse(u.last_sign_in_at) - Date.parse(u.created_at)) < 10_000) {
    dergoMireseardhjen();
  }
  return "brenda";
}
