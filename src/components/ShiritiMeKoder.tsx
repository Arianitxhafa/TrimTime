import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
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
const ANASH = 26;
const REZJA_LART = 10;
const REZJA_POSHTE = 34;
const GJYSMA_E_KODRES = 52;
// Qendra e rrethit nën buzën e sipërme të shiritit, dhe sa më poshtë rrinë ikonat e tjera.
const QENDRA_E_RRETHIT = 20;
const ULJA_E_IKONES = 11;
const KOHA_MS = 320;
const LEVIZJA = Easing.bezier(0.77, 0, 0.175, 1);
const DALJA = Easing.bezier(0.23, 1, 0.32, 1);

// Kodra: ngrihet butë nga buza e shiritit, mbi tab-in e hapur. Dy pikselët poshtë mbulojnë kufirin.
const FUNDI_I_KODRES = SHIRITI.ngritja + 2;
function formaEKodres(g: number): string {
  const k = SHIRITI.ngritja;
  return `M0 ${k} C${g * 0.45} ${k} ${g * 0.46} 1 ${g} 1 C${g * 1.54} 1 ${g * 1.55} ${k} ${g * 2} ${k}`;
}

type Props = Pick<BottomTabBarProps, "state" | "emitter" | "navigateToTab"> & {
  tabet: Tabi[];
};

