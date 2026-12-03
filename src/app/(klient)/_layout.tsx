import { useQueryClient } from "@tanstack/react-query";
import { Tabs } from "expo-router";
import { View, type ColorValue } from "react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useListaEPritjesLive } from "../../api/listaEPritjes";
import Ikona, { ikonat, type EmriIkones } from "../../components/Ikona";
import ShiritiKapsule from "../../components/ShiritiKapsule";
import EkraniHyres, { duhetEkraniHyres } from "../../components/EkraniHyres";
import { useShporta } from "../../context/ShportaContext";
import { useTema } from "../../context/TemaContext";
import { formatoDaten } from "../../lib/datat";
import { njoftoOrenELire } from "../../lib/kujtesat";
import type { NeListenEPritjes } from "../../lib/tipet";

export default function KlientLayout() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const klienti = useQueryClient();
  const { numri } = useShporta();
  // Të gjitha tab-et kanë të njëjtën ngjyrë, atë të Studios: e zezë në dritë, e bardhë kockë në errësirë.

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
          lokali: ePritur?.lokali_emri ?? "TrimTime",
          data: formatoDaten(hyrja.data, t).toLowerCase(),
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

  // Foto e madhe e Studios sa herë hapet aplikacioni.
  const [meHyrje, setMeHyrje] = useState(duhetEkraniHyres);

  // Shiriti poshtë si kapsulë e zezë, me pesë tab-et e klientit.
  return (
    <View style={{ flex: 1 }}>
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
          name="ballina"
          options={opsionet(t("tabs.ballina"), ikonat.shtepia)}
        />
        <Tabs.Screen
          name="studio"
          options={opsionet(t("tabs.rezervo"), ikonat.kalendar)}
        />
        <Tabs.Screen
          name="produkte"
          options={opsionet(t("tabs.produkte"), ikonat.cante, numri)}
        />
        <Tabs.Screen
          name="terminet-e-mia"
          options={opsionet(t("tabs.terminet"), ikonat.ora)}
        />
        <Tabs.Screen
          name="profili"
          options={opsionet(t("tabs.cilesimet"), ikonat.cilesimet)}
        />
      </Tabs>
      {meHyrje ? <EkraniHyres onMbyll={() => setMeHyrje(false)} /> : null}
    </View>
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
