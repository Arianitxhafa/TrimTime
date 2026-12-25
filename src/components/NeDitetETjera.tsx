import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNdryshimetEAfert } from "../api/biznesi";
import { useStilet } from "../context/TemaContext";
import { formatoDaten } from "../lib/datat";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import BadgeStatusi from "./BadgeStatusi";

const SA_SHFAQEN = 4;

// Te "Sot" shihet vetëm një ditë. Këtu dalin kërkesat që presin konfirmim dhe anulimet e 24 orëve të
// fundit në ditët e tjera, që stafi të mos i humbasë. Prekja hap terminin.
export default function NeDitetETjera({
  lokaliId,
  dataEHapur,
}: {
  lokaliId: string;
  dataEHapur: string;
}) {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const [teGjitha, setTeGjitha] = useState(false);
  const lista = useNdryshimetEAfert(lokaliId).filter(
    (x) => x.data_lokale !== dataEHapur,
  );
  if (lista.length === 0) return null;

  return (
    <View style={styles.karta}>
      <Text style={styles.titulli}>
        {t("sot.neDitetETjera")} · {lista.length}
      </Text>
      {(teGjitha ? lista : lista.slice(0, SA_SHFAQEN)).map((x) => (
        <Pressable
          key={x.id}
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: "/termini/[id]",
              params: { id: x.id, data: x.data_lokale },
            })
          }
          style={({ pressed }) => [
            styles.rreshti,
            pressed && { opacity: 0.6 },
          ]}
        >
          <View style={styles.teksti}>
            <Text style={styles.kur} numberOfLines={1}>
              {formatoDaten(x.data_lokale, t)} · {x.ora_lokale}
            </Text>
            <Text style={styles.kush} numberOfLines={2}>
              {x.klienti_emri} · {emriNeGjuhe(x.sherbimi_emri)} ·{" "}
              {x.berberi_emri.split(" ")[0]}
            </Text>
          </View>
          <BadgeStatusi statusi={x.statusi} />
        </Pressable>
      ))}
      {!teGjitha && lista.length > SA_SHFAQEN ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setTeGjitha(true)}
          hitSlop={8}
          style={styles.meShume}
        >
          <Text style={styles.meShumeTeksti}>{t("sot.shfaqTeGjitha")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      paddingHorizontal: hapesira.lg,
      paddingVertical: hapesira.md,
      marginBottom: hapesira.md,
    },
    titulli: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 15,
      marginBottom: 4,
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      minHeight: 44,
      paddingVertical: hapesira.sm,
    },
    teksti: {
      flex: 1,
      gap: 2,
    },
    kur: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "700",
    },
    kush: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
    },
    meShume: {
      alignItems: "center",
      paddingVertical: hapesira.sm,
    },
    meShumeTeksti: {
      color: ngjyrat.ari,
      fontSize: 14,
      fontWeight: "700",
    },
  });
