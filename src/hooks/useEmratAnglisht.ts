import { useTranslation } from "react-i18next";
import { useProduktet } from "../api/dyqani";
import { useSherbimet } from "../api/sherbimet";
import { STUDIO_ID } from "../lib/studio";

// Terminet, vlerësimet, porositë dhe analitika vijnë nga serveri vetëm me emrin shqip. Në anglisht
// lista e shërbimeve dhe e produkteve merret që në hapje, që emri të përkthehet edhe në ekranet që
// nuk i lexojnë vetë (p.sh. kur aplikacioni hapet nga një njoftim).
export function useEmratAnglisht(kaHyre: boolean) {
  const { i18n } = useTranslation();
  const duhen = kaHyre && i18n.language === "en";
  useSherbimet(duhen ? STUDIO_ID : undefined);
  useProduktet(duhen);
}
