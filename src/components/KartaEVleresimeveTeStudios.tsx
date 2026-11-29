import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLokali } from "../api/lokalet";
import { useVleresimetELokalit, useVleresimetNgaGoogle } from "../api/vleresimet";
import { useStilet, useTema } from "../context/TemaContext";
import { STUDIO_ID } from "../lib/studio";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";
import KartaEVleresimit, { VleresimetNgaGoogle } from "./KartaEVleresimit";
import Yjet from "./Yjet";

// Vlerësimet e Studios në Ballinë: mesatarja, dy më të fundit, ato nga Google dhe "Shiko të gjitha".
// Kur s'ka asnjë, shpjegon si vlerësohet (pas vizitës, te "Si ishte qethja?" ose te Terminet e mia).
export default function KartaEVleresimeveTeStudios() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const studio = useLokali(STUDIO_ID).data;
  const vleresimet = useVleresimetELokalit(STUDIO_ID);
  const ngaGoogle = useVleresimetNgaGoogle(STUDIO_ID).data ?? [];
  const teFundit = vleresimet.data?.pages[0]?.slice(0, 2) ?? [];
  const numri = studio?.nr_vleresimeve ?? 0;
  const mesatarja = studio?.vleresimi_mesatar != null ? Number(studio.vleresimi_mesatar) : null;
  const hapTeGjitha = () => router.push({ pathname: "/vleresimet/[lokaliId]", params: { lokaliId: STUDIO_ID } });

  return (
    <View style={styles.karta}>
      <View style={styles.koka}>
        <View style={styles.ikonaKuti}>
          <Ikona emri={ikonat.yll} madhesia={22} ngjyra={ngjyrat.ari} />
        </View>
        {numri > 0 || ngaGoogle.length > 0 ? (
          <Pressable accessibilityRole="link" onPress={hapTeGjitha} hitSlop={8}>
            <Text style={styles.lidhja}>{t("vleresimet.shikoTeGjitha")}</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.titulli}>{t("vleresimet.titulli")}</Text>

      {numri > 0 && mesatarja != null ? (
        <View style={styles.mesatarja}>
          <Text style={styles.numri}>{mesatarja.toFixed(1)}</Text>
          <View style={styles.mesatarjaDjathtas}>
            <Yjet vlera={mesatarja} madhesia={16} />
            <Text style={styles.teksti}>{t("vleresimet.numri", { count: numri })}</Text>
          </View>
        </View>
      ) : null}

      {teFundit.length > 0 ? (
        <View style={styles.lista}>
          {teFundit.map((v) => (
            <KartaEVleresimit key={v.id} vleresimi={v} />
          ))}
        </View>
      ) : vleresimet.isPending || ngaGoogle.length > 0 ? null : (
        <>
          <Text style={styles.bosh}>{t("vleresimet.paVleresime")}</Text>
          <Text style={styles.teksti}>{t("vleresimet.siVleresohet")}</Text>
        </>
      )}

      <VleresimetNgaGoogle vleresimet={ngaGoogle} />
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: 28,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.xl,
      gap: hapesira.md,
    },
    koka: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
    },
    ikonaKuti: {
      width: 52,
      height: 52,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    lidhja: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 14,
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 30,
      letterSpacing: -0.8,
      fontWeight: "800",
    },
    mesatarja: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    mesatarjaDjathtas: {
      gap: 4,
    },
    numri: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 40,
      lineHeight: 44,
    },
    lista: {
      gap: hapesira.md,
    },
    bosh: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
  });
