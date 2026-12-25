import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";
import { renditRruget } from "../lib/navigimi";
import { paketaEHartes } from "../lib/paketaEHartes";
import type { Koordinata } from "../lib/tipet";

export type MenyraEUdhetimit = "makine" | "kembe" | "biciklete";

// Një hap i rrugës, si te navigimi: manovra (kthehu majtas, rrethrrotullim...), rruga dhe distanca
// deri te hapi tjetër. Teksti ndërtohet në ekran, në gjuhën e klientit.
export type HapiIRruges = {
  lloji: string;
  drejtimi: string | null;
  rruga: string;
  dalja: number | null;
  distanca_m: number;
  // Pika ku bëhet manovra: navigimi e përdor për të ditur sa larg është hapi tjetër.
  vendi: { latitude: number; longitude: number };
};

export type Rruga = {
  koordinatat: { latitude: number; longitude: number }[];
  distanca_m: number;
  kohezgjatja_s: number;
  hapat: HapiIRruges[];
};

type HapiOSRM = {
  distance: number;
  name?: string;
  maneuver: { type: string; modifier?: string; exit?: number; location: [number, number] };
};

// Serverët falas të OSRM nga FOSSGIS (OpenStreetMap). Kushtet: pa çelës, më së shumti një kërkesë në
// sekondë, me atribuim; rruga kërkohet vetëm kur klienti prek "Udhëzimet".
const SERVERI = "https://routing.openstreetmap.de";
const PROFILI: Record<MenyraEUdhetimit, string> = {
  makine: "routed-car/route/v1/driving",
  kembe: "routed-foot/route/v1/foot",
  biciklete: "routed-bike/route/v1/driving",
};

// Një kërkesë në sekondë: rruga me makinë dhe ajo në këmbë kërkohen njëra pas tjetrës.
const PUSHIMI_MS = 1100;
let kerkesaEFundit = 0;
async function pritRadhen() {
  const tani = Date.now();
  const kur = Math.max(tani, kerkesaEFundit + PUSHIMI_MS);
  kerkesaEFundit = kur;
  if (kur > tani) await new Promise((vazhdo) => setTimeout(vazhdo, kur - tani));
}

async function merrRrugen(nga: Koordinata, deri: Koordinata, menyra: MenyraEUdhetimit): Promise<Rruga[]> {
  const url = `${SERVERI}/${PROFILI[menyra]}/${nga.lng},${nga.lat};${deri.lng},${deri.lat}?alternatives=3&overview=full&geometries=geojson&steps=true`;
  await pritRadhen();
  const pergjigja = await fetch(url, { headers: { "User-Agent": "StudioBurimi/1.0" } });
  if (!pergjigja.ok) throw new Error(`OSRM ${pergjigja.status}`);
  const trupi = (await pergjigja.json()) as {
    code: string;
    routes?: {
      distance: number;
      duration: number;
      geometry: { coordinates: [number, number][] };
      legs?: { steps?: HapiOSRM[] }[];
    }[];
  };
  // Serveri e rendit të parën më të shpejtën; klientit i tregohet së pari më e shkurtra.
  const rruget = renditRruget(trupi.routes ?? []);
  if (trupi.code !== "Ok" || rruget.length === 0) throw new Error(`OSRM ${trupi.code}`);
  return rruget.map((rruga) => ({
    koordinatat: rruga.geometry.coordinates.map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
    distanca_m: rruga.distance,
    kohezgjatja_s: rruga.duration,
    hapat: lexoHapat(rruga.legs?.[0]?.steps ?? []),
  }));
}

// Hapat pa njoftimet dhe pa hapat bosh në mes. Dalja nga rrethrrotullimi mbetet: mban emrin e
// rrugës ku del klienti (ekrani e trajton si hap rrethrrotullimi).
function lexoHapat(hapat: HapiOSRM[]): HapiIRruges[] {
  return hapat
    .filter((h) => {
      const lloji = h.maneuver.type;
      if (lloji === "notification") return false;
      return lloji === "arrive" || lloji === "depart" || h.distance > 0;
    })
    .map((h) => ({
      lloji: h.maneuver.type,
      drejtimi: h.maneuver.modifier ?? null,
      rruga: h.name ?? "",
      dalja: h.maneuver.exit ?? null,
      distanca_m: h.distance,
      vendi: { latitude: h.maneuver.location[1], longitude: h.maneuver.location[0] },
    }));
}

export function useRruga(nga: Koordinata | null, deri: Koordinata | null, menyra: MenyraEUdhetimit) {
  return useQuery({
    // E rrumbullakosur në ~10 m, që lëvizjet e vogla të GPS-it të mos e kërkojnë rrugën sërish.
    queryKey: [
      // Emër i ri: telefoni ruan ende përgjigjet e vjetra "rruga", me vetëm një rrugë.
      "rruget",
      menyra,
      nga && Math.round(nga.lat * 1e4),
      nga && Math.round(nga.lng * 1e4),
      deri && Math.round(deri.lat * 1e4),
      deri && Math.round(deri.lng * 1e4),
    ],
    enabled: Boolean(nga && deri),
    staleTime: 5 * 60_000,
    retry: 1,
    // Kur rruga rillogaritet (klienti doli nga rruga), e vjetra mbetet në hartë derisa të vijë e reja.
    placeholderData: (eMeparshme) => eMeparshme,
    queryFn: () => merrRrugen(nga!, deri!, menyra),
  });
}

// "Udhëzimet": klienti dhe stafi hapin hartën brenda aplikacionit (rruga, koha, hapat dhe navigimi),
// pa dalë te Apple Maps ose Google Maps.
export function useHapUdhezimet() {
  // Harta e ruajtur (2,6 MB) lexohet pak pasi del butoni, që të jetë gati kur klienti e prek.
  useEffect(() => {
    if (Platform.OS === "web") return;
    const k = setTimeout(() => void paketaEHartes(), 800);
    return () => clearTimeout(k);
  }, []);
  return (_lokali: Koordinata) => {
    router.push("/harta");
  };
}
