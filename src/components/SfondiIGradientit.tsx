import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTema } from "../context/TemaContext";

// Sfondi i tab-eve: gradient jeshil-gri nga lart poshtë, që kartat prej xhami të duken sipër tij.
export default function SfondiIGradientit({
  children,
}: {
  children: ReactNode;
}) {
  const { ngjyrat } = useTema();
  return (
    <View style={[styles.mbajtesi, { backgroundColor: ngjyrat.sfondi }]}>
      <LinearGradient
        colors={ngjyrat.gradientiISfondit}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  mbajtesi: {
    flex: 1,
  },
});
