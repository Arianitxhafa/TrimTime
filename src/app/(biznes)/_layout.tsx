import Tabet from "../../components/Tabet";
import { useTranslation } from "react-i18next";
import { useNdryshimetEAfert, useTerminetPerNjoftim } from "../../api/biznesi";
import { useLokaliIm } from "../../api/lokalet";
import { usePromocionet } from "../../api/promocionet";
import { useSherbimet } from "../../api/sherbimet";
import { useTerminetLiveILokalit } from "../../api/terminet";
import { ikonat } from "../../components/Ikona";
import { useAuth } from "../../context/AuthContext";
import { useNjoftimetNeApp } from "../../hooks/useNjoftimetNeApp";

export default function BiznesLayout() {
  const { t } = useTranslation();

  // Rezervimet e ardhshme (të çdo dite) që presin konfirmim shfaqen si numër mbi tab-in Sot, në kohë reale.
  const lokaliIm = useLokaliIm();
  const lokaliId = lokaliIm.data?.lokali.id;
  useTerminetLiveILokalit(lokaliId);
  const { sesioni } = useAuth();
  const perNjoftim = useTerminetPerNjoftim(lokaliId, sesioni?.user.id, lokaliIm.data?.roli === "pronar");
  useNjoftimetNeApp("stafi", perNjoftim.terminet, perNjoftim.lexuarMe);
  // Shërbimet ngarkohen këtu që emrat e tyre në anglisht të njihen në çdo tab.
  useSherbimet(lokaliId);
  usePromocionet(lokaliId);
  const nePritje = useNdryshimetEAfert(lokaliId).filter(
    (x) => x.statusi === "ne_pritje",
  ).length;

  return (
    <Tabet
      meFoto="lokali"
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
