import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokaliIm } from "../../api/lokalet";
import { useSherbimet } from "../../api/sherbimet";
import Butoni from "../../components/Butoni";
import EkraniINgarkimit from "../../components/EkraniINgarkimit";
import Ikona, { ikonat } from "../../components/Ikona";
import { useStilet, useTema } from "../../context/TemaContext";
import { formatoCmiminESherbimit, formatoKohezgjatjen } from "../../lib/formatimi";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../theme";
import { useEmratNeGjuhe } from "../../hooks/useEmratNeGjuhe";

export default function MenaxhoSherbimet() {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const lokaliIm = useLokaliIm();
  const sherbimet = useSherbimet(lokaliIm.data?.lokali.id);

  if (!sherbimet.data) {
    return (
      <EkraniINgarkimit
        pyetjet={[lokaliIm, sherbimet]}
        mungon={lokaliIm.isSuccess && !lokaliIm.data}
      />
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        bounces={false}
        overScrollMode="never"
        data={sherbimet.data}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <View style={styles.bosh}>
            <Ikona emri={ikonat.gershere} madhesia={32} ngjyra={ngjyrat.ari} />
            <Text style={styles.boshTitulli}>{t("sherbimet.bosh")}</Text>
            <Text style={styles.boshTeksti}>{t("sherbimet.boshTeksti")}</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <Animated.View>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: "/menaxho/sherbimi",
                  params: { id: item.id },
                })
              }
              style={({ pressed }) => [
                styles.karta,
                !item.aktiv && styles.joAktiv,
                pressed && styles.shtypur,
              ]}
            >
              <View style={styles.kartaTeksti}>
                <Text style={styles.emri}>
                  {emriNeGjuhe(item.emri, item.emri_en)}
                </Text>
                <Text style={styles.detaje}>
                  {formatoKohezgjatjen(item.kohezgjatja_min)}
                  {!item.aktiv ? ` · ${t("sherbimet.joAktiv")}` : ""}
                </Text>
              </View>
              <Text style={styles.cmimi}>
                {formatoCmiminESherbimit(item)}
              </Text>
              <Ikona
                emri={ikonat.djathtas}
                madhesia={16}
                ngjyra={ngjyrat.tekstiZbehte}
              />
            </Pressable>
          </Animated.View>
        )}
      />
      <View
        style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.md }]}
      >
        <Butoni
          titulli={t("sherbimet.shto")}
          ikona={ikonat.shto}
          onPress={() => router.push("/menaxho/sherbimi")}
        />
      </View>
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    lista: {
      padding: hapesira.xl,
      gap: hapesira.sm,
    },
    karta: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
    },
    joAktiv: {
      opacity: 0.55,
    },
    shtypur: {
      backgroundColor: ngjyrat.siperfaqja2,
    },
    kartaTeksti: {
      flex: 1,
      gap: 3,
    },
    emri: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "700",
    },
    detaje: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
    },
    cmimi: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "800",
    },
    bosh: {
      alignItems: "center",
      gap: hapesira.sm,
      paddingVertical: hapesira.xxl * 2,
    },
    boshTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
    },
    boshTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      textAlign: "center",
    },
    fundi: {
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      borderTopWidth: 1,
      borderTopColor: ngjyrat.kufiri,
    },
  });
