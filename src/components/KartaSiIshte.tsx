import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useStilet, useTema } from "../context/TemaContext";
import { formatoDaten } from "../lib/datat";
import type { TerminiIKlientit } from "../lib/tipet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";
import { vizitaPerVleresim } from "../lib/vizitat";

// "Si ishte qethja?": termini i fundit i përfunduar që s'është vlerësuar ende. Prekja e një ylli
// hap vlerësimin me ato yje të zgjedhur.
export default function KartaSiIshte({
  terminet,
  style,
}: {
  terminet: TerminiIKlientit[] | undefined;
  style?: StyleProp<ViewStyle>;
}) {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const termini = vizitaPerVleresim(terminet);
  if (!termini) return null;

  return (
    <View style={[styles.karta, style]}>
      <Text style={styles.titulli}>{t("vleresimet.siIshte")}</Text>
      <Text style={styles.teksti} numberOfLines={2}>
        {emriNeGjuhe(termini.sherbimi_emri)} · {termini.berberi_emri.split(" ")[0]} ·{" "}
        {formatoDaten(termini.data_lokale, t)}
      </Text>
      <View style={styles.yjet} accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={t(`vleresimet.yjet${n}` as "vleresimet.yjet1")}
            hitSlop={6}
            onPress={() =>
              router.push({
                pathname: "/vlereso/[terminiId]",
                params: { terminiId: termini.id, yjet: String(n) },
              })
            }
            style={({ pressed }) => [styles.ylli, pressed && { opacity: 0.6 }]}
          >
            {/* Bosh: klienti ende s'ka dhënë asnjë yll. */}
            <Ikona emri={ikonat.yllBosh} madhesia={30} ngjyra={ngjyrat.ari} />
          </Pressable>
        ))}
      </View>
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
      borderColor: ngjyrat.ari,
      padding: hapesira.lg,
      gap: 4,
    },
    titulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    yjet: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: hapesira.md,
      paddingHorizontal: hapesira.sm,
    },
    ylli: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
  });
