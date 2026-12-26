import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { eshteGjuhe } from "../i18n/gjuha";
import { krijoGjuhenNeServer } from "../lib/gjuhaNeServer";
import { supabase } from "../lib/supabase";

const perditesoGjuhen = krijoGjuhenNeServer(async (id, gjuha) => {
  const { error } = await supabase.from("profilet").update({ gjuha }).eq("id", id);
  return !error;
});

// Serveri (email-et dhe njoftimet) e lexon gjuhën nga profilet.gjuha. Kur përdoruesi ndryshon gjuhën
// në aplikacion, ose hyn me gjuhë tjetër, profili përditësohet që email-et të vijnë në atë gjuhë.
export function useGjuhaNeProfil() {
  const { i18n } = useTranslation();
  const { profili } = useAuth();
  // Nga i18n, jo nga gjuhaAktuale(): React Compiler do ta ruante gjuhën e hapjes.
  const gjuha = i18n.language;

  useEffect(() => {
    if (!profili?.gjuha || !eshteGjuhe(gjuha)) return;
    void perditesoGjuhen(profili.id, profili.gjuha, gjuha);
  }, [profili, gjuha]);
}
