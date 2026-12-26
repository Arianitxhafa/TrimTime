import { File } from "expo-file-system";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useMutation } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { gjuhaAktuale } from "../i18n";
import { kuptoKerkesen, type KategoriaELexuar } from "../lib/kuptoKerkesen";
import { merrNgaGaleria } from "../lib/galeria";
import { supabase } from "../lib/supabase";
import type { AnetariIStafit, Sherbimi } from "../lib/tipet";
import type { OraEBerberit } from "./rezervimi";

// Google Gemini (Edge Function "asistenti", plani falas) përdoret kur aktivizohet me
// EXPO_PUBLIC_ASISTENTI_AI=po, pasi të shtohet çelësi GEMINI_API_KEY në Supabase. Pa të, kërkesa kuptohet falas në telefon dhe
// këshilltari i stilit (që ka nevojë për AI) nuk shfaqet.
export const aiAktiv = process.env.EXPO_PUBLIC_ASISTENTI_AI === "po";

export type StiliIRekomanduar = {
  emri: string;
  pse: string;
  sherbimi_id: string;
  si_ta_kerkosh: string;
};
export type KeshillaEStilit = {
  eshte_fytyre: boolean;
  forma_e_fytyres: string;
  pershkrimi: string;
  stilet: StiliIRekomanduar[];
};

type KerkesaEKuptuar = {
  e_qarte: boolean;
  sherbimi_id: string;
  berberi_id: string;
  data: string;
  ora_nga: string;
  ora_deri: string;
  kuptova?: string;
};

export type OraEGjetur = {
  berberi: AnetariIStafit;
  sherbimi: Sherbimi;
  data: string;
  ora: string;
  fillon_me: string;
};
export type RezultatiIRezervimit = {
  kerkesa: KerkesaEKuptuar;
  sherbimi: Sherbimi | null;
  oret: OraEGjetur[];
};

// Kodet që kthen Edge Function-i (shih supabase/functions/asistenti), plus "rrjeti" për lidhjen.
export type KodiIGabimit =
  | "kufiri"
  | "pa_konfigurim"
  | "refuzim"
  | "foto"
  | "i_zene"
  | "pa_llogari"
  | "rrjeti"
  | "zeri"
  | "zeri_bosh";

export class GabimIAsistentit extends Error {
  constructor(public kodi: KodiIGabimit) {
    super(kodi);
  }
}

async function thirrAsistentin<T>(trupi: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("asistenti", {
    body: { ...trupi, gjuha: gjuhaAktuale() },
  });
  if (!error) return data as T;
  if (error instanceof FunctionsHttpError) {
    // 404: funksioni nuk është vendosur ende në Supabase.
    if (error.context.status === 404)
      throw new GabimIAsistentit("pa_konfigurim");
    const trupiIGabimit = await error.context.json().catch(() => null);
    const kodi = trupiIGabimit?.gabim;
    if (
      [
        "kufiri",
        "pa_konfigurim",
        "refuzim",
        "foto",
        "i_zene",
        "pa_llogari",
        "zeri",
        "zeri_bosh",
      ].includes(kodi)
    ) {
      throw new GabimIAsistentit(kodi);
    }
  }
  throw new GabimIAsistentit("rrjeti");
}

// Lexuesi falas kthen një kategori; ajo lidhet me shërbimin e Studios sipas emrit. Studio s'ka
// shërbim të veçantë për fade ose për fëmijë, ndaj ato bien te Qethja.
const FJALET: Record<Exclude<KategoriaELexuar, "asnje">, RegExp[]> = {
  fade: [/fade|moderne/i, /qethj|prerje|haircut/i],
  mjeker: [/^(?!.*ngjyr).*mjek/i, /beard/i],
  femije: [/fëmij|femij|kids/i, /qethj|prerje|haircut/i],
  ngjyrosje: [/ngjyr.*flok|hair colou?r/i, /ngjyr|colou?r/i],
  qethje: [/qethj|klasike|prerje|haircut/i],
};

function sherbimiPerKategorine(
  kategoria: KategoriaELexuar,
  sherbimet: Sherbimi[],
  teksti: string,
): Sherbimi | null {
  if (kategoria === "asnje") return null;
  const aktive = sherbimet.filter((s) => s.aktiv);
  // "Ngjyrosje mjekre" është ngjyrosja e mjekrrës, jo e flokëve.
  if (kategoria === "ngjyrosje" && /mjek|beard/i.test(teksti)) {
    const eMjekrres = aktive.find((s) => /ngjyr.*mjek/i.test(s.emri));
    if (eMjekrres) return eMjekrres;
  }
  for (const re of FJALET[kategoria]) {
    const gjetur = aktive.find((s) => re.test(s.emri));
    if (gjetur) return gjetur;
  }
  return null;
}

