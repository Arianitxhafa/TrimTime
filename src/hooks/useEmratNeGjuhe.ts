import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  adresaNeGjuhe,
  degjoEmrat,
  emriNeGjuhe,
  pershkrimiNeGjuhe,
  qytetiNeGjuhe,
  versioniIEmrave,
} from "../lib/emratNeGjuhe";

// Funksione të reja për çdo gjuhë dhe version të emrave. React Compiler e ruan tekstin e llogaritur
// derisa ndryshojnë vlerat hyrëse; me funksionet e importuara ndërrimi i gjuhës s'do ta ndryshonte.
function krijo(_gjuha: string, _versioni: number) {
  return {
    emriNeGjuhe: (emri: string, emriEn?: string | null) => emriNeGjuhe(emri, emriEn),
    pershkrimiNeGjuhe: (p: string | null, pEn?: string | null) => pershkrimiNeGjuhe(p, pEn),
    qytetiNeGjuhe: (qyteti: string) => qytetiNeGjuhe(qyteti),
    adresaNeGjuhe: (adresa: string, qyteti?: string) => adresaNeGjuhe(adresa, qyteti),
  };
}

// Emrat, përshkrimet dhe adresa nga baza, në gjuhën e zgjedhur. Çdo komponent që i shfaq e përdor këtë
// hook, jo funksionet e lib/emratNeGjuhe drejtpërdrejt.
export function useEmratNeGjuhe() {
  const { i18n } = useTranslation();
  const versioni = useSyncExternalStore(degjoEmrat, versioniIEmrave, versioniIEmrave);
  return krijo(i18n.language, versioni);
}
