import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useTranslation } from "react-i18next";
import { useLokaliIm } from "../../api/lokalet";
import {
  useTerminetELokalit,
  useTerminetLiveILokalit,
} from "../../api/terminet";
import Ikona, { ikonat, type EmriIkones } from "../../components/Ikona";
import ShiritiMeKoder from "../../components/ShiritiMeKoder";
import { NGJYRAT_E_TABEVE, sfondiMeDrite } from "../../lib/ngjyratETabeve";
import { dataISO } from "../../lib/datat";

export default function BiznesLayout() {
  const { t } = useTranslation();
  // Të gjitha tab-et kanë të njëjtën ngjyrë, atë të Studios: e zezë në dritë, e bardhë kockë në errësirë.

  // Rezervimet e sotme që presin konfirmim shfaqen si numër mbi tab-in Sot, në kohë reale.
  const lokaliIm = useLokaliIm();
  const lokaliId = lokaliIm.data?.lokali.id;
  const terminetESotme = useTerminetELokalit(lokaliId, dataISO(new Date()));
  useTerminetLiveILokalit(lokaliId);
  const nePritje = (terminetESotme.data ?? []).filter(
    (x) => x.statusi === "ne_pritje",
  ).length;

  // Shiriti i errët me kodër: rrethi i tab-it aktiv dhe drita e sfondit të faqes kanë ngjyrën e tab-it.
  return (
    <Tabs
      tabBar={(props) => <ShiritiMeKoder {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="sot"
        options={opsionet(t("tabs.sot"), ikonat.dielli, 0, nePritje)}
      />
      <Tabs.Screen
        name="kalendari"
        options={opsionet(t("tabs.kalendari"), ikonat.kalendar, 1)}
      />
      <Tabs.Screen
        name="klientet"
        options={opsionet(t("tabs.klientet"), ikonat.klientet, 2)}
      />
      <Tabs.Screen
        name="lokali"
        options={opsionet(t("tabs.lokali"), ikonat.lokali, 3)}
      />
      <Tabs.Screen
        name="llogaria"
        options={opsionet(t("tabs.cilesimet"), ikonat.cilesimet, 4)}
      />
    </Tabs>
  );
}

function opsionet(
  titulli: string,
  ikona: EmriIkones,
  indeksi: number,
  numri = 0,
) {
  return {
    title: titulli,
    tabBarBadge: numri > 0 ? numri : undefined,
    tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => (
      <Ikona emri={ikona} madhesia={size} ngjyra={color} />
    ),
    // Faqja e errët me dritë në ngjyrën e tab-it.
    sceneStyle: {
      backgroundColor: "#0E0D12",
      backgroundImage: sfondiMeDrite(NGJYRAT_E_TABEVE[indeksi]),
    },
  };
}
