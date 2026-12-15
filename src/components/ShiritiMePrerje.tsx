import { LinearGradient } from "expo-linear-gradient";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useStilet, useTema } from "../context/TemaContext";
import { SHIRITI, useMasatEShiritit } from "../hooks/useHapesiraETabeve";
import { prekja } from "../lib/prekja";
import { rrezja, type Ngjyrat } from "../theme";
import Ikona, { type EmriIkones } from "./Ikona";

export type Tabi = {
  emri: string;
  titulli: string;
  ikona: EmriIkones;
  numri?: number;
};

const GJERESIA_MAKSIMALE = 480;
const REZJA = 24;
// Prerja në mes: gjysma e gjerësisë dhe thellësia e saj.
const PRERJA = 76;
const THELLESIA = 48;

// Shiriti me kënde të rrumbullakëta dhe një luginë të butë në mes, ku rri butoni rrethor.
function formaEShiritit(w: number, h: number): string {
  const m = w / 2;
  const r = REZJA;
  return [
    `M${r} 0`,
    `H${m - PRERJA}`,
    `C${m - 44} 0 ${m - 40} ${THELLESIA} ${m} ${THELLESIA}`,
    `C${m + 40} ${THELLESIA} ${m + 44} 0 ${m + PRERJA} 0`,
    `H${w - r}`,
    `A${r} ${r} 0 0 1 ${w} ${r}`,
    `V${h - r}`,
    `A${r} ${r} 0 0 1 ${w - r} ${h}`,
    `H${r}`,
    `A${r} ${r} 0 0 1 0 ${h - r}`,
    `V${r}`,
    `A${r} ${r} 0 0 1 ${r} 0Z`,
  ].join(" ");
}

type Props = Pick<
  BottomTabBarProps,
  "state" | "emitter" | "navigateToTab"
> & { tabet: Tabi[] };

// Shiriti i poshtëm i aplikacionit: dy tab-e majtas, dy djathtas dhe tab-i kryesor (i treti) si buton
// rrethor në mes. Rri pezull mbi përmbajtjen; ekranet lënë vend me useHapesiraETabeve.
export default function ShiritiMePrerje({
  state,
  emitter,
  navigateToTab,
  tabet,
}: Props) {
  const { ngjyrat, eshteErret } = useTema();
  const styles = useStilet(krijoStilet);
  const { width } = useWindowDimensions();
  const { lartesia, poshte } = useMasatEShiritit();
  const tastiera = useTastieraEHapur();

  // Në Android tastiera e ngre fundin e ekranit: shiriti fshihet që të mos rrijë mbi të.
  if (tastiera) return null;

  const gjeresia = Math.min(width - SHIRITI.anash * 2, GJERESIA_MAKSIMALE);
  const fokusi = state.routes[state.index]?.name;

  function hap(emri: string) {
    const rruga = state.routes.find((r) => r.name === emri);
    if (!rruga) return;
    const ngjarja = emitter.emit({
      type: "tabPress",
      target: rruga.key,
      canPreventDefault: true,
    });
    if (fokusi !== emri && !ngjarja.defaultPrevented) {
      prekja.zgjedhje();
      navigateToTab(rruga.key);
    }
  }

  const mesi = Math.floor(tabet.length / 2);
  const kryesori = tabet[mesi];

  const butoni = (tab: Tabi) => {
    const aktiv = fokusi === tab.emri;
    const ngjyra = aktiv ? ngjyrat.theksi : ngjyrat.tekstiZbehte;
    return (
      <Pressable
        key={tab.emri}
        accessibilityRole="tab"
        accessibilityState={{ selected: aktiv }}
        accessibilityLabel={
          tab.numri ? `${tab.titulli}, ${tab.numri}` : tab.titulli
        }
        onPress={() => hap(tab.emri)}
        style={({ pressed }) => [styles.tabi, pressed && styles.shtypur]}
      >
        <View>
          <Ikona emri={tab.ikona} madhesia={24} ngjyra={ngjyra} />
          {tab.numri ? <Numri vlera={tab.numri} /> : null}
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          maxFontSizeMultiplier={1.1}
          style={[
            styles.etiketa,
            { color: ngjyra },
            aktiv && styles.etiketaAktive,
          ]}
        >
          {tab.titulli}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      accessibilityRole="tablist"
      style={[
        styles.vendi,
        { bottom: poshte, width: gjeresia, marginLeft: -gjeresia / 2 },
        { height: lartesia + SHIRITI.ngritja },
      ]}
    >
      <View style={[styles.hija, { height: lartesia - THELLESIA - 2 }]} />
      <Svg
        width={gjeresia}
        height={lartesia}
        style={styles.forma}
        pointerEvents="none"
      >
        <Path
          d={formaEShiritit(gjeresia, lartesia)}
          fill={ngjyrat.siperfaqja}
          stroke={eshteErret ? ngjyrat.kufiri : "none"}
          strokeWidth={eshteErret ? 1 : 0}
        />
      </Svg>

      <View style={styles.rreshti} pointerEvents="box-none">
        <View style={styles.ana}>{tabet.slice(0, mesi).map(butoni)}</View>
        <View style={styles.mesi} pointerEvents="none" />
        <View style={styles.ana}>{tabet.slice(mesi + 1).map(butoni)}</View>
      </View>

      {kryesori ? (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: fokusi === kryesori.emri }}
          accessibilityLabel={kryesori.titulli}
          onPress={() => hap(kryesori.emri)}
          hitSlop={6}
          style={({ pressed }) => [
            styles.rrethi,
            { left: gjeresia / 2 - SHIRITI.rrethi / 2 },
            pressed && styles.shtypur,
          ]}
        >
          <LinearGradient
            colors={[ngjyrat.gradientiAri[0], ngjyrat.gradientiAri[1]]}
            style={styles.rrethiMbushja}
          >
            <Ikona
              emri={kryesori.ikona}
              madhesia={25}
              ngjyra={ngjyrat.mbiAri}
            />
          </LinearGradient>
          {kryesori.numri ? <Numri vlera={kryesori.numri} /> : null}
        </Pressable>
      ) : null}
    </View>
  );
}

