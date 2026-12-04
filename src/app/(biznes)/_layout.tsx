import { NativeTabs } from "expo-router/native-tabs";
import { Platform } from "react-native";
import TabetWeb from "../../components/TabetWeb";
import { useTranslation } from "react-i18next";
import { useLokaliIm } from "../../api/lokalet";
import { usePromocionet } from "../../api/promocionet";
import { useSherbimet } from "../../api/sherbimet";
import {
  useTerminetELokalit,
  useTerminetLiveILokalit,
} from "../../api/terminet";
import { ikonat } from "../../components/Ikona";
import { useTema } from "../../context/TemaContext";
import { dataISO } from "../../lib/datat";

export default function BiznesLayout() {
  const { t } = useTranslation();
  const { ngjyrat, eshteErret } = useTema();
  // Të gjitha tab-et kanë të njëjtën ngjyrë, atë të Studios: e zezë në dritë, e bardhë kockë në errësirë.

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

  if (Platform.OS === "web") {
    return (
      <TabetWeb
        tabet={[
          {
            emri: "sot",
            titulli: t("tabs.sot"),
            ikona: ikonat.sot,
            numri: nePritje,
          },
          {
            emri: "kalendari",
            titulli: t("tabs.kalendari"),
            ikona: ikonat.kalendar,
          },
          {
            emri: "klientet",
            titulli: t("tabs.klientet"),
            ikona: ikonat.klientet,
          },
          { emri: "lokali", titulli: t("tabs.lokali"), ikona: ikonat.lokali },
          {
            emri: "llogaria",
            titulli: t("tabs.cilesimet"),
            ikona: ikonat.cilesimet,
          },
        ]}
      />
    );
  }

  // Ngjyra vendoset te çdo tab (ikona + etiketa), që thjerrëza e Liquid Glass ta tregojë ngjyrën e
  // tab-it edhe kur gishti zhvendoset mbi to; tintColor mbetet si rezervë.
  return (
    <NativeTabs
      tintColor={ngjyrat.ari}
      // Në pamjen e çelët ikonat dhe etiketat joaktive marrin ngjyrën e tekstit (çokollatë), që të
      // dallohen qartë mbi xhamin e çelët; tab-i aktiv është bakër dhe me shkronja të trasha.
      iconColor={{
        default: eshteErret ? ngjyrat.tekstiZbehte : ngjyrat.teksti,
        selected: ngjyrat.ari,
      }}
      labelStyle={{
        default: { color: eshteErret ? ngjyrat.tekstiZbehte : ngjyrat.teksti },
        selected: { color: ngjyrat.ari, fontWeight: "700" },
      }}
      backgroundColor={ngjyrat.siperfaqja}
      badgeBackgroundColor={ngjyrat.theksi}
    >
      <NativeTabs.Trigger name="sot">
        <NativeTabs.Trigger.Icon
          sf={{ default: "sun.max", selected: "sun.max.fill" }}
          md={ikonat.sot.android}
          selectedColor={ngjyrat.ari}
        />
        <NativeTabs.Trigger.Label selectedStyle={{ color: ngjyrat.ari, fontWeight: "700" }}>
          {t("tabs.sot")}
        </NativeTabs.Trigger.Label>
        {nePritje > 0 ? (
          <NativeTabs.Trigger.Badge>
            {String(nePritje)}
          </NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="kalendari">
        <NativeTabs.Trigger.Icon
          sf="calendar"
          md={ikonat.kalendar.android}
          selectedColor={ngjyrat.ari}
        />
        <NativeTabs.Trigger.Label selectedStyle={{ color: ngjyrat.ari, fontWeight: "700" }}>
          {t("tabs.kalendari")}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="klientet">
        <NativeTabs.Trigger.Icon
          sf={{ default: "person.2", selected: "person.2.fill" }}
          md={ikonat.klientet.android}
          selectedColor={ngjyrat.ari}
        />
        <NativeTabs.Trigger.Label selectedStyle={{ color: ngjyrat.ari, fontWeight: "700" }}>
          {t("tabs.klientet")}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="lokali">
        <NativeTabs.Trigger.Icon
          sf={{ default: "storefront", selected: "storefront.fill" }}
          md={ikonat.lokali.android}
          selectedColor={ngjyrat.ari}
        />
        <NativeTabs.Trigger.Label selectedStyle={{ color: ngjyrat.ari, fontWeight: "700" }}>
          {t("tabs.lokali")}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="llogaria">
        <NativeTabs.Trigger.Icon
          sf={{ default: "gearshape", selected: "gearshape.fill" }}
          md={ikonat.cilesimet.android}
          selectedColor={ngjyrat.ari}
        />
        <NativeTabs.Trigger.Label selectedStyle={{ color: ngjyrat.ari, fontWeight: "700" }}>
          {t("tabs.cilesimet")}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
