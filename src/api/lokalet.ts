import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { regjistroEmratAnglisht } from "../lib/emratNeGjuhe";
import { supabase } from "../lib/supabase";
import { STUDIO_ID } from "../lib/studio";
import type {
  Koordinata,
  Lokali,
  RoliNeLokal,
  TeDhenatELokalit,
} from "../lib/tipet";
import { celesat } from "./klienti";

const KOLONAT_E_LOKALIT =
  "id, pronari_id, emri, pershkrimi, adresa, qyteti, telefoni, logo_url, kopertina_url, zona_kohore, i_publikuar, krijuar_me, lat, lng, i_hapur_tani, cmimi_min, burimi, pranimi_automatik, anulimi_deri_ore, vleresimi_mesatar, nr_vleresimeve, besnikeria_aktive, besnikeria_vizita, besnikeria_shperblimi, promocioni_max";

// Kolonat e shtuara më vonë, nga më e reja: kur një migrim s'është ekzekutuar ende (42703), lexohet pa të.
const KOLONAT_E_SHTUARA = [
  ", pershkrimi_en, besnikeria_shperblimi_en, anulimi_deri_min", // 20261224150000
  ", pershkrimi_en, besnikeria_shperblimi_en", // 20261211090000
  ", pershkrimi_en", // 20261210090000
  "",
];

// Lexon Studion nga pamja bashkë me tekstet anglisht.
async function lexoLokalin(id: string) {
  for (const shtesa of KOLONAT_E_SHTUARA) {
    const { data, error } = await supabase
      .from("lokalet_me_koordinata")
      .select(KOLONAT_E_LOKALIT + shtesa)
      .eq("id", id)
      .maybeSingle();
    if (error?.code === "42703") continue;
    if (error) throw error;
    const lokali = data as unknown as Lokali | null;
    if (lokali) regjistroShperblimin(lokali);
    return lokali;
  }
  return null;
}

// Shpërblimi i besnikërisë vjen edhe nga funksionet e serverit vetëm në shqip (karta e besnikërisë),
// ndaj regjistrohet në hartën shqip → anglisht.
function regjistroShperblimin(l: Lokali) {
  if (l.besnikeria_shperblimi) {
    regjistroEmratAnglisht([{ emri: l.besnikeria_shperblimi, emri_en: l.besnikeria_shperblimi_en }]);
  }
}

// PostGIS e pranon pikën si tekst EWKT; gjatësia (lng) shkon e para.
export function pikaEWKT({ lat, lng }: Koordinata): string {
  return `SRID=4326;POINT(${lng} ${lat})`;
}

export type LokaliIm = { lokali: Lokali; roli: RoliNeLokal } | null;

// Studio Burimi, kur përdoruesi punon aty (si pronar ose berber); null për klientët.
export function useLokaliIm() {
  const { sesioni } = useAuth();
  const perdoruesiId = sesioni?.user.id;

  const pyetja = useQuery({
    queryKey: celesat.lokaliIm(perdoruesiId),
    enabled: Boolean(perdoruesiId),
    queryFn: async (): Promise<LokaliIm> => {
      const { data: anetaresia, error } = await supabase
        .from("anetaret_e_lokalit")
        .select("lokali_id, roli")
        .eq("profili_id", perdoruesiId!)
        .eq("lokali_id", STUDIO_ID)
        .eq("aktiv", true)
        .order("krijuar_me", { ascending: true })
        .limit(1)
        .maybeSingle<{ lokali_id: string; roli: RoliNeLokal }>();
      if (error) throw error;
      if (!anetaresia) return null;

      const lokali = await lexoLokalin(anetaresia.lokali_id);
      if (!lokali) return null;
      return { lokali, roli: anetaresia.roli };
    },
  });
  if (pyetja.data) regjistroShperblimin(pyetja.data.lokali);
  return pyetja;
}

export function useLokali(id: string | undefined) {
  const pyetja = useQuery({
    queryKey: celesat.lokali(id ?? ""),
    enabled: Boolean(id),
    queryFn: () => lexoLokalin(id!),
  });
  // Edhe kur të dhënat vijnë nga cache-i i ruajtur, harta e teksteve anglisht mbushet.
  if (pyetja.data) regjistroShperblimin(pyetja.data);
  return pyetja;
}

type NdryshimiILokalit = Partial<TeDhenatELokalit> & {
  pershkrimi_en?: string | null;
  besnikeria_shperblimi_en?: string | null;
  i_publikuar?: boolean;
  pranimi_automatik?: boolean;
  anulimi_deri_min?: number;
  besnikeria_aktive?: boolean;
  besnikeria_vizita?: number;
  besnikeria_shperblimi?: string | null;
  logo_url?: string | null;
  kopertina_url?: string | null;
};

export function usePerditesoLokalin(lokaliId: string) {
  const klienti = useQueryClient();

  return useMutation({
    mutationFn: async ({ vendndodhja, ...ndryshimet }: NdryshimiILokalit) => {
      const { error } = await supabase
        .from("lokalet")
        .update({ ...ndryshimet, ...(vendndodhja ? { vendndodhja: pikaEWKT(vendndodhja) } : {}) })
        .eq("id", lokaliId);
      if (error) throw error;
    },
    onSuccess: () => {
      klienti.invalidateQueries({ queryKey: ["lokali-im"] });
      klienti.invalidateQueries({ queryKey: celesat.lokali(lokaliId) });
      klienti.invalidateQueries({ queryKey: ["lokalet-prane"] });
    },
  });
}

// Ngarkon një foto në Storage dhe kthen adresën publike.
export async function ngarkoFoton(
  lokaliId: string,
  lloji: "logo" | "kopertina",
  uri: string,
  mimeType: string | undefined,
): Promise<string> {
  const tipi = mimeType ?? "image/jpeg";
  const prapashtesa = tipi === "image/png" ? "png" : tipi === "image/webp" ? "webp" : "jpg";
  // Emër i ri në çdo ngarkim, që cache-i i imazheve të mos shfaqë foton e vjetër.
  const shtegu = `${lokaliId}/${lloji}-${Date.now()}.${prapashtesa}`;

  const pergjigjja = await fetch(uri);
  const bajtet = await pergjigjja.arrayBuffer();

  const { error } = await supabase.storage
    .from("lokalet")
    .upload(shtegu, bajtet, { contentType: tipi, upsert: false });
  if (error) throw error;

  return supabase.storage.from("lokalet").getPublicUrl(shtegu).data.publicUrl;
}