// Shiriti i poshtëm i aplikacionit: pesë ikona dhe një rreth me ngjyrën e Studios, që rrëshqet
// bashkë me kodrën te tab-i i prekur. Rri pezull; ekranet lënë vend me useHapesiraETabeve.
export default function ShiritiMeKoder({
  state,
  emitter,
  navigateToTab,
  tabet,
}: Props) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const { width } = useWindowDimensions();
  const { lartesia, poshte } = useMasatEShiritit();
  const tastiera = useTastieraEHapur();

  const gjeresia = Math.min(width - SHIRITI.anash * 2, GJERESIA_MAKSIMALE);
  const qeliza = (gjeresia - ANASH * 2) / tabet.length;
  const gjysma = Math.min(GJYSMA_E_KODRES, ANASH + qeliza / 2 - REZJA_LART);

  const fokusi = state.routes[state.index]?.name;
  const aktivi = Math.max(
    0,
    tabet.findIndex((tab) => tab.emri === fokusi),
  );

  // Pozicioni matet në tab-e (0–4), që të mbetet i saktë kur ndryshon gjerësia e ekranit.
  const pozicioni = useSharedValue(aktivi);
  const shkalla = useSharedValue(1);
  const iFundit = useRef(aktivi);

  useEffect(() => {
    if (iFundit.current === aktivi) return;
    iFundit.current = aktivi;
    pozicioni.set(withTiming(aktivi, { duration: KOHA_MS, easing: LEVIZJA }));
    // Rrethi mblidhet pak gjatë rrugës dhe hapet kur arrin.
    shkalla.set(
      withSequence(
        withTiming(0.82, { duration: KOHA_MS / 2, easing: DALJA }),
        withTiming(1, { duration: KOHA_MS / 2, easing: DALJA }),
      ),
    );
  }, [aktivi, pozicioni, shkalla]);

  const stiliIKodres = useAnimatedStyle(() => ({
    transform: [
      { translateX: ANASH + qeliza * (pozicioni.get() + 0.5) - gjysma },
    ],
  }));
  const stiliIRrethit = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          ANASH + qeliza * (pozicioni.get() + 0.5) - SHIRITI.rrethi / 2,
      },
      { scale: shkalla.get() },
    ],
  }));

  // Në Android tastiera e ngre fundin e ekranit: shiriti fshihet që të mos rrijë mbi të.
  if (tastiera) return null;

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
      <View style={[styles.trupi, { height: lartesia }]} />
      <Animated.View style={[styles.kodra, stiliIKodres]} pointerEvents="none">
        <Svg width={gjysma * 2} height={FUNDI_I_KODRES}>
          <Path
            d={`${formaEKodres(gjysma)} V${FUNDI_I_KODRES} H0Z`}
            fill={ngjyrat.siperfaqja}
          />

          <Path
            d={formaEKodres(gjysma)}
            fill="none"
            stroke={ngjyrat.kufiri}
            strokeWidth={1}
          />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[styles.rrethi, stiliIRrethit]}
        pointerEvents="none"
      />

      <View style={styles.rreshti} pointerEvents="box-none">
        {tabet.map((tab, i) => (
          <Pressable
            key={tab.emri}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === aktivi }}
            accessibilityLabel={
              tab.numri ? `${tab.titulli}, ${tab.numri}` : tab.titulli
            }
            onPress={() => hap(tab.emri)}
            style={({ pressed }) => [styles.tabi, pressed && styles.shtypur]}
          >
            <IkonaETabit tab={tab} indeksi={i} pozicioni={pozicioni} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Ikona ngrihet dhe zbardhet ndërsa rrethi i vjen poshtë, dhe kthehet kur rrethi largohet.
function IkonaETabit({
  tab,
  indeksi,
  pozicioni,
}: {
  tab: Tabi;
  indeksi: number;
  pozicioni: SharedValue<number>;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);

  const vendi = useAnimatedStyle(() => {
    const larg = Math.min(1, Math.abs(pozicioni.get() - indeksi));
    return { transform: [{ translateY: larg * ULJA_E_IKONES }] };
  });
  const eBardha = useAnimatedStyle(() => {
    const larg = Math.abs(pozicioni.get() - indeksi);
    return { opacity: interpolate(larg, [0.2, 0.5], [1, 0], "clamp") };
  });
  const meNgjyre = useAnimatedStyle(() => {
    const larg = Math.abs(pozicioni.get() - indeksi);
    return { opacity: interpolate(larg, [0.2, 0.5], [0, 1], "clamp") };
  });

  return (
    <Animated.View style={[styles.ikona, vendi]}>
      <Animated.View style={meNgjyre}>
        <Ikona emri={tab.ikona} madhesia={25} ngjyra={ngjyrat.ari} />
      </Animated.View>
      <Animated.View style={[styles.mbiIkone, eBardha]}>
        <Ikona emri={tab.ikona} madhesia={25} ngjyra={ngjyrat.mbiAri} />
      </Animated.View>
      {tab.numri ? (
        <View style={styles.numri}>
          <Text style={styles.numriTeksti} maxFontSizeMultiplier={1}>
            {tab.numri > 99 ? "99+" : tab.numri}
          </Text>
        </View>
      ) : null}
    </Animated.View>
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

const IKONA = 26;

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    vendi: {
      position: "absolute",
      left: "50%",
    },
    trupi: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      borderTopLeftRadius: REZJA_LART,
      borderTopRightRadius: REZJA_LART,
      borderBottomLeftRadius: REZJA_POSHTE,
      borderBottomRightRadius: REZJA_POSHTE,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      boxShadow: "0px 12px 28px rgba(0,0,0,0.26)",
    },
    kodra: {
      position: "absolute",
      left: 0,
      top: 0,
    },
    rrethi: {
      position: "absolute",
      left: 0,
      top: SHIRITI.ngritja + QENDRA_E_RRETHIT - SHIRITI.rrethi / 2,
      width: SHIRITI.rrethi,
      height: SHIRITI.rrethi,
      borderRadius: SHIRITI.rrethi / 2,
      backgroundColor: ngjyrat.ari,
    },
    rreshti: {
      position: "absolute",
      left: ANASH,
      right: ANASH,
      top: 0,
      height: SHIRITI.ngritja + SHIRITI.lartesia,
      flexDirection: "row",
    },
    tabi: {
      flex: 1,
      alignItems: "center",
      paddingTop: SHIRITI.ngritja + QENDRA_E_RRETHIT - IKONA / 2,
    },
    shtypur: {
      opacity: 0.7,
    },
    ikona: {
      width: IKONA,
      height: IKONA,
      alignItems: "center",
      justifyContent: "center",
    },
    mbiIkone: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
    },
    numri: {
      position: "absolute",
      top: -6,
      right: -11,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: rrezja.plote,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: ngjyrat.teksti,
      borderWidth: 1.5,
      borderColor: ngjyrat.siperfaqja,
    },
    numriTeksti: {
      color: ngjyrat.siperfaqja,
      fontSize: 10,
      lineHeight: 13,
      fontWeight: "700",
    },
  });
