import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useTema } from "../context/TemaContext";

type Props = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// Sipërfaqe me ngjyrë të plotë për butonat mbi hartë, foto dhe kamera: pa xham dhe pa turbullim,
// njësoj në iOS, Android dhe web. Rrezja e këndeve vjen nga `style`.
export default function SiperfaqjaNotuese({ children, style }: Props) {
  const { ngjyrat } = useTema();
  return (
    <View style={[styles.baza, { backgroundColor: ngjyrat.siperfaqja, borderColor: ngjyrat.kufiri }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  baza: {
    overflow: "hidden",
    borderRadius: 12,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
