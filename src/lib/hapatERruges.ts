import { adresaNeGjuhe } from "./emratNeGjuhe";
import type { HapiIRruges } from "../api/udhezimet";
import { ikonat, type EmriIkones } from "../components/Ikona";

// Teksti dhe ikona e një hapi të rrugës, për navigimin dhe për listën e hapave.

// Përkthyesi i thjeshtuar për funksionet ndihmëse jashtë komponentit.
export type Perkthyesi = (
  celesi: string,
  opsionet?: Record<string, string | number>,
) => string;

const DREJTIMET: Record<string, string> = {
  left: "uMajtas",
  right: "uDjathtas",
  "slight left": "uLehteMajtas",
  "slight right": "uLehteDjathtas",
  "sharp left": "uFortMajtas",
  "sharp right": "uFortDjathtas",
  straight: "uDrejt",
  uturn: "uKthehuPrapa",
};

const RRETHRROTULLIMET = [
  "roundabout",
  "rotary",
  "exit roundabout",
  "exit rotary",
];

function eshteRrethrrotullim(lloji: string): boolean {
  return RRETHRROTULLIMET.includes(lloji);
}

export function tekstiIHapit(h: HapiIRruges, t: Perkthyesi): string {
  if (h.lloji === "arrive") return t("harta.uArrin");
  let baza: string;
  if (h.lloji === "depart") baza = t("harta.uNisu");
  else if (eshteRrethrrotullim(h.lloji))
    baza = h.dalja
      ? t("harta.uRrethrrotullim", { dalja: h.dalja })
      : t("harta.uRrethrrotullimPaDalje");
  else baza = t(`harta.${DREJTIMET[h.drejtimi ?? "straight"] ?? "uDrejt"}`);
  return h.rruga
    ? t("harta.uNeRruge", { udhezimi: baza, rruga: adresaNeGjuhe(h.rruga) })
    : baza;
}

export function ikonaEHapit(h: HapiIRruges): EmriIkones {
  if (h.lloji === "arrive") return ikonat.flamuri;
  if (h.lloji === "depart") return ikonat.nisja;
  if (eshteRrethrrotullim(h.lloji)) return ikonat.rrethrrotullim;
  switch (h.drejtimi) {
    case "left":
    case "sharp left":
      return ikonat.kthesaMajtas;
    case "slight left":
      return ikonat.lehteMajtas;
    case "right":
    case "sharp right":
      return ikonat.kthesaDjathtas;
    case "slight right":
      return ikonat.lehteDjathtas;
    case "uturn":
      return ikonat.kthesaU;
    default:
      return ikonat.drejt;
  }
}
