import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { useTema } from "../context/TemaContext";
import { useShtypja } from "../hooks/useShtypja";
import { prekja } from "../lib/prekja";
import { hijet, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { type EmriIkones } from "./Ikona";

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
): { sfondi: string; teksti: string; kufiri: string } {
  switch (varianti) {
    case "kryesor":
      // Kornizë portokalli pak më e errët se butoni, që buza të dallohet.
      return { sfondi: ngjyrat.ari, teksti: ngjyrat.mbiAri, kufiri: ngjyrat.gradientiAri[2] };
    case "dytesor":
      return { sfondi: ngjyrat.siperfaqja2, teksti: ngjyrat.teksti, kufiri: ngjyrat.kufiri };
    case "rrezik":
      return { sfondi: ngjyrat.siperfaqja2, teksti: ngjyrat.rrezik, kufiri: ngjyrat.rrezikKufiri };
  }
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Butoni në stilin e Apple: ar shampanjë (i zi në dritë) ose gri e sistemit për veprimet dytësore,
// me kënde të vazhdueshme si në iOS. Shtypet me animacion dhe dridhje.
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
        { backgroundColor: s.sfondi, borderColor: s.kufiri },
        varianti === "kryesor" && !joAktiv && hijet.ari,
        joAktiv && styles.joAktiv,
        shtypja.stili,
        style,
      ]}
    >
      {ngarkohet ? (
        <ActivityIndicator color={s.teksti} />
      ) : (
        ikona && <Ikona emri={ikona} madhesia={18} ngjyra={s.teksti} />
      )}
      <Text
        style={[styles.teksti, { color: s.teksti }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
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
    borderWidth: 1.5,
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
    flexShrink: 1,
    fontSize: 17,
    letterSpacing: -0.2,
  },
});