// Kërkesa e kuptuar në telefon, pa AI.
function kuptoNeTelefon(
  teksti: string,
  sherbimet: Sherbimi[],
  berberet: AnetariIStafit[],
): KerkesaEKuptuar {
  const lexuar = kuptoKerkesen(teksti);
  const sherbimi = sherbimiPerKategorine(lexuar.kategoria, sherbimet, teksti);
  const berberi = berberet.find((b) => {
    const emri = b.emri.split(" ")[0]?.toLowerCase();
    return emri && emri.length > 2 && teksti.toLowerCase().includes(emri);
  });
  return {
    ...lexuar,
    sherbimi_id: sherbimi?.id ?? "asnje",
    berberi_id: berberi?.profili_id ?? "kushdo",
  };
}

// "Fade nesër pas 17:00 me Bujarin" → shërbimi, berberi, dita dhe orët e lira në atë interval.
export function useRezervoMeFjale() {
  return useMutation({
    mutationFn: async (p: {
      teksti: string;
      sherbimet: Sherbimi[];
      berberet: AnetariIStafit[];
    }): Promise<RezultatiIRezervimit> => {
      let kerkesa: KerkesaEKuptuar;
      if (aiAktiv) {
        try {
          kerkesa = await thirrAsistentin<KerkesaEKuptuar>({
            veprimi: "rezervo",
            teksti: p.teksti,
            sherbimet: p.sherbimet.map((s) => ({ id: s.id, emri: s.emri })),
            berberet: p.berberet.map((b) => ({ id: b.profili_id, emri: b.emri })),
          });
        } catch (gabimi) {
          // AI është i zënë ose s'përgjigjet: fjalitë e zakonshme kuptohen edhe në telefon.
          kerkesa = kuptoNeTelefon(p.teksti, p.sherbimet, p.berberet);
          if (!kerkesa.e_qarte) throw gabimi;
        }
      } else {
        kerkesa = kuptoNeTelefon(p.teksti, p.sherbimet, p.berberet);
      }

      // Pa shërbim të përmendur merret i pari i Studios (zakonisht prerja klasike).
      const sherbimi =
        p.sherbimet.find((s) => s.id === kerkesa.sherbimi_id) ??
        p.sherbimet[0] ??
        null;
      if (!kerkesa.e_qarte || !sherbimi) return { kerkesa, sherbimi, oret: [] };

      const berberet =
        kerkesa.berberi_id === "kushdo"
          ? p.berberet
          : p.berberet.filter((b) => b.profili_id === kerkesa.berberi_id);
      const kohezgjatja = sherbimi.kohezgjatja_min + sherbimi.pushimi_pas_min;
      const teGjitha = await Promise.all(
        berberet.map(async (b) => {
          const { data, error } = await supabase.rpc("oraret_e_berberit", {
            p_berberi_id: b.profili_id,
            p_data: kerkesa.data,
            p_kohezgjatja_min: kohezgjatja,
          });
          if (error) throw new GabimIAsistentit("rrjeti");
          return ((data ?? []) as OraEBerberit[])
            .filter(
              (o) =>
                o.statusi === "e_lire" &&
                o.ora >= kerkesa.ora_nga &&
                o.ora < kerkesa.ora_deri,
            )
            .map((o) => ({
              berberi: b,
              sherbimi,
              data: kerkesa.data,
              ora: o.ora,
              fillon_me: o.fillon_me,
            }));
        }),
      );
      const oret = teGjitha
        .flat()
        .sort((a, b) => a.fillon_me.localeCompare(b.fillon_me))
        .slice(0, 6);
      return { kerkesa, sherbimi, oret };
    },
  });
}

export type FotojaPerAsistentin = { base64: string; uri: string };

// Selfie me kamerën e përparme ose foto nga galeria, e zvogëluar në 1024 px. null kur anulohet;
// "pa_leje" kur kamera refuzohet.
export async function merrFotonPerAsistentin(
  burimi: "kamera" | "galeria",
): Promise<FotojaPerAsistentin | null | "pa_leje"> {
  let uri: string | undefined;
  if (burimi === "kamera") {
    const leja = await ImagePicker.requestCameraPermissionsAsync();
    if (!leja.granted) return "pa_leje";
    const zgjedhja = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
      cameraType: ImagePicker.CameraType.front,
    });
    uri = zgjedhja.canceled ? undefined : zgjedhja.assets?.[0]?.uri;
  } else {
    // Pa ekranin e prerjes: në iPhone hapet zgjedhësi i ri i fotove, menjëherë dhe pa e eksportuar
    // foton në madhësi të plotë. Fotoja zvogëlohet gjithsesi më poshtë.
    uri = (await merrNgaGaleria({}))?.uri;
  }
  if (!uri) return null;

  const konteksti = ImageManipulator.ImageManipulator.manipulate(uri);
  // Kamera e përparme e ruan foton të pasqyruar ndryshe nga ç'e sheh klienti gjatë selfie-t; e
  // kthejmë që fotoja të duket si në ekran (si në pasqyrë).
  if (burimi === "kamera") konteksti.flip("horizontal");
  konteksti.resize({ width: 1024, height: null });
  const imazhi = await konteksti.renderAsync();
  const rezultati = await imazhi.saveAsync({
    format: ImageManipulator.SaveFormat.JPEG,
    compress: 0.7,
    base64: true,
  });
  if (!rezultati.base64) return null;
  return { base64: rezultati.base64, uri: rezultati.uri };
}

