import Constants, { ExecutionEnvironment } from "expo-constants";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AppState } from "react-native";
import { formatoDaten } from "../lib/datat";
import { njoftoMenjehere } from "../lib/kujtesat";
import { eBeraNgaKyTelefon, ndryshimetETermineve, type LlojiINjoftimit } from "../lib/njoftimetNeApp";
import type { StatusiTerminit } from "../lib/tipet";

type Termini = {
  id: string;
  idte?: string[];
  statusi: StatusiTerminit;
  fillon_me: string;
  data_lokale: string;
  ora_lokale: string;
  berberi_emri: string;
  klienti_emri?: string;
};

const TITUJT = {
  stafi: {
    kerkese: "njoftimetNeApp.kerkese",
    ndryshim: "njoftimetNeApp.ndryshim",
    anulim: "njoftimetNeApp.anulim",
    konfirmim: "njoftimetNeApp.konfirmim",
  },
  klienti: {
    kerkese: "njoftimetNeApp.kerkese",
    ndryshim: "njoftimetNeApp.ndryshim",
    anulim: "njoftimetNeApp.anulimKlienti",
    konfirmim: "njoftimetNeApp.konfirmim",
  },
} as const satisfies Record<string, Record<LlojiINjoftimit, string>>;

// Në Expo Go njoftimi push nuk shfaqet kur aplikacioni është i hapur. Atëherë e shfaq telefoni vetë,
// sapo lista e termineve tregon një ndryshim. Në APK push-i shfaqet edhe me aplikacion të hapur,
// ndaj atje kjo nuk bën asgjë dhe njoftimi nuk vjen dy herë.
const NE_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export function useNjoftimetNeApp(
  kush: "stafi" | "klienti",
  terminet: Termini[] | undefined,
  lexuarMe: number,
) {
  const { t } = useTranslation();
  const iFundit = useRef<{ terminet: Termini[]; lexuarMe: number } | null>(null);
  const hapurQe = useRef(0);

  useEffect(() => {
    hapurQe.current = Date.now();
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") hapurQe.current = Date.now();
    });
    return () => abonimi.remove();
  }, []);

  useEffect(() => {
    if (!NE_EXPO_GO || !terminet) return;
    const para = iFundit.current;
    iFundit.current = { terminet, lexuarMe };
    // Krahasohen vetëm dy lexime që nga hapja: çka ndodhi me aplikacion të mbyllur e solli push-i.
    if (!para || para.lexuarMe < hapurQe.current || AppState.currentState !== "active") return;
    for (const { lloji, termini } of ndryshimetETermineve(para.terminet, terminet, kush, eBeraNgaKyTelefon)) {
      const kur = `${formatoDaten(termini.data_lokale, t)}, ${termini.ora_lokale}`;
      void njoftoMenjehere(
        t(TITUJT[kush][lloji]),
        [termini.klienti_emri, kur, termini.berberi_emri].filter(Boolean).join(" · "),
        kush === "stafi" ? "/sot" : "/terminet-e-mia",
      );
    }
  }, [terminet, lexuarMe, kush, t]);
}
