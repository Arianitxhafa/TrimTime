import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

type Props = {
  gjeresia?: number;
  lartesia?: number;
  // Gjerësia e një vije; zakonisht sipas lartësisë (për shtyllat e larta, më e ngushtë).
  gjeresiaEVijes?: number;
  style?: StyleProp<ViewStyle>;
};

const NGJYRAT = ["#E5484D", "#F4F1EA", "#2F6FDE", "#F4F1EA"] as const;
// Sa zgjat një cikël i plotë i katër vijave.
const KOHA_E_CIKLIT_MS = 1400;

// Shtylla e berberit: vija të kuqe, të bardha dhe blu, si te dera e Studios. Vijat lëvizin
// pa ndalim kudo në aplikacion, përveç kur telefoni ka "Zvogëlo lëvizjen".
export default function ShiritiIBerberit({
  gjeresia = 120,
  lartesia = 10,
  gjeresiaEVijes,
  style,
}: Props) {
  const vija = gjeresiaEVijes ?? lartesia * 1.4;
  const cikli = vija * NGJYRAT.length;
  // Një cikël shtesë vijash, që gjatë lëvizjes të mos dalë asnjë hapësirë bosh.
  const sa = Math.ceil((gjeresia + lartesia * 2 + cikli) / vija) + 1;
  const [zhvendosja] = useState(() => new Animated.Value(0));
  const [paLevizje, setPaLevizje] = useState(false);

  useEffect(() => {
    let aktiv = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => aktiv && setPaLevizje(v),
    );
    const abonimi = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setPaLevizje,
    );
    return () => {
      aktiv = false;
      abonimi.remove();
    };
  }, []);

  useEffect(() => {
    if (paLevizje) {
      zhvendosja.setValue(0);
      return;
    }
    const cikliIPafund = Animated.loop(
      Animated.timing(zhvendosja, {
        toValue: -cikli,
        duration: KOHA_E_CIKLIT_MS,
        easing: Easing.linear,
        // Në web cikli me "native driver" ndalet pas rrotullimit të parë.
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    cikliIPafund.start();
    return () => cikliIPafund.stop();
  }, [paLevizje, cikli, zhvendosja]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.korniza,
        { width: gjeresia, height: lartesia, borderRadius: lartesia / 2 },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.rreshti,
          { marginLeft: -lartesia, transform: [{ translateX: zhvendosja }] },
        ]}
      >
        {Array.from({ length: sa }, (_, i) => (
          <View
            key={i}
            style={{
              width: vija,
              height: lartesia * 3,
              marginTop: -lartesia,
              backgroundColor: NGJYRAT[i % NGJYRAT.length],
              transform: [{ skewX: "-35deg" }],
            }}
          />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  korniza: {
    overflow: "hidden",
    backgroundColor: "#F4F1EA",
  },
  rreshti: {
    flexDirection: "row",
  },
});
