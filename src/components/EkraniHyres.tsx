import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTema } from "../context/TemaContext";
import { prekja } from "../lib/prekja";
import { FOTO_E_LOKALIT } from "../lib/studio";
import { hapesira, shkronjat } from "../theme";
import Ikona, { ikonat } from "./Ikona";

// Shfaqet një herë sa herë hapet aplikacioni (jo kur kthehesh nga një tab tjetër).
let uShfaqSesionin = false;

export function duhetEkraniHyres(): boolean {
  return !uShfaqSesionin;
}

// Ekrani i parë kur klienti hap aplikacionin: foto e madhe e Studios, titulli dhe butoni "Fillo",
// si te dizajni që zgjodhi Arianit. Prekja e butonit e mbyll me një zbehje të lehtë.
export default function EkraniHyres({ onMbyll }: { onMbyll: () => void }) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const insets = useSafeAreaInsets();
  const [dukshmeria] = useState(() => new Animated.Value(1));

  function fillo() {
    prekja.mesatare();
    uShfaqSesionin = true;
    Animated.timing(dukshmeria, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start(() => onMbyll());
  }

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.mbajtesi,
        { opacity: dukshmeria },
      ]}
    >
      <StatusBar style="light" />
      <Image
        source={FOTO_E_LOKALIT}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
      />
      <LinearGradient
        colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.35)", "rgba(12,8,6,0.94)"]}
        locations={[0, 0.45, 0.8]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.permbajtja,
          { paddingBottom: insets.bottom + hapesira.xl },
        ]}
      >
        <Text style={styles.titulli}>{t("mireseardhja.titulli")}</Text>
        <Text style={styles.teksti}>{t("mireseardhja.teksti")}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("mireseardhja.fillo")}
          onPress={fillo}
          style={({ pressed }) => [styles.kapsa, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.fillo}>
            <View style={[styles.rrethi, { backgroundColor: ngjyrat.theksi }]}>
              <Ikona emri={ikonat.gershere} madhesia={20} ngjyra="#FFFFFF" />
            </View>
            <Text style={styles.filloTeksti}>{t("mireseardhja.fillo")}</Text>
          </View>
          <View style={styles.shigjetat}>
            <Ikona
              emri={ikonat.djathtas}
              madhesia={14}
              ngjyra="rgba(255,255,255,0.45)"
            />
            <Ikona
              emri={ikonat.djathtas}
              madhesia={14}
              ngjyra="rgba(255,255,255,0.7)"
            />
            <Ikona emri={ikonat.djathtas} madhesia={14} ngjyra="#FFFFFF" />
          </View>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mbajtesi: {
    backgroundColor: "#0C0806",
    zIndex: 100,
  },
  permbajtja: {
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: hapesira.xl,
    gap: hapesira.md,
  },
  titulli: {
    ...shkronjat.titull,
    color: "#FFFFFF",
    fontSize: 40,
    lineHeight: 46,
    fontWeight: "600",
    letterSpacing: -0.8,
  },
  teksti: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 16,
    lineHeight: 23,
    marginBottom: hapesira.xl,
  },
  kapsa: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 68,
    padding: 6,
    paddingRight: hapesira.xl,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  fillo: {
    flexDirection: "row",
    alignItems: "center",
    gap: hapesira.md,
    height: 56,
    paddingLeft: 4,
    paddingRight: hapesira.xl,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  rrethi: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  filloTeksti: {
    ...shkronjat.etiketeBold,
    color: "#FFFFFF",
    fontSize: 17,
  },
  shigjetat: {
    flexDirection: "row",
    gap: 0,
  },
});
