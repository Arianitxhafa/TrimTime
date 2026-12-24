import { router } from "expo-router";

// Kur klienti lejon vetëm disa foto, zgjedhësi i sistemit i tregon prapë të gjitha (aplikacioni nuk i
// sheh, por duket sikur po). Atëherë hapet ekrani ynë /fotot, që lexon vetëm fotot e lejuara. Ekrani
// e kthen zgjedhjen këtu, që ta marrë funksioni që e hapi.
let prites: ((uri: string | null) => void) | null = null;

export function zgjidhNgaTeLejuarat(): Promise<string | null> {
  // Një kërkesë e mbetur hapur llogaritet si e anuluar.
  prites?.(null);
  return new Promise((zgjidhe) => {
    prites = zgjidhe;
    router.push("/fotot");
  });
}

export function ktheFoton(uri: string | null) {
  prites?.(uri);
  prites = null;
}
