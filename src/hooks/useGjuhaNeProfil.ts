import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { gjuhaAktuale } from "../i18n";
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
  const gjuha = gjuhaAktuale();

  useEffect(() => {
    if (!profili?.gjuha) return;
    void perditesoGjuhen(profili.id, profili.gjuha, gjuha);
  }, [profili, gjuha, i18n.language]);
}
