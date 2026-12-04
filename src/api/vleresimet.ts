import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Vleresimi } from "../lib/tipet";

const FAQJA = 20;

export function useVleresimetELokalit(lokaliId: string | undefined) {
  return useInfiniteQuery({
    queryKey: ["vleresimet", lokaliId],
    enabled: Boolean(lokaliId),
    initialPageParam: 0,
    getNextPageParam: (faqjaEFundit: Vleresimi[], faqet) =>
      faqjaEFundit.length < FAQJA ? undefined : faqet.length * FAQJA,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc("vleresimet_e_lokalit", {
        p_lokali_id: lokaliId!,
        p_limit: FAQJA,
        p_offset: pageParam,
      });
      if (error) throw error;
      return (data ?? []) as Vleresimi[];
    },
  });
}

function useInvalidoVleresimet() {
  const klienti = useQueryClient();
  return () => {
    klienti.invalidateQueries({ queryKey: ["vleresimet"] });
    klienti.invalidateQueries({ queryKey: ["terminet-e-mia"] });
    klienti.invalidateQueries({ queryKey: ["lokali"] });
    klienti.invalidateQueries({ queryKey: ["lokali-im"] });
    klienti.invalidateQueries({ queryKey: ["lokalet-prane"] });
  };
}

export function useVleresoTerminin() {
  const invalido = useInvalidoVleresimet();
  return useMutation({
    mutationFn: async ({
      terminiId,
      yjet,
      komenti,
    }: {
      terminiId: string;
      yjet: number;
      komenti: string;
    }) => {
      const { error } = await supabase.rpc("vlereso_terminin", {
        p_termini_id: terminiId,
        p_yjet: yjet,
        p_komenti: komenti.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: invalido,
  });
}

// Pronari i përgjigjet një vlerësimi; teksti bosh e heq përgjigjen.
export function usePergjigjuVleresimit() {
  const invalido = useInvalidoVleresimet();
  return useMutation({
    mutationFn: async ({
      vleresimiId,
      pergjigjja,
    }: {
      vleresimiId: string;
      pergjigjja: string;
    }) => {
      const { error } = await supabase.rpc("pergjigju_vleresimit", {
        p_vleresimi_id: vleresimiId,
        p_pergjigjja: pergjigjja,
      });
      if (error) throw error;
    },
    onSuccess: invalido,
  });
}

// Vlerësimet nga profili i Studios në Google Maps, të shfaqura me etiketën "Google".
export type VleresimiNgaGoogle = {
  id: string;
  emri: string;
  yjet: number;
  teksti: string | null;
  data: string;
};

export function useVleresimetNgaGoogle(lokaliId: string | undefined) {
  return useQuery({
    queryKey: ["vleresimet-google", lokaliId],
    enabled: Boolean(lokaliId),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vleresimet_nga_google")
        .select("id, emri, yjet, teksti, data")
        .eq("lokali_id", lokaliId!)
        .order("data", { ascending: false });
      // Pa tabelën (para migrimit) ose pa internet: gabim, që lista bosh të mos ruhet si e saktë;
      // ekranet përdorin `data ?? []`, ndaj seksioni thjesht nuk shfaqet.
      if (error) throw error;
      return (data ?? []) as VleresimiNgaGoogle[];
    },
  });
}

// Mesatarja dhe numri i të gjitha vlerësimeve: ato në aplikacion (nga lokali) dhe ato nga Google.
export function permbledhjaEVleresimeve(
  lokali:
    | { vleresimi_mesatar: number | null; nr_vleresimeve: number }
    | null
    | undefined,
  ngaGoogle: VleresimiNgaGoogle[],
): { mesatarja: number; numri: number } | null {
  const numriApp =
    lokali?.vleresimi_mesatar != null ? lokali.nr_vleresimeve : 0;
  const shumaApp =
    numriApp > 0 ? Number(lokali!.vleresimi_mesatar) * numriApp : 0;
  const numri = numriApp + ngaGoogle.length;
  if (numri === 0) return null;
  const shuma = shumaApp + ngaGoogle.reduce((s, v) => s + v.yjet, 0);
  return { mesatarja: shuma / numri, numri };
}
