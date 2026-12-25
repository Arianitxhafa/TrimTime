import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { gjuhaAktuale } from "../i18n";
import { supabase } from "../lib/supabase";

// Serveri (njoftimet push) e lexon gjuhën nga profilet.gjuha, që vendosej vetëm në
// regjistrim. Kur përdoruesi ndryshon gjuhën në aplikacion, ose hyn me gjuhë tjetër, profili
// përditësohet që njoftimet të vijnë në gjuhën që sheh në aplikacion. Email-et janë gjithmonë shqip.
export function useGjuhaNeProfil() {
  const { i18n } = useTranslation();
  const { profili } = useAuth();
  const eDerguara = useRef<string | null>(null);
  const gjuha = gjuhaAktuale();

  useEffect(() => {
    if (!profili || profili.gjuha === undefined || profili.gjuha === gjuha) return;
    const celesi = `${profili.id}:${gjuha}`;
    if (eDerguara.current === celesi) return;
    eDerguara.current = celesi;
    void supabase
      .from("profilet")
      .update({ gjuha })
      .eq("id", profili.id)
      .then(({ error }) => {
        if (error) eDerguara.current = null;
      });
  }, [profili, gjuha, i18n.language]);
}