function Numri({ vlera }: { vlera: number }) {
  const styles = useStilet(krijoStilet);
  return (
    <View style={styles.numri}>
      <Text style={styles.numriTeksti} maxFontSizeMultiplier={1}>
        {vlera > 99 ? "99+" : vlera}
      </Text>
    </View>
  );
}

function useTastieraEHapur(): boolean {
  const [hapur, setHapur] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const hapja = Keyboard.addListener("keyboardDidShow", () => setHapur(true));
    const mbyllja = Keyboard.addListener("keyboardDidHide", () =>
      setHapur(false),
    );
    return () => {
      hapja.remove();
      mbyllja.remove();
    };
  }, []);
  return hapur;
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    vendi: {
      position: "absolute",
      left: "50%",
    },
    // Hija vjen nga një pllakë poshtë luginës, që ajo të mbetet e pastër.
    hija: {
      position: "absolute",
      left: 14,
      right: 14,
      bottom: 0,
      borderRadius: REZJA,
      backgroundColor: ngjyrat.siperfaqja,
      boxShadow: "0px 10px 28px rgba(0,0,0,0.28)",
    },
    forma: {
      position: "absolute",
      left: 0,
      bottom: 0,
      overflow: "visible",
    },
    rreshti: {
      position: "absolute",
      left: 0,
      right: 0,
      top: SHIRITI.ngritja,
      height: SHIRITI.lartesia,
      flexDirection: "row",
      paddingHorizontal: 8,
    },
    ana: {
      flex: 1,
      flexDirection: "row",
    },
    mesi: {
      width: 84,
    },
    tabi: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
    },
    shtypur: {
      opacity: 0.7,
    },
    etiketa: {
      fontSize: 11,
      fontWeight: "500",
    },
    etiketaAktive: {
      fontWeight: "700",
    },
    rrethi: {
      position: "absolute",
      top: 0,
      width: SHIRITI.rrethi,
      height: SHIRITI.rrethi,
    },
    rrethiMbushja: {
      flex: 1,
      borderRadius: SHIRITI.rrethi / 2,
      alignItems: "center",
      justifyContent: "center",
      boxShadow: "0px 6px 14px rgba(0,0,0,0.25)",
    },
    numri: {
      position: "absolute",
      top: -5,
      right: -10,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: rrezja.plote,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: ngjyrat.ari,
      borderWidth: 1.5,
      borderColor: ngjyrat.siperfaqja,
    },
    numriTeksti: {
      color: ngjyrat.mbiAri,
      fontSize: 10,
      lineHeight: 13,
      fontWeight: "700",
    },
  });
