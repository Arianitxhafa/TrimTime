import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { regjistroEmratAnglisht } from "../lib/emratNeGjuhe";
import type { Sherbimi, SherbimiIRi } from "../lib/tipet";
import { celesat } from "./klienti";

const KOLONAT =
  "id, lokali_id, emri, pershkrimi, cmimi_centa, kohezgjatja_min, pushimi_pas_min, aktiv, renditja";

export function useSherbimet(lokaliId: string | undefined) {
  const pyetja = useQuery({
    queryKey: celesat.sherbimet(lokaliId ?? ""),
    enabled: Boolean(lokaliId),
    queryFn: async () => {
      const lexo = (kolonat: string) =>
        supabase
          .from("sherbimet")
          .select(kolonat)
          .eq("lokali_id", lokaliId!)
          .order("renditja")
          .order("krijuar_me");
      let { data, error } = await lexo(
        `${KOLONAT}, emri_en, pershkrimi_en, cmimet_tjera_centa`,
      );
      // 42703: kolona cmimet_tjera_centa nuk ekziston ende (migrimi 20261213090000).
      if (error?.code === "42703")
        ({ data, error } = await lexo(`${KOLONAT}, emri_en, pershkrimi_en`));
      // 42703: kolonat *_en nuk ekzistojnë ende (migrimi 20261209090000 s'është ekzekutuar).
      if (error?.code === "42703") ({ data, error } = await lexo(KOLONAT));
      if (error) throw error;
      const lista = (data ?? []) as unknown as Sherbimi[];
      regjistroEmratAnglisht(lista);
      return lista;
    },
  });
  // Edhe kur të dhënat vijnë nga cache-i i ruajtur (pa queryFn), harta e emrave anglisht mbushet
  // para se ekranet të shfaqin terminet.
  if (pyetja.data) regjistroEmratAnglisht(pyetja.data);
  return pyetja;
}

function useInvalidoSherbimet(lokaliId: string) {
  const klienti = useQueryClient();
  return () => {
    klienti.invalidateQueries({ queryKey: celesat.sherbimet(lokaliId) });
    // Çmimi minimal i lokalit varet nga shërbimet.
    klienti.invalidateQueries({ queryKey: ["lokali-im"] });
    klienti.invalidateQueries({ queryKey: celesat.lokali(lokaliId) });
  };
}

// Krijon një shërbim të ri ose përditëson një ekzistues (kur jepet id).
export function useRuajSherbimin(lokaliId: string) {
  const invalido = useInvalidoSherbimet(lokaliId);

  return useMutation({
    mutationFn: async ({
      id,
      ...sherbimi
    }: SherbimiIRi & { id?: string; renditja?: number }) => {
      const { error } = id
        ? await supabase.from("sherbimet").update(sherbimi).eq("id", id)
        : await supabase
            .from("sherbimet")
            .insert({ ...sherbimi, lokali_id: lokaliId });
      if (error) throw error;
    },
    onSuccess: invalido,
  });
}

export function useFshiSherbimin(lokaliId: string) {
  const invalido = useInvalidoSherbimet(lokaliId);

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sherbimet").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalido,
  });
}
