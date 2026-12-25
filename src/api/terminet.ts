import { AppState } from "react-native";
import type { PostgrestError } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import { useEffect } from "react";
import { eshteOnline } from "../lib/lidhja";
import { dergoKonfirmimin } from "./konfirmimet";
import { shenoVeprimin } from "../lib/njoftimetNeApp";
import { dergoNjoftimin } from "../lib/njoftimetPush";
import { supabase } from "../lib/supabase";
import { bashkoTerminetELokalit, bashkoVizitat } from "../lib/vizitat";
import type {
  CmimiITerminit,
  OraELire,
  StatusiTerminit,
  TerminiIKlientit,
  TerminiILokalit,
} from "../lib/tipet";

const celesat = {
  oraret: (p: object) => ["oraret-e-lira", p] as const,
  teMiat: ["terminet-e-mia"] as const,
  lokalit: (lokaliId: string, data: string) => ["terminet-e-lokalit", lokaliId, data] as const,
};

// Kodet TT00x vijnë nga funksionet e rezervimit në databazë.
export function mesazhiIGabimitTeRezervimit(gabimi: unknown, t: TFunction): string {
  switch ((gabimi as PostgrestError | null)?.code) {
    case "TT001":
      return t("rezervimi.gabimOraZene");
    case "TT002":
      return t("rezervimi.gabimAfati");
    case "TT003":
      return t("rezervimi.gabimNukMundet");
    case "TT004":
      return t("rezervimi.gabimLokali");
    case "TT005":
      return t("vleresimet.gabimNukMundet");
    case "TT006":
      return t("besnikeria.gabimPaShperblim");
    case "TT013":
      return t("rezervimi.gabimNjeNeDite");
    case "TT009":
      return t("rezervimi.gabimAprovimi");
    case "TT007":
      return t("qr.checkInPaTermin");
    default:
      return eshteOnline() ? t("pergjithshme.gabimPapritur") : t("offline.duhetInterneti");
  }
}

type ParametratEOrareve = {
  lokaliId: string;
  sherbimiId: string | null;
  data: string;
  berberiId: string | null;
  perjashtoTerminin?: string;
  perStafin?: boolean;
};

export function useOraretELira(p: ParametratEOrareve) {
  return useQuery({
    queryKey: celesat.oraret(p),
    enabled: Boolean(p.sherbimiId),
    staleTime: 15_000,
    // Oraret mund t'i zërë dikush tjetër; rifreskohen rregullisht ndërsa ekrani është i hapur.
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("oraret_e_lira", {
        p_lokali_id: p.lokaliId,
        p_sherbimi_id: p.sherbimiId!,
        p_data: p.data,
        p_berberi_id: p.berberiId,
        p_perjashto_terminin: p.perjashtoTerminin ?? null,
        p_per_stafin: p.perStafin ?? false,
      });
      if (error) throw error;
      return (data ?? []) as OraELire[];
    },
  });
}

// Oraret e lira për gjithë vizitën e klientit (të gjitha shërbimet e rezervuara bashkë), me të njëjtin
// berber; vizita vetë nuk e bllokon orën e saj.
export function useOraretEVizites(terminiId: string, data: string) {
  return useQuery({
    queryKey: ["oraret-e-lira", "vizita", terminiId, data],
    staleTime: 15_000,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data: oret, error } = await supabase.rpc("oraret_per_viziten", {
        p_termini_id: terminiId,
        p_data: data,
      });
      if (error) throw error;
      return (oret ?? []) as OraELire[];
    },
  });
}

// Oraret ku stafi mund ta zhvendosë terminin me të gjitha shërbimet e tij, te berberi i zgjedhur.
export function useOraretEZhvendosjes(terminiId: string, data: string, berberiId: string) {
  return useQuery({
    queryKey: ["oraret-e-lira", "zhvendosja", terminiId, data, berberiId],
    staleTime: 15_000,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data: oret, error } = await supabase.rpc("oraret_per_zhvendosje", {
        p_termini_id: terminiId,
        p_data: data,
        p_berberi_id: berberiId,
      });
      if (error) throw error;
      return (oret ?? []) as OraELire[];
    },
  });
}

