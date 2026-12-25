import i18n from "i18next";

export type Gjuha = "sq" | "en";

export function eshteGjuhe(vlera: string | null | undefined): vlera is Gjuha {
  return vlera === "sq" || vlera === "en";
}

// Gjuha e tanishme, pa ngarkuar përkthimet dhe ruajtjen (i18n/index): e përdorin edhe funksionet e
// thjeshta të datave dhe numrave.
export function gjuhaAktuale(): Gjuha {
  return eshteGjuhe(i18n.language) ? i18n.language : "sq";
}
