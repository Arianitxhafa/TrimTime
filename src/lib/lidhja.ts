import { focusManager, onlineManager } from "@tanstack/react-query";
import { AppState, Platform } from "react-native";
import * as Network from "expo-network";
import { useSyncExternalStore } from "react";

// A ka internet telefoni? iOS nuk e dallon "WiFi pa internet", ndaj aty mjafton lidhja.
function kaInternet(gjendja: Network.NetworkState): boolean {
  if (gjendja.isConnected === false) return false;
  return gjendja.isInternetReachable !== false;
}

// React Query ndalon kërkesat kur s'ka internet dhe i rinis vetë kur kthehet lidhja.
// Faqet e web-it përgatiten edhe në server, ku s'ka shfletues (window) dhe s'ka çfarë të dëgjohet.
const neServer = Platform.OS === "web" && typeof window === "undefined";
if (!neServer) onlineManager.setEventListener((vendosOnline) => {
  Network.getNetworkStateAsync()
    .then((gjendja) => vendosOnline(kaInternet(gjendja)))
    .catch(() => {});
  const abonimi = Network.addNetworkStateListener((gjendja) => vendosOnline(kaInternet(gjendja)));
  return () => abonimi.remove();
});

export function eshteOnline(): boolean {
  return onlineManager.isOnline();
}

// Për ekranet: rifreskohet sa herë ndryshon lidhja.
export function useEshteOnline(): boolean {
  return useSyncExternalStore(
    (ndryshim) => onlineManager.subscribe(ndryshim),
    () => onlineManager.isOnline(),
    () => true,
  );
}

// Kur aplikacioni kthehet nga sfondi, të dhënat e vjetra rifreskohen vetë. Në telefon React Query s'e
// di vetë këtë (në web e kupton nga dritarja e shfletuesit).
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (gjendja) => {
    focusManager.setFocused(gjendja === "active");
  });
}
