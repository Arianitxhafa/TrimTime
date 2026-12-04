import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated from "react-native-reanimated";
import { useTema } from "../context/TemaContext";
import { useShtypja } from "../hooks/useShtypja";
import { prekja } from "../lib/prekja";
import { rrezja, shkronjat, type Ngjyrat } from "../theme";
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

type StiliIVariantit = {
  sfondi: string;
  teksti: string;
  ikona: string;
  kufiri: string;
  // Drita rreth butonit (hija me ngjyrë).
  drita: string;
  fortesiaEDrites: number;
  // Reflektimi i bardhë sipër (0 = pa reflektim).
  shkelqimi: number;
};

function stiliIVariantit(
  ngjyrat: Ngjyrat,
  varianti: Varianti,
  eshteErret: boolean,
): StiliIVariantit {
  switch (varianti) {
    case "kryesor":
      return {
        sfondi: ngjyrat.ari,
        teksti: ngjyrat.mbiAri,
        ikona: ngjyrat.mbiAri,
        kufiri: ngjyrat.gradientiAri[0],
        drita: ngjyrat.ari,
        fortesiaEDrites: eshteErret ? 0.6 : 0.4,
        shkelqimi: 0.32,
      };
    case "dytesor":
      return {
        sfondi: eshteErret ? ngjyrat.siperfaqja2 : ngjyrat.siperfaqja,
        teksti: ngjyrat.teksti,
        ikona: ngjyrat.ari,
        kufiri: ngjyrat.ari,
        drita: eshteErret ? ngjyrat.ari : "#000000",
        fortesiaEDrites: eshteErret ? 0.25 : 0.08,
        shkelqimi: eshteErret ? 0.1 : 0,
      };
    case "rrezik":
      return {
        sfondi: ngjyrat.rrezikSfond,
        teksti: ngjyrat.rrezik,
        ikona: ngjyrat.rrezik,
        kufiri: ngjyrat.rrezik,
        drita: ngjyrat.rrezik,
        fortesiaEDrites: eshteErret ? 0.3 : 0.12,
        shkelqimi: 0,
      };
  }
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Butoni i aplikacionit, i theksuar në të dyja pamjet: veprimi kryesor është portokalli me reflektim
// të bardhë sipër dhe dritë portokalli rreth tij; veprimet dytësore kanë kufi portokalli; rreziku
// kufi të kuq. Kënde të vazhdueshme si në iOS, shtypet me dridhje.
export default function Butoni({
  titulli,
  onPress,
  varianti = "kryesor",
  ikona,
  joAktiv = false,
  ngarkohet = false,
  style,
}: Props) {
  const { ngjyrat, eshteErret } = useTema();
  const s = stiliIVariantit(ngjyrat, varianti, eshteErret);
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
        {
          backgroundColor: s.sfondi,
          borderColor: s.kufiri,
          shadowColor: s.drita,
          shadowOpacity: joAktiv ? 0 : s.fortesiaEDrites,
        },
        joAktiv && styles.joAktiv,
        shtypja.stili,
        style,
      ]}
    >
      {s.shkelqimi > 0 ? (
        <View pointerEvents="none" style={styles.shkelqimiMbajtesi}>
          <LinearGradient
            colors={[`rgba(255,255,255,${s.shkelqimi})`, "rgba(255,255,255,0)"]}
            locations={[0, 0.6]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.vijaEDrites, { opacity: s.shkelqimi + 0.25 }]} />
        </View>
      ) : null}
      {ngarkohet ? (
        <ActivityIndicator color={s.teksti} />
      ) : (
        ikona && <Ikona emri={ikona} madhesia={18} ngjyra={s.ikona} />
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
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  // Reflektimi mbahet brenda këndeve të butonit, ndërsa drita (hija) mbetet jashtë tij.
  shkelqimiMbajtesi: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: rrezja.md - 1.5,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  vijaEDrites: {
    position: "absolute",
    top: 0,
    left: "12%",
    right: "12%",
    height: 1,
    backgroundColor: "#FFFFFF",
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
