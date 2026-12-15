import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Masat e shiritit të poshtëm me kodër (src/components/ShiritiMeKoder.tsx).
export const SHIRITI = {
  anash: 12,
  poshte: 8,
  lartesia: 64,
  // Në iPhone pa buton fizik, shiriti përfshin edhe vijën e sistemit (home indicator).
  vendiIVijes: 18,
  rrethi: 52,
  // Sa del kodra mbi buzën e sipërme të shiritit.
  ngritja: 16,
} as const;

export function useMasatEShiritit() {
  const insets = useSafeAreaInsets();
  const meVije = Platform.OS === "ios" && insets.bottom > 0;
  const lartesia = SHIRITI.lartesia + (meVije ? SHIRITI.vendiIVijes : 0);
  // Në Android shiriti rri mbi butonat e sistemit.
  const poshte = SHIRITI.poshte + (meVije ? 0 : insets.bottom);
  return { lartesia, poshte, gjithsej: lartesia + poshte + SHIRITI.ngritja };
}

// Sa hapësirë duhet lënë në fund të një ekrani tab-i, që shiriti të mos e mbulojë përmbajtjen.
export function useHapesiraETabeve(): number {
  return useMasatEShiritit().gjithsej + 12;
}
