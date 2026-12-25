import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { dergoKonfirmimin } from "./konfirmimet";
import { dergoNjoftimin } from "../lib/njoftimetPush";
import { supabase } from "../lib/supabase";
import type { CmimiITerminit, Sherbimi } from "../lib/tipet";
import { oratEFillimit } from "../lib/vizitat";

export type StatusiIOres = "e_lire" | "ne_pritje" | "e_rezervuar" | "pa_vend" | "pushim" | "kaluar";

export type OraEBerberit = {
  fillon_me: string;
  ora: string;
  statusi: StatusiIOres;
};

// Të gjitha orët e ditës së një berberi (çdo 30 min), me statusin e secilës, për kohëzgjatjen e
// shërbimeve të zgjedhura. Rifreskohen shpesh: dikush tjetër mund ta zërë orën ndërkohë.
export function useOraretEBerberit(berberiId: string | undefined, data: string, kohezgjatjaMin: number) {
  return useQuery({
    queryKey: ["oraret-e-berberit", berberiId, data, kohezgjatjaMin],
    enabled: Boolean(berberiId) && kohezgjatjaMin > 0,
    staleTime: 10_000,
    refetchInterval: 30_000,
    // Orët e mëparshme mbahen në ekran vetëm kur ndryshon kohëzgjatja. Për një ditë ose berber tjetër
    // jo: klienti do të prekte një orë të ditës së vjetër dhe do të rezervonte ditën e gabuar.
    placeholderData: (meParshme, pyetjaEMeparshme) =>
      pyetjaEMeparshme?.queryKey[1] === berberiId && pyetjaEMeparshme?.queryKey[2] === data
        ? meParshme
        : undefined,
    queryFn: async () => {
      const { data: oret, error } = await supabase.rpc("oraret_e_berberit", {
        p_berberi_id: berberiId!,
        p_data: data,
        p_kohezgjatja_min: kohezgjatjaMin,
      });
      if (error) throw error;
      return (oret ?? []) as OraEBerberit[];
    },
  });
}

// Totali me promocionet, i llogaritur në server për secilin shërbim në orën e vet. Derisa të vijë
// përgjigjja (ose kur dështon) kthehet null dhe ekrani tregon çmimin bazë.
export function useTotaliIRezervimit(
  lokaliId: string,
  sherbimet: Pick<Sherbimi, "id" | "kohezgjatja_min" | "pushimi_pas_min">[],
  fillonMe: string | null,
): number | null {
  const fillimet = fillonMe ? oratEFillimit(sherbimet, fillonMe) : [];
  return useQueries({
    queries: fillimet.map((koha, i) => ({
      queryKey: ["cmimi-i-terminit", lokaliId, sherbimet[i].id, koha],
      staleTime: 60_000,
      queryFn: async () => {
        const { data, error } = await supabase
          .rpc("cmimi_i_terminit", { p_lokali_id: lokaliId, p_sherbimi_id: sherbimet[i].id, p_fillon_me: koha })
          .maybeSingle<CmimiITerminit>();
        if (error) throw error;
        return data;
      },
    })),
    combine: (cmimet) =>
      cmimet.length > 0 && cmimet.every((c) => c.data)
        ? cmimet.reduce((shuma, c) => shuma + (c.data?.cmimi_centa ?? 0), 0)
        : null,
  });
}

export type RezervimiMeSherbime = {
  berberiId: string;
  sherbimet: string[];
  fillonMe: string;
  shenime: string | null;
};

// Rezervon shërbimet njëri pas tjetrit te i njëjti berber. Çmimi dhe zbritjet llogariten në server.
export function useRezervoMeSherbime() {
  const klienti = useQueryClient();
  return useMutation({
    mutationFn: async (r: RezervimiMeSherbime) => {
      const { data, error } = await supabase.rpc("rezervo_me_sherbime", {
        p_berberi_id: r.berberiId,
        p_sherbimet: r.sherbimet,
        p_fillon_me: r.fillonMe,
        p_shenime: r.shenime,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (id) => {
      dergoKonfirmimin("termin", id);
      dergoNjoftimin("kerkese", id);
    },
    // Edhe kur dështon (p.sh. ora u zu), oraret rifreskohen.
    onSettled: () => {
      klienti.invalidateQueries({ queryKey: ["oraret-e-berberit"] });
      klienti.invalidateQueries({ queryKey: ["terminet-e-mia"] });
    },
  });
}
