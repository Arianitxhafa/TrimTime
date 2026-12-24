import { Linking, Platform } from "react-native";

// Cilësimet e aplikacionit në telefon (lejet). Në web s'ekzistojnë, ndaj aty nuk bën asgjë.
export function hapCilesimetETelefonit() {
  if (Platform.OS === "web") return;
  void Linking.openSettings();
}
