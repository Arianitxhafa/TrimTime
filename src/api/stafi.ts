import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dergoNjoftimin } from "../lib/njoftimetPush";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { STUDIO_ID } from "../lib/studio";
import type { AnetariIStafit } from "../lib/tipet";
import { celesat } from "./klienti";

export function useStafi(lokaliId: string | undefined) {
  return useQuery({
    queryKey: celesat.stafi(lokaliId ?? ""),
    enabled: Boolean(lokaliId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("stafi_i_lokalit", { p_lokali_id: lokaliId! });
      if (error) throw error;
      return (data ?? []) as AnetariIStafit[];
    },
  });
}

export type KerkesaPerStaf = { profili_id: string; emri: string; krijuar_me: string };

// Kërkesa e berberit te pronari; pa efekt kur është dërguar më parë. Kthen "staf" kur llogaria
// është tashmë në staf dhe s'ka çka të kërkojë.
// Pronarët njoftohen vetëm për kërkesën e re, jo kur dërgohet përsëri.
export async function kerkoStafin() {
  const { data: sesioni } = await supabase.auth.getSession();
  const une = sesioni.session?.user.id;
  const { data: eMeparshme } = await supabase
    .from("kerkesat_e_stafit")
    .select("profili_id")
    .eq("profili_id", une ?? "")
    .maybeSingle();
  const { data, error } = await supabase.rpc("kerko_te_behesh_staf");
  if (error) throw error;
  if (data === "ne_pritje" && !eMeparshme) dergoNjoftimin("stafi", une);
  return data as "staf" | "ne_pritje";
}

export function useKerkoStafin() {
  const klienti = useQueryClient();
  return useMutation({
    mutationFn: kerkoStafin,
    onSettled: () => klienti.invalidateQueries({ queryKey: ["kerkesa-ime"] }),
  });
}

// Gjendja e kërkesës sime. Rifreskohet ndërsa ekrani është i hapur; sapo pronari pranon, rifreskohet
// edhe roli dhe aplikacioni kalon te pjesa e stafit.
export function useKerkesaIme() {
  const klienti = useQueryClient();
  const perdoruesiId = useAuth().sesioni?.user.id;
  return useQuery({
    queryKey: ["kerkesa-ime", perdoruesiId],
    enabled: Boolean(perdoruesiId),
    staleTime: 0,
    refetchInterval: 10_000,
    queryFn: async (): Promise<"ne_pritje" | "staf" | "asnje"> => {
      const kerkesa = await supabase
        .from("kerkesat_e_stafit")
        .select("profili_id")
        .eq("profili_id", perdoruesiId!)
        .maybeSingle();
      if (kerkesa.error) throw kerkesa.error;
      if (kerkesa.data) return "ne_pritje";
      const anetari = await supabase
        .from("anetaret_e_lokalit")
        .select("roli")
        .eq("profili_id", perdoruesiId!)
        .eq("lokali_id", STUDIO_ID)
        .eq("aktiv", true)
        .maybeSingle();
      if (anetari.error) throw anetari.error;
      if (!anetari.data) return "asnje";
      void klienti.invalidateQueries({ queryKey: ["lokali-im"] });
      return "staf";
    },
  });
}

// Kërkesat e hapura; serveri ia kthen vetëm pronarit.
export function useKerkesatPerStaf(eshtePronar: boolean) {
  return useQuery({
    queryKey: ["kerkesat-per-staf"],
    enabled: eshtePronar,
    // Kush e hap Stafin nga njoftimi duhet ta shohë kërkesën menjëherë.
    staleTime: 0,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("kerkesat_per_staf");
      if (error) throw error;
      return (data ?? []) as KerkesaPerStaf[];
    },
  });
}

// Berberët që janë në staf pa llogari; serveri ia kthen vetëm pronarit.
export function useStafiPaLlogari(eshtePronar: boolean) {
  return useQuery({
    queryKey: ["stafi-pa-llogari"],
    enabled: eshtePronar,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("stafi_pa_llogari");
      if (error) throw error;
      return (data ?? []) as { profili_id: string; emri: string }[];
    },
  });
}

// `iVjetri`: berberi pa llogari, vendin dhe terminet e të cilit i merr llogaria e re.
export function useVendosKerkesen() {
  const klienti = useQueryClient();
  return useMutation({
    mutationFn: async ({
      profiliId,
      vendimi,
      iVjetri,
    }: {
      profiliId: string;
      vendimi: "berber" | "pronar" | "refuzo";
      iVjetri?: string;
    }) => {
      const { error } = await supabase.rpc("vendos_kerkesen_per_staf", {
        p_profili_id: profiliId,
        p_vendimi: vendimi,
        ...(iVjetri ? { p_i_vjetri: iVjetri } : {}),
      });
      if (error) throw error;
    },
    onSettled: () => {
      // Terminet mund të kenë kaluar te llogaria e re, ndaj rifreskohet gjithçka.
      void klienti.invalidateQueries();
    },
  });
}

export function useNdryshoAnetarin(lokaliId: string) {
  const klienti = useQueryClient();

  return useMutation({
    mutationFn: async ({ profiliId, aktiv }: { profiliId: string; aktiv: boolean }) => {
      const { error } = await supabase
        .from("anetaret_e_lokalit")
        .update({ aktiv })
        .eq("lokali_id", lokaliId)
        .eq("profili_id", profiliId);
      if (error) throw error;
    },
    onSuccess: () => klienti.invalidateQueries({ queryKey: celesat.stafi(lokaliId) }),
  });
}