export function useKeshillaEStilit() {
  return useMutation({
    mutationFn: (p: { foto: FotojaPerAsistentin; sherbimet: Sherbimi[] }) =>
      thirrAsistentin<KeshillaEStilit>({
        veprimi: "stili",
        foto: p.foto.base64,
        sherbimet: p.sherbimet.map((s) => ({ id: s.id, emri: s.emri })),
      }),
  });
}

// ── Stafi ────────────────────────────────────────────────────────────

export type TerminiNgaFjalet = {
  e_qarte: boolean;
  emri_klientit: string;
  telefoni: string;
  sherbimi_id: string;
  berberi_id: string;
  data: string;
  ora: string;
  shenime: string;
  kuptova: string;
};

// "Arben, 044 123 456, nesër në 3 fade te Bujari" → formulari i terminit i plotësuar.
export function usePlotesoTerminin() {
  return useMutation({
    mutationFn: (p: {
      teksti: string;
      lokaliId: string;
      sherbimet: Sherbimi[];
      berberet: AnetariIStafit[];
    }) =>
      thirrAsistentin<TerminiNgaFjalet>({
        veprimi: "stafi_termin",
        lokali_id: p.lokaliId,
        teksti: p.teksti,
        sherbimet: p.sherbimet.map((s) => ({ id: s.id, emri: s.emri })),
        berberet: p.berberet.map((b) => ({ id: b.profili_id, emri: b.emri })),
      }),
  });
}

export type Brifingu = {
  permbledhja: string;
  kujdes: string[];
  sugjerimet: string[];
};

// Terminet e ditës dërgohen pa emra klientësh: vetëm ora, shërbimi, berberi dhe statusi. Çmimet s'i merr,
// sepse shumat i llogarit aplikacioni (shih BrifinguIDites).
export function useBrifingu() {
  return useMutation({
    mutationFn: (p: {
      lokaliId: string;
      data: string;
      berberet: string[];
      terminet: {
        ora: string;
        sherbimi: string;
        minuta: number;
        berberi: string;
        statusi: string;
        klienti: string;
      }[];
    }) =>
      thirrAsistentin<Brifingu>({
        veprimi: "brifingu",
        lokali_id: p.lokaliId,
        data: p.data,
        terminet: p.terminet,
        berberet: p.berberet.map((emri, i) => ({
          id: `00000000-0000-0000-0000-${String(i).padStart(12, "0")}`,
          emri,
        })),
      }),
  });
}

// Përgjigje e sugjeruar e pronarit për një vlerësim (vetëm pronari).
export function useSugjeroPergjigje() {
  return useMutation({
    mutationFn: async (p: {
      lokaliId: string;
      yjet: number;
      komenti: string | null;
      sherbimi: string;
    }) => {
      const r = await thirrAsistentin<{ pergjigjja: string }>({
        veprimi: "pergjigje",
        lokali_id: p.lokaliId,
        yjet: p.yjet,
        komenti: p.komenti ?? "",
        sherbimi: p.sherbimi,
      });
      return r.pergjigjja;
    },
  });
}

// Mesazhi për përdoruesin kur asistenti dështon (pa internet, pa çelës, kufiri ditor ...).
export function mesazhiIAsistentit(
  gabimi: unknown,
  t: TFunction,
  online: boolean,
): string {
  if (!online) return t("offline.duhetInterneti");
  const kodi = gabimi instanceof GabimIAsistentit ? gabimi.kodi : "rrjeti";
  return t(`asistenti.gabim_${kodi}` as "asistenti.gabim_rrjeti");
}

// ── Zëri ─────────────────────────────────────────────────────────────

// Regjistrimi i zërit (m4a) dërgohet te Gemini, që e kthen në tekst; teksti pastaj përdoret si
// "Rezervo me fjalë" ose "Shto me fjalë". Regjistrimi nuk ruhet as në telefon pas leximit.
export function useTranskriptoZerin() {
  return useMutation({
    mutationFn: async (uri: string) => {
      const skedari = new File(uri);
      const audio = await skedari.base64();
      try {
        skedari.delete();
      } catch {
        // Skedari i përkohshëm fshihet nga sistemi gjithsesi.
      }
      const r = await thirrAsistentin<{ teksti: string }>({
        veprimi: "transkripto",
        audio,
      });
      return r.teksti;
    },
  });
}
