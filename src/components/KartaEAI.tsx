import { SfondXhami } from "./Xham";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useStilet, useTema } from "../context/TemaContext";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";

// Karta e përbashkët e veçorive me AI te stafi: ikona e asistentit, titulli, përshkrimi dhe përmbajtja.
export default function KartaEAI({ titulli, pershkrimi, children }: { titulli: string; pershkrimi: string; children: ReactNode }) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <View style={styles.karta}>
      <SfondXhami />
      <View style={styles.koka}>
        <View style={styles.ikona}>
          <Ikona emri={ikonat.asistenti} madhesia={18} ngjyra={ngjyrat.ari} />
        </View>
        <View style={styles.teksti}>
          <Text style={styles.titulli}>{titulli}</Text>
          <Text style={styles.pershkrimi}>{pershkrimi}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    karta: {
      overflow: "hidden",
      borderRadius: 24,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.ari,
      padding: hapesira.lg,
      gap: hapesira.md,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    ikona: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    teksti: {
      flex: 1,
      gap: 2,
    },
    titulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    pershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
    },
  });
