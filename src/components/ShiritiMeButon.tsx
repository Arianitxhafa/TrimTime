import type { BottomTabBarProps } from "expo-router/tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useStilet, useTema } from "../context/TemaContext";
import { prekja } from "../lib/prekja";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";

type Props = BottomTabBarProps & {
  // Tab-et që dalin në shirit, me radhë.
  renditja: string[];
  // Butoni "+" në mes (opsional): hap një tab ose bën një veprim. Pa të, dalin vetëm tab-et.
  qendra?: { tabi: string } | { veprimi: () => void; etiketa: string };
};

// Shiriti poshtë si te dizajni: i bardhë, me kënde të rrumbullakosura sipër dhe tab-e me ikonë dhe
// emër; opsionalisht me butonin e rrumbullakët navy "+" në mes, pak mbi shirit.
export default function ShiritiMeButon({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  renditja,
  qendra,
}: Props) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);

  function hap(emri: string) {
    const ruta = state.routes.find((r) => r.name === emri);
    if (!ruta) return;
    const iZgjedhur = state.routes[state.index]?.key === ruta.key;
    const ngjarja = emitter.emit({
      type: "tabPress",
      target: ruta.key,
      canPreventDefault: true,
    });
    if (!iZgjedhur && !ngjarja.defaultPrevented) {
      prekja.zgjedhje();
      navigateToTab(ruta.key);
    }
  }

  // Një tab i shiritit (funksion, jo komponent, që të mos krijohet gjatë render-it).
  function tabi(emri: string) {
    const ruta = state.routes.find((r) => r.name === emri);
    if (!ruta) return <View key={emri} style={styles.tabi} />;
    const { options } = descriptors[ruta.key];
    const iZgjedhur = state.routes[state.index]?.key === ruta.key;
    const ngjyra = iZgjedhur ? ngjyrat.ari : ngjyrat.shiritiPoshteIkona;
    const titulli = options.title ?? emri;
    const numri = options.tabBarBadge;
    return (
      <Pressable
        key={emri}
        role="tab"
        accessibilityRole="tab"
        accessibilityState={{ selected: iZgjedhur }}
        accessibilityLabel={titulli}
        onPress={() => hap(emri)}
        style={styles.tabi}
      >
        <View>
          {options.tabBarIcon?.({
            focused: iZgjedhur,
            color: ngjyra,
            size: 24,
          })}
          {numri !== undefined && numri !== "" && numri !== 0 ? (
            <View style={styles.distinktivi}>
              <Text style={styles.distinktiviTeksti}>{numri}</Text>
            </View>
          ) : null}
        </View>
        <Text
          style={[
            styles.titulli,
            { color: ngjyra },
            iZgjedhur && styles.titulliAktiv,
          ]}
          numberOfLines={1}
        >
          {titulli}
        </Text>
      </Pressable>
    );
  }

  const etiketaEQendres = !qendra
    ? ""
    : "tabi" in qendra
      ? (descriptors[
          state.routes.find((r) => r.name === qendra.tabi)?.key ?? ""
        ]?.options.title ?? qendra.tabi)
      : qendra.etiketa;

  return (
    <View
      style={[styles.shiriti, { paddingBottom: insets.bottom }]}
      role="tablist"
    >
      {qendra ? (
        <>
          {renditja.slice(0, Math.ceil(renditja.length / 2)).map(tabi)}
          <View style={styles.vendiIQendres}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={etiketaEQendres}
              onPress={() => {
                if ("tabi" in qendra) hap(qendra.tabi);
                else {
                  prekja.mesatare();
                  qendra.veprimi();
                }
              }}
              style={({ pressed }) => [
                styles.qendra,
                pressed && { transform: [{ scale: 0.95 }] },
              ]}
            >
              <Ikona emri={ikonat.shto} madhesia={26} ngjyra={ngjyrat.mbiAri} />
            </Pressable>
          </View>
          {renditja.slice(Math.ceil(renditja.length / 2)).map(tabi)}
        </>
      ) : (
        renditja.map(tabi)
      )}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    shiriti: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: "row",
      alignItems: "flex-start",
      paddingTop: hapesira.sm,
      backgroundColor: ngjyrat.shiritiPoshte,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      borderCurve: "continuous",
      shadowColor: "#0F1E3D",
      shadowOpacity: 0.1,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: -4 },
      elevation: 12,
    },
    tabi: {
      flex: 1,
      alignItems: "center",
      gap: 3,
      paddingVertical: 4,
    },
    titulli: {
      ...shkronjat.etikete,
      fontSize: 11,
    },
    titulliAktiv: {
      fontWeight: "700",
    },
    vendiIQendres: {
      width: 76,
      alignItems: "center",
    },
    // Butoni "+": rreth navy me unazë në ngjyrën e shiritit, gjysmë mbi të.
    qendra: {
      width: 60,
      height: 60,
      borderRadius: 30,
      marginTop: -30,
      backgroundColor: ngjyrat.ari,
      borderWidth: 4,
      borderColor: ngjyrat.shiritiPoshte,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: ngjyrat.ari,
      shadowOpacity: 0.35,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 8,
    },
    distinktivi: {
      position: "absolute",
      top: -4,
      right: -10,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 5,
      borderRadius: 9,
      backgroundColor: ngjyrat.rrezik,
      alignItems: "center",
      justifyContent: "center",
    },
    distinktiviTeksti: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "700",
    },
  });
