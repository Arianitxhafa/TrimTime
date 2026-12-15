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
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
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
// Koka e pikës niset e para dhe bishti e ndjek: largësia mes tyre e shtrin pikën.
const KOHA_E_KOKES = 440;
const VONESA_E_BISHTIT = 110;
const LEVIZJA = Easing.bezier(0.65, 0, 0.25, 1);
const DALJA = Easing.bezier(0.23, 1, 0.32, 1);
const RREZJA = SHIRITI.rrethi / 2;
const QENDRA_Y = SHIRITI.ngritja + QENDRA_E_RRETHIT;
const LARTESIA_E_PIKES = QENDRA_Y + RREZJA + 2;
const PIKEZA = 7;

const ShtegAnimuar = Animated.createAnimatedComponent(Path);

// Sa e shtrirë është pika: 0 në vend (rreth i plotë), 1 në mes të rrugës.
function shtrirja(koka: number, bishti: number): number {
  "worklet";
  return Math.min(1, Math.abs(koka - bishti) / (RREZJA * 1.5));
}

// Pika e ujit: gjysmë elipsi përpara dhe një bisht që ngushtohet prapa. Kur koka dhe bishti janë në
// të njëjtin vend, del rreth i plotë.
function formaEPikes(koka: number, bishti: number): string {
  "worklet";
  const K = 0.5523;
  const drejtimi = koka >= bishti ? 1 : -1;
  const sh = shtrirja(koka, bishti);
  const rx = RREZJA * (1 - 0.1 * sh);
  const ry = RREZJA * (1 - 0.38 * sh);
  const y = QENDRA_Y;
  const para = koka + drejtimi * rx;
  const prapa = koka - drejtimi * (rx + RREZJA * 1.15 * sh);
  const majaY = K * ry * (1 - 0.82 * sh);
  const krahu = drejtimi * K * rx;
  const krahuPrapa = krahu * (1 + 0.4 * sh);
  return (
    `M${koka} ${y - ry}` +
    ` C${koka + krahu} ${y - ry} ${para} ${y - K * ry} ${para} ${y}` +
    ` C${para} ${y + K * ry} ${koka + krahu} ${y + ry} ${koka} ${y + ry}` +
    ` C${koka - krahuPrapa} ${y + ry} ${prapa} ${y + majaY} ${prapa} ${y}` +
    ` C${prapa} ${y - majaY} ${koka - krahuPrapa} ${y - ry} ${koka} ${y - ry}Z`
  );
}

// Kodra: ngrihet butë nga buza e shiritit, mbi tab-in e hapur. Dy pikselët poshtë mbulojnë kufirin.
const FUNDI_I_KODRES = SHIRITI.ngritja + 2;
function formaEKodres(g: number): string {
  const k = SHIRITI.ngritja;
  return `M0 ${k} C${g * 0.45} ${k} ${g * 0.46} 1 ${g} 1 C${g * 1.54} 1 ${g * 1.55} ${k} ${g * 2} ${k}`;
}

type Props = Pick<BottomTabBarProps, "state" | "emitter" | "navigateToTab"> & {
  tabet: Tabi[];
};

