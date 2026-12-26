import { changeLanguage } from "i18next";
import { useEffect, useRef } from "react";
import { gjuhaAktuale } from "../i18n";
import { useSot } from "./useSot";

// Datat shkruhen "Sot" ose "Nesër" nga formatoDaten(data, t), dhe React Compiler i ruan derisa
// ndryshon `t`. Kur ndërron dita, gjuha caktohet sërish: çdo ekran merr një `t` të re.
export function useDitaERe() {
  const sot = useSot();
  const eFundit = useRef(sot);
  useEffect(() => {
    if (eFundit.current === sot) return;
    eFundit.current = sot;
    void changeLanguage(gjuhaAktuale());
  }, [sot]);
}
