import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { regjistroEmratAnglisht } from "../lib/emratNeGjuhe";
import { shkurtoOren } from "../lib/formatimi";
import { supabase } from "../lib/supabase";
import type { Promocioni, PromocioniIRi } from "../lib/tipet";

const KOLONAT = "id, lokali_id, titulli, perqindja, sherbimi_id, ditet, ora_nga, ora_deri, vlen_nga, vlen_deri, aktiv";

// Për klientin RLS kthen vetëm promocionet aktive; stafi i sheh të gjitha.
// Titujt anglisht regjistrohen në hartën shqip → anglisht, sepse funksionet e çmimit dhe terminet
// e kthejnë titullin e promocionit vetëm në shqip.
function regjistroTitujt(lista: Promocioni[]) {
  regjistroEmratAnglisht(lista.map((p) => ({ emri: p.titulli, emri_en: p.titulli_en })));
}

export function usePromocionet(lokaliId: string | undefined) {
  const pyetja = useQuery({
    queryKey: ["promocionet", lokaliId],
    enabled: Boolean(lokaliId),
    queryFn: async () => {
      const lexo = (kolonat: string) =>
        supabase
          .from("promocionet")
          .select(kolonat)
          .eq("lokali_id", lokaliId!)
          .order("aktiv", { ascending: false })
          .order("perqindja", { ascending: false });
      let { data, error } = await lexo(`${KOLONAT}, titulli_en`);
      // 42703: kolona titulli_en nuk ekziston ende (migrimi 20261211090000 s'është ekzekutuar).
      if (error?.code === "42703") ({ data, error } = await lexo(KOLONAT));
      if (error) throw error;
      const lista = ((data ?? []) as unknown as Promocioni[]).map((p) => ({
        ...p,
        ora_nga: p.ora_nga ? shkurtoOren(p.ora_nga) : null,
        ora_deri: p.ora_deri ? shkurtoOren(p.ora_deri) : null,
      }));
      regjistroTitujt(lista);
      return lista;
    },
  });
  if (pyetja.data) regjistroTitujt(pyetja.data);
  return pyetja;
}

function useInvalidoPromocionet(lokaliId: string) {
  const klienti = useQueryClient();
  return () => {
    klienti.invalidateQueries({ queryKey: ["promocionet", lokaliId] });
    klienti.invalidateQueries({ queryKey: ["cmimi-i-terminit"] });
    klienti.invalidateQueries({ queryKey: ["lokali-im"] });
    klienti.invalidateQueries({ queryKey: ["lokali", lokaliId] });
    klienti.invalidateQueries({ queryKey: ["lokalet-prane"] });
  };
}

export function useRuajPromocionin(lokaliId: string) {
  const invalido = useInvalidoPromocionet(lokaliId);
  return useMutation({
    mutationFn: async ({ id, ...promocioni }: PromocioniIRi & { id?: string }) => {
      const { error } = id
        ? await supabase.from("promocionet").update(promocioni).eq("id", id)
        : await supabase.from("promocionet").insert({ ...promocioni, lokali_id: lokaliId });
      if (error) throw error;
    },
    onSuccess: invalido,
  });
}

export function useFshiPromocionin(lokaliId: string) {
  const invalido = useInvalidoPromocionet(lokaliId);
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("promocionet").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalido,
  });
}