function useInvalidoTerminet() {
  const klienti = useQueryClient();
  return () => {
    klienti.invalidateQueries({ queryKey: ["oraret-e-lira"] });
    klienti.invalidateQueries({ queryKey: celesat.teMiat });
    klienti.invalidateQueries({ queryKey: ["terminet-e-lokalit"] });
    klienti.invalidateQueries({ queryKey: ["terminet-e-periudhes"] });
    klienti.invalidateQueries({ queryKey: ["klientet"] });
    klienti.invalidateQueries({ queryKey: ["analitika"] });
    klienti.invalidateQueries({ queryKey: ["besnikeria"] });
    klienti.invalidateQueries({ queryKey: ["lista-e-pritjes"] });
  };
}

type Rezervimi = {
  lokaliId: string;
  sherbimiId: string;
  fillonMe: string;
  berberiId: string | null;
  shenime: string | null;
};

export function useRezervoTermin() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    mutationFn: async (r: Rezervimi) => {
      const { data, error } = await supabase.rpc("rezervo_termin", {
        p_lokali_id: r.lokaliId,
        p_sherbimi_id: r.sherbimiId,
        p_fillon_me: r.fillonMe,
        p_berberi_id: r.berberiId,
        p_shenime: r.shenime,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (id) => {
      dergoKonfirmimin("termin", id);
      dergoNjoftimin("kerkese", id);
    },
    // Edhe kur dështon (p.sh. ora u zu), oraret duhet të rifreskohen.
    onSettled: invalido,
  });
}

export function useTerminetEMia() {
  return useQuery({
    queryKey: celesat.teMiat,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("terminet_e_mia");
      if (error) throw error;
      return (data ?? []) as TerminiIKlientit[];
    },
    // Një kartë për vizitë, edhe kur janë rezervuar disa shërbime bashkë.
    select: (terminet) => bashkoVizitat(terminet),
  });
}

export function useAnuloTerminin() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    mutationFn: async (terminiId: string) => {
      shenoVeprimin([terminiId]);
      const { error } = await supabase.rpc("anulo_terminin", { p_termini_id: terminiId });
      if (error) throw error;
    },
    // Berberi merr njoftim dhe email që ora u lirua.
    onSuccess: (_, terminiId) => dergoNjoftimin("anulim", terminiId),
    onSettled: invalido,
  });
}

export function useRiplanifikoTerminin() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    mutationFn: async ({ terminiId, fillonMe }: { terminiId: string; fillonMe: string }) => {
      shenoVeprimin([terminiId]);
      const { error } = await supabase.rpc("riplanifiko_terminin", {
        p_termini_id: terminiId,
        p_fillon_me: fillonMe,
      });
      if (error) throw error;
    },
    // Berberi merr njoftim dhe email me orën e re.
    onSuccess: (_, { terminiId }) => dergoNjoftimin("ndryshim", terminiId),
    onSettled: invalido,
  });
}

export function useTerminetELokalit(lokaliId: string | undefined, data: string) {
  return useQuery({
    queryKey: celesat.lokalit(lokaliId ?? "", data),
    enabled: Boolean(lokaliId),
    queryFn: async () => {
      const { data: rreshtat, error } = await supabase.rpc("terminet_e_lokalit", {
        p_lokali_id: lokaliId!,
        p_data: data,
      });
      if (error) throw error;
      return (rreshtat ?? []) as TerminiILokalit[];
    },
    select: (terminet) => bashkoTerminetELokalit(terminet),
  });
}

export function useNdryshoStatusin() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    // `nga`: statusi që sheh stafi. Të gjitha shërbimet e terminit ndryshojnë me një kërkesë të vetme;
    // ato që kanë ecur ndërkohë përpara (p.sh. të përfunduara) nuk preken. RLS e lejon për stafin.
    mutationFn: async ({ idte, nga, statusi }: { idte: string[]; nga: StatusiTerminit; statusi: StatusiTerminit }) => {
      shenoVeprimin(idte);
      const { data, error } = await supabase
        .from("terminet")
        .update({ statusi })
        .in("id", idte)
        .in("statusi", statusi === "anuluar" ? ["ne_pritje", "konfirmuar"] : [nga])
        .select("id");
      if (error) throw error;
      // Dikush tjetër (klienti ose një berber) e ka ndryshuar ndërkohë.
      if (!data?.length) throw { code: "TT003" };
      return data[0].id as string;
    },
    // Klienti merr një njoftim të vetëm kur stafi e konfirmon ose e refuzon terminin.
    onSuccess: (id, { statusi }) => {
      if (statusi === "konfirmuar" || statusi === "anuluar") dergoNjoftimin("statusi", id);
    },
    onSettled: invalido,
  });
}

