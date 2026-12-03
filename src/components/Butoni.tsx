import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated from "react-native-reanimated";
import { useTema } from "../context/TemaContext";
import { useShtypja } from "../hooks/useShtypja";
import { prekja } from "../lib/prekja";
import { rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { type EmriIkones } from "./Ikona";
import { SfondXhami } from "./Xham";

type Varianti = "kryesor" | "dytesor" | "rrezik";

type Props = {
  titulli: string;
  onPress: () => void;
  varianti?: Varianti;
  ikona?: EmriIkones;
  joAktiv?: boolean;
  ngarkohet?: boolean;
  style?: StyleProp<ViewStyle>;
};

function ngjyratEVariantit(
  ngjyrat: Ngjyrat,
  varianti: Varianti,
): { ngjyrimi: string | undefined; teksti: string; kufiri: string } {
  switch (varianti) {
    case "kryesor":
      return {
        // Xham i bardhë, si "Book a New Appointment" te fotoja.
        ngjyrimi: "rgba(255,255,255,0.2)",
        teksti: "#FFFFFF",
        kufiri: "rgba(255,255,255,0.4)",
      };
    case "dytesor":
      return {
        ngjyrimi: undefined,
        teksti: ngjyrat.teksti,
        kufiri: ngjyrat.kufiri,
      };
    case "rrezik":
      return {
        ngjyrimi: "rgba(255,90,80,0.18)",
        teksti: ngjyrat.rrezik,
        kufiri: ngjyrat.rrezikKufiri,
      };
  }
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Butoni prej xhami (Liquid Glass): xham i bardhë për veprimin kryesor, xham i pastër për veprimet dytësore
// dhe i kuq i lehtë për rrezikun, me kënde të vazhdueshme si në iOS.
export default function Butoni({
  titulli,
  onPress,
  varianti = "kryesor",
  ikona,
  joAktiv = false,
  ngarkohet = false,
  style,
}: Props) {
  const { ngjyrat } = useTema();
  const s = ngjyratEVariantit(ngjyrat, varianti);
  const shtypja = useShtypja();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={titulli}
      accessibilityState={{ disabled: joAktiv || ngarkohet, busy: ngarkohet }}
      disabled={joAktiv || ngarkohet}
      onPressIn={shtypja.onPressIn}
      onPressOut={shtypja.onPressOut}
      onPress={() => {
        if (varianti === "rrezik") prekja.mesatare();
        else prekja.lehte();
        onPress();
      }}
      style={[
        styles.butoni,
        { borderColor: s.kufiri },
        joAktiv && styles.joAktiv,
        shtypja.stili,
        style,
      ]}
    >
      <SfondXhami ngjyrimi={s.ngjyrimi} iPrekshem />
      {ngarkohet ? (
        <ActivityIndicator color={s.teksti} />
      ) : (
        ikona && <Ikona emri={ikona} madhesia={18} ngjyra={s.teksti} />
      )}
      <Text style={[styles.teksti, { color: s.teksti }]} numberOfLines={1}>
        {titulli}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  butoni: {
    minHeight: 54,
    paddingHorizontal: 22,
    borderRadius: rrezja.md,
    borderCurve: "continuous",
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  joAktiv: {
    opacity: 0.4,
  },
  teksti: {
    ...shkronjat.etiketeBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
});
