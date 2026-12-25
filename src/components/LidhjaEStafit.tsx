import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text } from "react-native";
import { useStilet } from "../context/TemaContext";
import { type Ngjyrat } from "../theme";

// "Punon te Studio Burimi? Hyr si staf" te hyrja dhe regjistrimi: i njëjti ekran kalon te stafi dhe
// mbrapsht. Pas hyrjes, kush s'është ende staf i dërgon kërkesë pronarit (lib/hyrjaSiStaf.ts).
export default function LidhjaEStafit({ siStaf }: { siStaf: boolean }) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.setParams({ roli: siStaf ? undefined : "staf" })}
      hitSlop={8}
      style={styles.lidhja}
    >
      <Text style={styles.pyetja}>
        {t(siStaf ? "auth.jeKlient" : "auth.punonTeStudio")}{" "}
        <Text style={styles.veprimi}>{t(siStaf ? "auth.vazhdoSiKlient" : "auth.hyrSiStaf")}</Text>
      </Text>
    </Pressable>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    lidhja: {
      alignSelf: "center",
      paddingVertical: 14,
    },
    pyetja: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      textAlign: "center",
    },
    veprimi: {
      color: ngjyrat.ari,
      fontWeight: "700",
      textDecorationLine: "underline",
    },
  });