// Pagesa bëhet në lokal, vetëm me para në dorë; `paguar: false` e zhbën shënimin.
export function useRegjistroPagesen() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    mutationFn: async ({ terminiId, paguar }: { terminiId: string; paguar: boolean }) => {
      const { error } = await supabase.rpc("regjistro_pagesen", { p_termini_id: terminiId, p_menyra: paguar ? "kesh" : null });
      if (error) throw error;
    },
    onSettled: invalido,
  });
}

export function usePerdorShperblimin() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    mutationFn: async ({ terminiId, perdor }: { terminiId: string; perdor: boolean }) => {
      const { error } = await supabase.rpc("perdor_shperblimin", { p_termini_id: terminiId, p_perdor: perdor });
      if (error) throw error;
    },
    onSettled: invalido,
  });
}

// Çmimi me promocionin e orës së zgjedhur, i llogaritur në server si gjatë rezervimit.
export function useCmimiITerminit(lokaliId: string, sherbimiId: string | null, fillonMe: string | null) {
  return useQuery({
    queryKey: ["cmimi-i-terminit", lokaliId, sherbimiId, fillonMe],
    enabled: Boolean(sherbimiId && fillonMe),
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("cmimi_i_terminit", { p_lokali_id: lokaliId, p_sherbimi_id: sherbimiId!, p_fillon_me: fillonMe! })
        .maybeSingle<CmimiITerminit>();
      if (error) throw error;
      return data;
    },
  });
}

type TerminINgaStafi = {
  lokaliId: string;
  sherbimiId: string;
  fillonMe: string;
  berberiId: string;
  emriKlientit: string;
  telefoni: string | null;
  shenime: string | null;
};

export function useShtoTerminNgaStafi() {
  const invalido = useInvalidoTerminet();
  return useMutation({
    mutationFn: async (r: TerminINgaStafi) => {
      const { data, error } = await supabase.rpc("shto_termin_nga_stafi", {
        p_lokali_id: r.lokaliId,
        p_sherbimi_id: r.sherbimiId,
        p_fillon_me: r.fillonMe,
        p_berberi_id: r.berberiId,
        p_emri_klientit: r.emriKlientit,
        p_telefoni: r.telefoni,
        p_shenime: r.shenime,
      });
      if (error) throw error;
      return data as string;
    },
    onSettled: invalido,
  });
}

// Rifreskon terminet e lokalit sa herë që dikush rezervon, anulon ose ndryshon një termin.
// Thirret një herë, te _layout i biznesit, që mbetet i hapur nën të gjitha ekranet e stafit.
export function useTerminetLiveILokalit(lokaliId: string | undefined) {
  const klienti = useQueryClient();

  useEffect(() => {
    if (!lokaliId) return;
    const rifresko = () => {
      klienti.invalidateQueries({ queryKey: ["terminet-e-lokalit", lokaliId] });
      klienti.invalidateQueries({ queryKey: ["terminet-e-periudhes", lokaliId] });
      klienti.invalidateQueries({ queryKey: ["klientet", lokaliId] });
      klienti.invalidateQueries({ queryKey: ["analitika", lokaliId] });
      klienti.invalidateQueries({ queryKey: ["oraret-e-lira"] });
    };
    const kanali = supabase
      .channel(`terminet-${lokaliId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "terminet", filter: `lokali_id=eq.${lokaliId}` },
        rifresko,
      )
      .subscribe();
    // Në sfond telefoni e ndërpret lidhjen live, ndaj ndryshimet e humbura merren sapo hapet sërish.
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") rifresko();
    });

    return () => {
      abonimi.remove();
      supabase.removeChannel(kanali);
    };
  }, [lokaliId, klienti]);
}

// Te klienti: konfirmimi ose anulimi nga stafi shihet menjëherë. Thirret një herë, te _layout i klientit.
export function useTerminetLiveTeKlientit(perdoruesiId: string | undefined) {
  const klienti = useQueryClient();

  useEffect(() => {
    if (!perdoruesiId) return;
    const rifresko = () => void klienti.invalidateQueries({ queryKey: celesat.teMiat });
    const kanali = supabase
      .channel(`terminet-e-mia-${perdoruesiId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "terminet", filter: `klienti_id=eq.${perdoruesiId}` },
        rifresko,
      )
      .subscribe();
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") rifresko();
    });

    return () => {
      abonimi.remove();
      void supabase.removeChannel(kanali);
    };
  }, [perdoruesiId, klienti]);
}
