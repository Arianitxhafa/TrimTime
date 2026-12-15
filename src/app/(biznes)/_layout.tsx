import Tabet from "../../components/Tabet";
import { useTranslation } from "react-i18next";
import { useLokaliIm } from "../../api/lokalet";
import { usePromocionet } from "../../api/promocionet";
import { useSherbimet } from "../../api/sherbimet";
import {
  useTerminetELokalit,
  useTerminetLiveILokalit,
} from "../../api/terminet";
import { ikonat } from "../../components/Ikona";
import { dataISO } from "../../lib/datat";

export default function BiznesLayout() {
  const { t } = useTranslation();

  // Rezervimet e sotme që presin konfirmim shfaqen si numër mbi tab-in Sot, në kohë reale.
  const lokaliIm = useLokaliIm();
  const lokaliId = lokaliIm.data?.lokali.id;
  const terminetESotme = useTerminetELokalit(lokaliId, dataISO(new Date()));
  useTerminetLiveILokalit(lokaliId);
  // Shërbimet ngarkohen këtu që emrat e tyre në anglisht të njihen në çdo tab.
  useSherbimet(lokaliId);
  usePromocionet(lokaliId);
  const nePritje = (terminetESotme.data ?? []).filter(
    (x) => x.statusi === "ne_pritje",
  ).length;

  return (
    <Tabet
      tabet={[
        {
          emri: "sot",
          titulli: t("tabs.sot"),
          ikona: ikonat.sot,
          numri: nePritje,
        },
        {
          emri: "klientet",
          titulli: t("tabs.klientet"),
          ikona: ikonat.klientet,
        },
        // Butoni në mes.
        {
          emri: "kalendari",
          titulli: t("tabs.kalendari"),
          ikona: ikonat.kalendar,
        },
        {
          emri: "lokali",
          titulli: t("tabs.lokali"),
          ikona: ikonat.lokali,
        },
        {
          emri: "llogaria",
          titulli: t("tabs.cilesimet"),
          ikona: ikonat.cilesimet,
        },
      ]}
    />
  );
}
