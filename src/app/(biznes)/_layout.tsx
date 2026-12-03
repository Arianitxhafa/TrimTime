import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useTranslation } from "react-i18next";
import { useLokaliIm } from "../../api/lokalet";
import {
  useTerminetELokalit,
  useTerminetLiveILokalit,
} from "../../api/terminet";
import Ikona, { ikonat, type EmriIkones } from "../../components/Ikona";
import ShiritiKapsule from "../../components/ShiritiKapsule";
import { useTema } from "../../context/TemaContext";
import { dataISO } from "../../lib/datat";

export default function BiznesLayout() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  // Të gjitha tab-et kanë të njëjtën ngjyrë, atë të Studios: e zezë në dritë, e bardhë kockë në errësirë.

  // Rezervimet e sotme që presin konfirmim shfaqen si numër mbi tab-in Sot, në kohë reale.
  const lokaliIm = useLokaliIm();
  const lokaliId = lokaliIm.data?.lokali.id;
  const terminetESotme = useTerminetELokalit(lokaliId, dataISO(new Date()));
  useTerminetLiveILokalit(lokaliId);
  const nePritje = (terminetESotme.data ?? []).filter(
    (x) => x.statusi === "ne_pritje",
  ).length;

  // Shiriti poshtë si kapsulë e zezë, me pesë tab-et e stafit.
  return (
    <Tabs
      tabBar={(props) => <ShiritiKapsule {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: ngjyrat.sfondiIPlote,
          backgroundImage: ngjyrat.sfondiImazh,
        },
      }}
    >
      <Tabs.Screen
        name="sot"
        options={opsionet(t("tabs.sot"), ikonat.dielli, nePritje)}
      />
      <Tabs.Screen
        name="kalendari"
        options={opsionet(t("tabs.kalendari"), ikonat.kalendar)}
      />
      <Tabs.Screen
        name="klientet"
        options={opsionet(t("tabs.klientet"), ikonat.klientet)}
      />
      <Tabs.Screen
        name="lokali"
        options={opsionet(t("tabs.lokali"), ikonat.lokali)}
      />
      <Tabs.Screen
        name="llogaria"
        options={opsionet(t("tabs.cilesimet"), ikonat.cilesimet)}
      />
    </Tabs>
  );
}

function opsionet(titulli: string, ikona: EmriIkones, numri = 0) {
  return {
    title: titulli,
    tabBarBadge: numri > 0 ? numri : undefined,
    tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => (
      <Ikona emri={ikona} madhesia={size} ngjyra={color} />
    ),
  };
}
