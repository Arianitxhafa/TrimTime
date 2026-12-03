import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import type { ReactNode } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTema } from "../context/TemaContext";

type Props = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  // Fortësia e turbullimit në iOS para versionit 26 (1–100).
  intensiteti?: number;
  // Ngjyrim i lehtë i xhamit (p.sh. ngjyra e tab-it).
  ngjyrimi?: ColorValue;
  // Xhami reagon ndaj prekjes (shkëlqen dhe zmadhohet pak), si butonat e iOS 26.
  iPrekshem?: boolean;
};

// Liquid Glass ekziston vetëm në iOS 26+. Kontrollohet një herë: përgjigjja nuk ndryshon gjatë punës.
// isGlassEffectAPIAvailable mbron nga versionet beta të iOS 26 ku API-ja mungon.
const KA_LIQUID_GLASS =
  Platform.OS === "ios" &&
  isLiquidGlassAvailable() &&
  isGlassEffectAPIAvailable();

// Sipërfaqe prej xhami: Liquid Glass në iOS 26+, turbullim i sistemit në iOS më të vjetër dhe
// mbushje gjysmë e tejdukshme në Android dhe web. Rrezja e këndeve vjen nga `style`.
export default function Xham({
  children,
  style,
  intensiteti = 60,
  ngjyrimi,
  iPrekshem = false,
}: Props) {
  const { ngjyrat, eshteErret } = useTema();

  if (KA_LIQUID_GLASS) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={eshteErret ? "dark" : "light"}
        tintColor={ngjyrimi}
        isInteractive={iPrekshem}
        style={[styles.baza, style]}
      >
        <Shkelqimi />
        {children}
      </GlassView>
    );
  }

  // Pa Liquid Glass, xhami i ngjyrosur bëhet sipërfaqe me ngjyrë të plotë: përmbajtja mbi të
  // (ikona e bardhë) lexohet njësoj në çdo telefon.
  if (ngjyrimi) {
    return (
      <View style={[styles.baza, { backgroundColor: ngjyrimi }, style]}>
        <Shkelqimi />
        {children}
      </View>
    );
  }

  if (Platform.OS === "ios") {
    return (
      <BlurView
        intensity={intensiteti}
        tint={eshteErret ? "systemMaterialDark" : "systemMaterialLight"}
        style={[
          styles.baza,
          styles.meKufi,
          { borderColor: ngjyrat.kufiriXham },
          style,
        ]}
      >
        <Shkelqimi />
        {children}
      </BlurView>
    );
  }

  return (
    <View
      style={[
        styles.baza,
        styles.meKufi,
        { backgroundColor: ngjyrat.xham, borderColor: ngjyrat.kufiriXham },
        style,
      ]}
    >
      <Shkelqimi />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  baza: {
    overflow: "hidden",
    borderRadius: 12,
    borderCurve: "continuous",
  },
  meKufi: {
    borderWidth: StyleSheet.hairlineWidth,
  },
});

type PropsSfondi = {
  // Ngjyrim i lehtë i xhamit (p.sh. bakri te butoni kryesor).
  ngjyrimi?: string;
  // Xhami reagon ndaj prekjes (vetëm Liquid Glass).
  iPrekshem?: boolean;
};

// Shtresa e xhamit pas përmbajtjes së një karte, butoni ose fushe: vendoset si fëmija i parë i një
// View me `overflow: "hidden"` dhe `borderRadius`. Liquid Glass në iOS 26+, turbullim në iOS më të
// vjetër dhe mbushje e tejdukshme në Android.
export function SfondXhami({ ngjyrimi, iPrekshem = false }: PropsSfondi) {
  return (
    <>
      <XhamiIPaster ngjyrimi={ngjyrimi} iPrekshem={iPrekshem} />
      <Shkelqimi />
    </>
  );
}

function XhamiIPaster({ ngjyrimi, iPrekshem = false }: PropsSfondi) {
  if (KA_LIQUID_GLASS) {
    return (
      <GlassView
        pointerEvents="none"
        glassEffectStyle="regular"
        colorScheme="dark"
        tintColor={ngjyrimi}
        isInteractive={iPrekshem}
        style={StyleSheet.absoluteFill}
      />
    );
  }
  if (Platform.OS === "ios") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <BlurView
          intensity={40}
          tint="systemThinMaterialDark"
          style={StyleSheet.absoluteFill}
        />
        {ngjyrimi ? (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: ngjyrimi }]}
          />
        ) : null}
      </View>
    );
  }
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: ngjyrimi ?? "rgba(255,255,255,0.08)" },
      ]}
    />
  );
}

// Shkëlqimi i xhamit: dritë e butë nga këndi lart majtas që shuhet diagonalisht, dhe një vijë e
// hollë drite te buza e sipërme, si reflektimi i një xhami të vërtetë. Nuk prek prekjet.
function Shkelqimi() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[
          "rgba(255,255,255,0.24)",
          "rgba(255,255,255,0.07)",
          "rgba(255,255,255,0)",
        ]}
        locations={[0, 0.32, 0.62]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          "rgba(255,255,255,0)",
          "rgba(255,255,255,0.7)",
          "rgba(255,255,255,0)",
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={stiletEShkelqimit.vija}
      />
    </View>
  );
}

const stiletEShkelqimit = StyleSheet.create({
  vija: {
    position: "absolute",
    top: 0,
    left: "10%",
    right: "10%",
    height: StyleSheet.hairlineWidth * 2,
  },
});
