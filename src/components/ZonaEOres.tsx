import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTema } from "../context/TemaContext";

// Ora dhe bateria të bardha, për ekranet me foto të errët sipër. Vlen vetëm sa ekrani është i hapur:
// tab-et dhe ekranet poshtë të tjerëve mbeten të ngarkuara dhe përndryshe do ta ndryshonin edhe atje.
export function OraMbiFoto({ aktive = true }: { aktive?: boolean }) {
  const iHapur = useIsFocused();
  return aktive && iHapur ? <StatusBar style="light" /> : null;
}

// Sfond i plotë pas orës: në ekranet pa header përmbajtja që lëviz nuk përzihet me orën.
export function SfondiIOres() {
  const { ngjyrat } = useTema();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      style={[styles.rripi, { height: insets.top, backgroundColor: ngjyrat.sfondi }]}
    />
  );
}

const styles = StyleSheet.create({
  rripi: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
});
