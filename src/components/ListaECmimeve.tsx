import { Pressable, StyleSheet, Text, View } from "react-native";
import { useStilet, useTema } from "../context/TemaContext";
import { emriNeGjuhe } from "../lib/emratNeGjuhe";
import {
  formatoCmiminESherbimit,
  formatoKohezgjatjen,
} from "../lib/formatimi";
import type { Sherbimi } from "../lib/tipet";
import { hapesira, rrezja, type Ngjyrat } from "../theme";
import Ikona, { ikonat, type EmriIkones } from "./Ikona";

type Props = {
  sherbimet: Sherbimi[];
  // Pa të, rreshtat janë vetëm për lexim.
  onPress?: (s: Sherbimi) => void;
};

// Ikona zgjidhet sipas emrit në shqip; radha ka rëndësi ("Ngjyrosja e Mjekrrës" është ngjyrosje).
const IKONAT: [RegExp, EmriIkones][] = [
  [/ngjyr/i, ikonat.ngjyrosja],
  [/mjek/i, ikonat.mjekrra],
  [/larj/i, ikonat.larja],
  [/shatir/i, ikonat.peshqiret],
  [/avull|fytyr/i, ikonat.avulli],
  [/friz|stil/i, ikonat.krehri],
  [/fenir/i, ikonat.fenirimi],
];

const ikonaESherbimit = (emri: string) =>
  IKONAT.find(([re]) => re.test(emri))?.[1] ?? ikonat.gershere;

// Lista e çmimeve si te tabela e Studios: ikona, emri, pikat dhe çmimi në etiketë.
export default function ListaECmimeve({ sherbimet, onPress }: Props) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <View style={styles.lista}>
      {sherbimet.map((s) => {
        const emri = emriNeGjuhe(s.emri, s.emri_en);
        const koha = formatoKohezgjatjen(s.kohezgjatja_min);
        const cmimi = formatoCmiminESherbimit(s);
        return (
          <Pressable
            key={s.id}
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={`${emri}, ${koha}, ${cmimi}`}
            disabled={!onPress}
            onPress={() => onPress?.(s)}
            style={({ pressed }) => [styles.rreshti, pressed && styles.shtypur]}
          >
            <View style={styles.ikona}>
              <Ikona
                emri={ikonaESherbimit(s.emri)}
                madhesia={18}
                ngjyra={ngjyrat.theksi}
              />
            </View>
            <View style={styles.teksti}>
              <Text style={styles.emri}>{emri}</Text>
              <Text style={styles.koha}>{koha}</Text>
            </View>
            <View style={styles.pikat} />
            <View style={styles.etiketa}>
              <View style={[styles.dhembi, styles.dhembiMajtas]} />
              <Text style={styles.cmimi} maxFontSizeMultiplier={1.2}>
                {cmimi}
              </Text>
              <View style={[styles.dhembi, styles.dhembiDjathtas]} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    lista: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      paddingVertical: hapesira.sm,
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 56,
      paddingVertical: hapesira.sm,
      paddingHorizontal: hapesira.md,
    },
    shtypur: {
      opacity: 0.7,
    },
    ikona: {
      width: 40,
      height: 34,
      borderRadius: 9,
      borderWidth: 1.5,
      borderColor: ngjyrat.theksi,
      alignItems: "center",
      justifyContent: "center",
    },
    teksti: {
      flexShrink: 1,
      gap: 1,
    },
    emri: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "700",
    },
    koha: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
    },
    pikat: {
      flex: 1,
      minWidth: 8,
      height: 2,
      borderBottomWidth: 2,
      borderStyle: "dotted",
      borderColor: ngjyrat.tekstiZbehte,
      opacity: 0.6,
    },
    etiketa: {
      minWidth: 68,
      height: 32,
      paddingHorizontal: hapesira.md,
      borderRadius: 6,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: ngjyrat.ari,
    },
    // Prerjet gjysmërrethore anash, si te biletat e tabelës.
    dhembi: {
      position: "absolute",
      top: 11,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: ngjyrat.siperfaqja,
    },
    dhembiMajtas: {
      left: -6,
    },
    dhembiDjathtas: {
      right: -6,
    },
    cmimi: {
      color: ngjyrat.mbiAri,
      fontSize: 15,
      fontWeight: "800",
    },
  });
