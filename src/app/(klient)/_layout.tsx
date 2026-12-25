import { useQueryClient } from "@tanstack/react-query";
import Tabet from "../../components/Tabet";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useListaEPritjesLive } from "../../api/listaEPritjes";
import { useLokali } from "../../api/lokalet";
import { usePromocionet } from "../../api/promocionet";
import { useSherbimet } from "../../api/sherbimet";
import { useTerminetEMia, useTerminetLiveTeKlientit } from "../../api/terminet";
import { STUDIO_ID } from "../../lib/studio";
import { ikonat } from "../../components/Ikona";
import { useAuth } from "../../context/AuthContext";
import { useShporta } from "../../context/ShportaContext";
import { useNjoftimetNeApp } from "../../hooks/useNjoftimetNeApp";
import { formatoDatenNeFjali } from "../../lib/datat";
import { njoftoOrenELire } from "../../lib/kujtesat";
import type { NeListenEPritjes } from "../../lib/tipet";

export default function KlientLayout() {
  const { t } = useTranslation();
  const klienti = useQueryClient();
  const { numri } = useShporta();
  // Shërbimet, Studio dhe promocionet ngarkohen këtu që tekstet e tyre në anglisht (emrat,
  // shpërblimi i besnikërisë, titujt e ofertave) të njihen në çdo tab.
  useSherbimet(STUDIO_ID);
  useLokali(STUDIO_ID);
  usePromocionet(STUDIO_ID);
  // Përgjigjja e stafit (konfirmimi ose anulimi) vjen drejtpërdrejt.
  const { sesioni } = useAuth();
  const teMiat = useTerminetEMia();
  useTerminetLiveTeKlientit(sesioni?.user.id);
  useNjoftimetNeApp("klienti", teMiat.data, teMiat.dataUpdatedAt);

  // Një dëgjues i vetëm për listën e pritjes, i hapur sa kohë klienti është brenda.
  const kurLirohet = useCallback(
    (hyrja: { id: string; lokali_id: string; data: string }) => {
      const lista = klienti
        .getQueriesData<NeListenEPritjes[]>({ queryKey: ["lista-e-pritjes"] })
        .flatMap(([, te]) => te ?? []);
      const ePritur = lista.find((h) => h.id === hyrja.id);
      njoftoOrenELire(
        t("listaEPritjes.njoftimiTitulli"),
        t("listaEPritjes.njoftimiTeksti", {
          lokali: ePritur?.lokali_emri ?? "Studio Burimi",
          data: formatoDatenNeFjali(hyrja.data, t),
        }),
        {
          lokaliId: hyrja.lokali_id,
          data: hyrja.data,
          sherbimiId: ePritur?.sherbimi_id,
        },
      );
    },
    [klienti, t],
  );
  useListaEPritjesLive(kurLirohet);

  return (
    <Tabet
      tabet={[
        {
          emri: "ballina",
          titulli: t("tabs.ballina"),
          ikona: ikonat.shtepia,
        },
        {
          emri: "produkte",
          titulli: t("tabs.produkte"),
          ikona: ikonat.cante,
          numri: numri,
        },
        {
          emri: "studio",
          titulli: t("tabs.rezervo"),
          ikona: ikonat.kalendar,
        },
        {
          emri: "terminet-e-mia",
          titulli: t("tabs.terminet"),
          ikona: ikonat.oraPlote,
        },
        {
          emri: "profili",
          titulli: t("tabs.cilesimet"),
          ikona: ikonat.cilesimet,
        },
      ]}
    />
  );
}
