import type { BottomTabBarProps } from "expo-router/tabs";
import { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useStilet, useTema } from "../context/TemaContext";
import { prekja } from "../lib/prekja";
import { shkronjat, type Ngjyrat } from "../theme";

const ShtegAnimuar = Animated.createAnimatedComponent(Path);

// Përmasat: lartësia e shiritit (pa zonën e sigurt), rrethi i tab-it aktiv dhe kthesa rreth tij.
const LARTESIA = 64;
const RRETHI = 56;
const HAPESIRA_RRETH_RRETHIT = 7;
const RREZJA_E_KTHESES = RRETHI / 2 + HAPESIRA_RRETH_RRETHIT;
// Sa del rrethi mbi vijën e shiritit.
const NGRITJA = RRETHI / 2 + 6;
const KOHA_MS = 320;

// Forma e shiritit me kthesën te tab-i aktiv: vija sipër zbret butë në një gropë rreth rrethit dhe
// ngjitet sërish. `x` është qendra e tab-it aktiv.
function shtegu(x: number, gjeresia: number, lartesia: number): string {
  "worklet";
  const r = RREZJA_E_KTHESES;
  const thellesia = r + 2;
  const supi = 22;
  return [
    `M0,0`,
    `L${x - r - supi},0`,
    `C${x - r - 6},0 ${x - r},${thellesia} ${x},${thellesia}`,
    `C${x + r},${thellesia} ${x + r + 6},0 ${x + r + supi},0`,
    `L${gjeresia},0`,
    `L${gjeresia},${lartesia}`,
    `L0,${lartesia}`,
    `Z`,
  ].join(" ");
}

// Shiriti poshtë si te videoja: tab-i aktiv ngrihet në një rreth mbi shirit, në një kthesë të lakuar
// që rrëshqet te tab-i që prek klienti. Për tab-et e klientit dhe të stafit.
export default function ShiritiILakuar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const { width } = useWindowDimensions();
  const sa = state.routes.length;
  const gjeresiaETabit = width / sa;
  const lartesia = LARTESIA + insets.bottom;
  const qendra = (i: number) => gjeresiaETabit * i + gjeresiaETabit / 2;

  const x = useSharedValue(qendra(state.index));
  const shkalla = useSharedValue(1);
  const [aktivi, setAktivi] = useState(state.index);

  useEffect(() => {
    x.value = withTiming(qendra(state.index), {
      duration: KOHA_MS,
      easing: Easing.out(Easing.cubic),
    });
    // Rrethi zvogëlohet pak gjatë rrëshqitjes dhe del sërish te tab-i i ri, si te videoja.
    shkalla.value = withSequence(
      withTiming(0.8, {
        duration: KOHA_MS / 2,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(1, {
        duration: KOHA_MS / 2,
        easing: Easing.out(Easing.back(1.6)),
      }),
    );
    const k = setTimeout(() => setAktivi(state.index), KOHA_MS / 2);
    return () => clearTimeout(k);
    // Vetëm kur ndryshon tab-i ose gjerësia e ekranit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index, gjeresiaETabit]);

  const formaEShiritit = useAnimatedProps(() => ({
    d: shtegu(x.value, width, lartesia),
  }));
  const stiliIRrethit = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - RRETHI / 2 }, { scale: shkalla.value }],
  }));

  const ruta = state.routes[aktivi] ?? state.routes[state.index];
  const opsionetAktive = descriptors[ruta.key]?.options;

  return (
    <View
      style={[styles.mbajtesi, { height: lartesia + NGRITJA }]}
      pointerEvents="box-none"
    >
      <Svg
        width={width}
        height={lartesia}
        style={[styles.forma, { top: NGRITJA }]}
        pointerEvents="none"
      >
        <ShtegAnimuar
          animatedProps={formaEShiritit}
          fill={ngjyrat.shiritiPoshte}
        />
      </Svg>

      {/* Rrethi i tab-it aktiv, mbi kthesë. */}
      <Animated.View
        style={[styles.rrethi, stiliIRrethit]}
        pointerEvents="none"
      >
        {opsionetAktive?.tabBarIcon?.({
          focused: true,
          color: ngjyrat.mbiAri,
          size: 24,
        })}
        <Distinktivi numri={opsionetAktive?.tabBarBadge} />
      </Animated.View>

      <View
        style={[styles.rreshti, { top: NGRITJA, height: LARTESIA }]}
        role="tablist"
      >
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const iZgjedhur = i === state.index;
          const titulli = options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              role="tab"
              accessibilityRole="tab"
              accessibilityState={{ selected: iZgjedhur }}
              accessibilityLabel={`${titulli}, ${i + 1} / ${sa}`}
              onPress={() => {
                const ngjarja = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!iZgjedhur && !ngjarja.defaultPrevented) {
                  prekja.zgjedhje();
                  navigateToTab(route.key);
                }
              }}
              onLongPress={() =>
                emitter.emit({ type: "tabLongPress", target: route.key })
              }
              style={styles.tabi}
            >
              {/* Ikona e tab-it aktiv është te rrethi; këtu mbetet vetëm emri. */}
              <View style={[styles.ikona, i === aktivi && styles.fshehur]}>
                {options.tabBarIcon?.({
                  focused: false,
                  color: ngjyrat.shiritiPoshteIkona,
                  size: 22,
                })}
                <Distinktivi numri={options.tabBarBadge} />
              </View>
              <Text
                style={[styles.titulli, iZgjedhur && styles.titulliAktiv]}
                numberOfLines={1}
              >
                {titulli}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: insets.bottom }} />
    </View>
  );
}

function Distinktivi({ numri }: { numri: string | number | undefined }) {
  const styles = useStilet(krijoStilet);
  if (numri === undefined || numri === "" || numri === 0) return null;
  return (
    <View style={styles.distinktivi}>
      <Text style={styles.distinktiviTeksti}>{numri}</Text>
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    mbajtesi: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
    },
    forma: {
      position: "absolute",
      left: 0,
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -3 },
    },
    // Qendra e rrethit bie mbi vijën e shiritit, në mes të kthesës.
    rrethi: {
      position: "absolute",
      top: NGRITJA - RRETHI / 2,
      left: 0,
      width: RRETHI,
      height: RRETHI,
      borderRadius: RRETHI / 2,
      backgroundColor: ngjyrat.ari,
      // Unaza krem rreth rrethit të kuq, si te tabela e berberit.
      borderWidth: 3,
      borderColor: ngjyrat.sfondi,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000",
      shadowOpacity: 0.16,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 6,
    },
    rreshti: {
      position: "absolute",
      left: 0,
      right: 0,
      flexDirection: "row",
    },
    tabi: {
      flex: 1,
      alignItems: "center",
      justifyContent: "flex-end",
      paddingBottom: 8,
      gap: 3,
    },
    ikona: {
      height: 26,
      alignItems: "center",
      justifyContent: "center",
    },
    fshehur: {
      opacity: 0,
    },
    titulli: {
      ...shkronjat.etikete,
      color: ngjyrat.shiritiPoshteIkona,
      fontSize: 11,
    },
    titulliAktiv: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.theksi,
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
