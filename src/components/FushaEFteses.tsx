import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useStilet } from "../context/TemaContext";
import { type Ngjyrat } from "../theme";
import FushaTekstit from "./FushaTekstit";
import { ikonat } from "./Ikona";

// Kodi i ftesës është 8 shkronja/shifra (pa 0, 1, O, I që ngatërrohen); bosh do të thotë klient.
export function kodiIFtesesIVlefshem(kodi: string) {
  return kodi === "" || /^[A-Z2-9]{8}$/.test(kodi);
}

// "Punon te Studio Burimi? Shto kodin e ftesës" te hyrja dhe regjistrimi. Prekja hap fushën e kodit;
// pas hyrjes kodi hap "Bashkohu me stafin" (shih lib/ftesaNePritje.ts).
export default function FushaEFteses({
  kodi,
  onKodi,
  gabimi,
}: {
  kodi: string;
  onKodi: (kodi: string) => void;
  gabimi?: string | null;
}) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const [hapur, setHapur] = useState(kodi !== "");

  if (!hapur) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setHapur(true)} hitSlop={8} style={styles.lidhja}>
        <Text style={styles.pyetja}>
          {t("auth.punonTeStudio")} <Text style={styles.veprimi}>{t("auth.shtoKodin")}</Text>
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.fusha}>
      <FushaTekstit
        etiketa={t("auth.kodiFtesesOpsional")}
        ikona={ikonat.qr}
        value={kodi}
        onChangeText={(v) => onKodi(v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))}
        placeholder="ABCD2345"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={8}
        gabimi={gabimi}
      />
      <Text style={styles.shenimi}>{t("auth.kodiFtesesShenim")}</Text>
    </View>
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
    fusha: {
      marginTop: 16,
    },
    shenimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
      marginTop: -6,
    },
  });