// Shiriti i poshtëm i aplikacionit: pesë ikona dhe një rreth me ngjyrën e Studios, që rrjedh si pikë
// uji te tab-i i prekur, bashkë me kodrën. Rri pezull; ekranet lënë vend me useHapesiraETabeve.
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

  // Pozicionet maten në tab-e (0–4), që të mbeten të sakta kur ndryshon gjerësia e ekranit.
  const koka = useSharedValue(aktivi);
  const bishti = useSharedValue(aktivi);
  const pikeza = useSharedValue(0);
  const vendiIPikezes = useSharedValue(aktivi);
  const iFundit = useRef(aktivi);

  useEffect(() => {
    const nga = iFundit.current;
    if (nga === aktivi) return;
    iFundit.current = aktivi;
    const rruga = { duration: KOHA_E_KOKES, easing: LEVIZJA };
    koka.set(withTiming(aktivi, rruga));
    bishti.set(withDelay(VONESA_E_BISHTIT, withTiming(aktivi, rruga)));
    // Pikëza që shkëputet nga bishti dhe zhduket.
    vendiIPikezes.set(nga + Math.sign(aktivi - nga) * 0.32);
    pikeza.set(
      withSequence(
        withTiming(0, { duration: 0 }),
        withDelay(400, withTiming(1, { duration: 50 })),
        withTiming(0, { duration: 240, easing: LEVIZJA }),
      ),
    );
  }, [aktivi, koka, bishti, pikeza, vendiIPikezes]);

  const fillimi = ANASH + qeliza / 2;
  const formaEAnimuar = useAnimatedProps(() => ({
    d: formaEPikes(
      fillimi + qeliza * koka.get(),
      fillimi + qeliza * bishti.get(),
    ),
  }));
  const stiliIKodres = useAnimatedStyle(() => {
    const mesi = koka.get() * 0.75 + bishti.get() * 0.25;
    const sh = shtrirja(qeliza * koka.get(), qeliza * bishti.get());
    return {
      transform: [
        { translateX: fillimi + qeliza * mesi - gjysma },
        { scaleY: 1 - 0.55 * sh },
      ],
    };
  });
  const stiliIPikezes = useAnimatedStyle(() => ({
    opacity: pikeza.get() > 0 ? 1 : 0,
    transform: [
      { translateX: fillimi + qeliza * vendiIPikezes.get() - PIKEZA / 2 },
      { scale: pikeza.get() },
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
      <Svg
        width={gjeresia}
        height={LARTESIA_E_PIKES}
        style={styles.pika}
        pointerEvents="none"
      >
        <ShtegAnimuar animatedProps={formaEAnimuar} fill={ngjyrat.ari} />
      </Svg>
      <Animated.View
        style={[styles.pikeza, stiliIPikezes]}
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
            <IkonaETabit
              tab={tab}
              eHapur={i === aktivi}
              ana={Math.sign(aktivi - i)}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Ikona e tab-it të prekur ngrihet, zbardhet kur arrin pika dhe lëkundet si zile; ajo që lihet anohet
// pak nga pika që largohet dhe kthehet në vend.
function IkonaETabit({
  tab,
  eHapur,
  ana,
}: {
  tab: Tabi;
  eHapur: boolean;
  // Nga cila anë është tab-i i hapur: -1 majtas, 1 djathtas.
  ana: number;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const ngritja = useSharedValue(eHapur ? 1 : 0);
  const kendi = useSharedValue(0);
  const ishte = useRef(eHapur);

  useEffect(() => {
    if (ishte.current === eHapur) return;
    ishte.current = eHapur;
    const hap = (vlera: number, duration: number) =>
      withTiming(vlera, { duration, easing: Easing.inOut(Easing.quad) });
    if (eHapur) {
      ngritja.set(
        withDelay(230, withTiming(1, { duration: 240, easing: DALJA })),
      );
      kendi.set(
        withDelay(
          400,
          withSequence(hap(20, 110), hap(-15, 140), hap(8, 120), hap(0, 110)),
        ),
      );
    } else {
      ngritja.set(
        withDelay(90, withTiming(0, { duration: 260, easing: DALJA })),
      );
      kendi.set(withSequence(hap(ana * 9, 120), hap(0, 220)));
    }
  }, [eHapur, ana, ngritja, kendi]);

  const vendi = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - ngritja.get()) * ULJA_E_IKONES },
      { rotate: `${kendi.get()}deg` },
    ],
  }));
  const eBardha = useAnimatedStyle(() => ({
    opacity: interpolate(ngritja.get(), [0.1, 0.7], [0, 1], "clamp"),
  }));
  const meNgjyre = useAnimatedStyle(() => ({
    opacity: interpolate(ngritja.get(), [0.1, 0.7], [1, 0], "clamp"),
  }));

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
      transformOrigin: "bottom",
    },
    pika: {
      position: "absolute",
      left: 0,
      top: 0,
    },
    pikeza: {
      position: "absolute",
      left: 0,
      top: QENDRA_Y - PIKEZA / 2,
      width: PIKEZA,
      height: PIKEZA,
      borderRadius: PIKEZA / 2,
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
