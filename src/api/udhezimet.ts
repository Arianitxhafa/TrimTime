import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActionSheetIOS, Linking, Platform } from "react-native";
import { useModiAktiv } from "../hooks/useModiAktiv";
import type { Koordinata } from "../lib/tipet";

export type MenyraEUdhetimit = "makine" | "kembe";

// Një hap i rrugës, si te navigimi: manovra (kthehu majtas, rrethrrotullim...), rruga dhe distanca
// deri te hapi tjetër. Teksti ndërtohet në ekran, në gjuhën e klientit.
export type HapiIRruges = {
  lloji: string;
  drejtimi: string | null;
  rruga: string;
  dalja: number | null;
  distanca_m: number;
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
  maneuver: { type: string; modifier?: string; exit?: number };
};

// Serverët falas të OSRM nga FOSSGIS (OpenStreetMap). Kushtet: pa çelës, më së shumti një kërkesë në
// sekondë, me atribuim; rruga kërkohet vetëm kur klienti prek "Udhëzimet".
const SERVERI = "https://routing.openstreetmap.de";
const PROFILI: Record<MenyraEUdhetimit, string> = {
  makine: "routed-car/route/v1/driving",
  kembe: "routed-foot/route/v1/foot",
};

async function merrRrugen(nga: Koordinata, deri: Koordinata, menyra: MenyraEUdhetimit): Promise<Rruga> {
  const url = `${SERVERI}/${PROFILI[menyra]}/${nga.lng},${nga.lat};${deri.lng},${deri.lat}?overview=full&geometries=geojson&steps=true`;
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
  const rruga = trupi.routes?.[0];
  if (trupi.code !== "Ok" || !rruga) throw new Error(`OSRM ${trupi.code}`);
  return {
    koordinatat: rruga.geometry.coordinates.map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
    distanca_m: rruga.distance,
    kohezgjatja_s: rruga.duration,
    hapat: lexoHapat(rruga.legs?.[0]?.steps ?? []),
  };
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
    }));
}

// `aktive: false` e shtyn kërkesën (p.sh. mënyra tjetër pret derisa të vijë e para, që serveri falas
// të mos marrë dy kërkesa njëherësh).
export function useRruga(nga: Koordinata | null, deri: Koordinata | null, menyra: MenyraEUdhetimit, aktive = true) {
  return useQuery({
    // E rrumbullakosur në ~10 m, që lëvizjet e vogla të GPS-it të mos e kërkojnë rrugën sërish.
    queryKey: [
      "rruga",
      menyra,
      nga && Math.round(nga.lat * 1e4),
      nga && Math.round(nga.lng * 1e4),
      deri && Math.round(deri.lat * 1e4),
      deri && Math.round(deri.lng * 1e4),
    ],
    enabled: aktive && Boolean(nga && deri),
    staleTime: 5 * 60_000,
    retry: 1,
    queryFn: () => merrRrugen(nga!, deri!, menyra),
  });
}

// Lidhjet për navigimin deri te lokali. Google Maps hapet si aplikacion kur është i instaluar
// (lidhje universale), përndryshe në shfletues.
export function lidhjaEAppleMaps(k: Koordinata): string {
  return `https://maps.apple.com/?daddr=${k.lat},${k.lng}&dirflg=d`;
}

export function lidhjaEGoogleMaps(k: Koordinata): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${k.lat},${k.lng}`;
}

// Hartat e telefonit: në iPhone klienti zgjedh Apple Maps ose Google Maps; në Android hapet Google
// Maps direkt. Përdoret nga butoni "Nis rrugën" te harta dhe nga stafi.
export function useHapHartatEJashtme() {
  const { t } = useTranslation();
  return (lokali: Koordinata) => {
    if (Platform.OS !== "ios") {
      void Linking.openURL(lidhjaEGoogleMaps(lokali));
      return;
    }
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: t("udhezimet.hapMe"),
        options: ["Apple Maps", "Google Maps", t("pergjithshme.anulo")],
        cancelButtonIndex: 2,
      },
      (i) => {
        if (i === 0) void Linking.openURL(lidhjaEAppleMaps(lokali));
        else if (i === 1) void Linking.openURL(lidhjaEGoogleMaps(lokali));
      },
    );
  };
}

// "Udhëzimet": klienti hap hartën brenda aplikacionit (rruga, koha, distanca); stafi hartat e telefonit.
export function useHapUdhezimet() {
  const modi = useModiAktiv();
  const hapJashte = useHapHartatEJashtme();
  return (lokali: Koordinata) => {
    if (modi === "klient") router.push("/harta");
    else hapJashte(lokali);
  };
}
