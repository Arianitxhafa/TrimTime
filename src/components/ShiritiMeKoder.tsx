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
import { prekja } from "../lib/prekja";
import { NGJYRAT_E_TABEVE } from "../lib/ngjyratETabeve";

const ShtegAnimuar = Animated.createAnimatedComponent(Path);

// Përmasat: kodra mbi shirit, lartësia e shiritit (pa zonën e sigurt) dhe rrethi i tab-it aktiv.
const KODRA = 30;
const LARTESIA = 64;
const RRETHI = 62;
const GJERESIA_E_KODRES = 78;
const KOHA_MS = 340;
const SHIRITI = "#1C1D24";

// Forma e shiritit: vija sipër ngrihet butë në një kodër mbi tab-in aktiv (`x` është qendra e tij).
function shtegu(x: number, gjeresia: number, lartesia: number): string {
  "worklet";
  const w = GJERESIA_E_KODRES;
  return [
    `M0,${KODRA}`,
    `L${x - w},${KODRA}`,
    `C${x - w * 0.45},${KODRA} ${x - w * 0.5},0 ${x},0`,
    `C${x + w * 0.5},0 ${x + w * 0.45},${KODRA} ${x + w},${KODRA}`,
    `L${gjeresia},${KODRA}`,
    `L${gjeresia},${lartesia}`,
    `L0,${lartesia}`,
    "Z",
  ].join(" ");
}

// Shiriti poshtë si te fotot: i errët, me një kodër që rrëshqet te tab-i i prekur dhe një rreth me
// ngjyrën e atij tab-i. Faqja e tab-it ka dritën e sfondit në të njëjtën ngjyrë.
export default function ShiritiMeKoder({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { width } = useWindowDimensions();
  const sa = state.routes.length;
  const gjeresiaETabit = width / sa;
  const lartesia = KODRA + LARTESIA + insets.bottom;
  const qendra = (i: number) => gjeresiaETabit * i + gjeresiaETabit / 2;

  const x = useSharedValue(qendra(state.index));
  const shkalla = useSharedValue(1);
  const [aktivi, setAktivi] = useState(state.index);

  useEffect(() => {
    x.value = withTiming(qendra(state.index), {
      duration: KOHA_MS,
      easing: Easing.out(Easing.cubic),
    });
    // Rrethi zvogëlohet gjatë rrëshqitjes dhe del sërish me ngjyrën e tab-it të ri.
    shkalla.value = withSequence(
      withTiming(0.7, {
        duration: KOHA_MS / 2,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(1, {
        duration: KOHA_MS / 2,
        easing: Easing.out(Easing.back(1.8)),
      }),
    );
    const k = setTimeout(() => setAktivi(state.index), KOHA_MS / 2);
    return () => clearTimeout(k);
    // Vetëm kur ndryshon tab-i ose gjerësia e ekranit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index, gjeresiaETabit]);

  const forma = useAnimatedProps(() => ({
    d: shtegu(x.value, width, lartesia),
  }));
  const stiliIRrethit = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - RRETHI / 2 }, { scale: shkalla.value }],
  }));

  const rutaAktive = state.routes[aktivi] ?? state.routes[state.index];
  const opsionetAktive = descriptors[rutaAktive.key]?.options;
  const ngjyraAktive = NGJYRAT_E_TABEVE[aktivi % NGJYRAT_E_TABEVE.length];

  return (
    <View
      style={[styles.mbajtesi, { height: lartesia }]}
      pointerEvents="box-none"
    >
      <Svg
        width={width}
        height={lartesia}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <ShtegAnimuar animatedProps={forma} fill={SHIRITI} />
      </Svg>

      {/* Rrethi i tab-it aktiv, në kodër. */}
      <Animated.View
        style={[
          styles.rrethi,
          { backgroundColor: ngjyraAktive },
          stiliIRrethit,
        ]}
        pointerEvents="none"
      >
        {opsionetAktive?.tabBarIcon?.({
          focused: true,
          color: "#FFFFFF",
          size: 28,
        })}
        <Distinktivi numri={opsionetAktive?.tabBarBadge} />
      </Animated.View>

      <View
        style={[styles.rreshti, { top: KODRA, height: LARTESIA }]}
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
              {/* Ikona e tab-it aktiv është te rrethi. */}
              <View style={i === aktivi ? styles.fshehur : null}>
                {options.tabBarIcon?.({
                  focused: false,
                  color: "#FFFFFF",
                  size: 26,
                })}
                <Distinktivi numri={options.tabBarBadge} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Distinktivi({ numri }: { numri: string | number | undefined }) {
  if (numri === undefined || numri === "" || numri === 0) return null;
  return (
    <View style={styles.distinktivi}>
      <Text style={styles.distinktiviTeksti}>{numri}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mbajtesi: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  // Qendra e rrethit pak nën majën e kodrës, si te fotot.
  rrethi: {
    position: "absolute",
    top: KODRA + 16 - RRETHI / 2,
    left: 0,
    width: RRETHI,
    height: RRETHI,
    borderRadius: RRETHI / 2,
    alignItems: "center",
    justifyContent: "center",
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
    justifyContent: "center",
    paddingTop: 2,
  },
  fshehur: {
    opacity: 0,
  },
  distinktivi: {
    position: "absolute",
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: "#FF4D5E",
    alignItems: "center",
    justifyContent: "center",
  },
  distinktiviTeksti: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
