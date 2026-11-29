import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";
import type { Koordinata } from "../lib/tipet";
import { merrVendndodhjen } from "../lib/vendndodhja";

type Gjendja = {
  pika: Koordinata;
  // null derisa të dihet nëse leja është dhënë.
  kaLeje: boolean | null;
};

// Pa leje, harta qendrohet te Studio Burimi (Mitrovicë).
const PIKA_PA_LEJE: Koordinata = { lat: 42.8874874, lng: 20.8706086 };

// Vendndodhja e përdoruesit për hartën. Leja kërkohet vetëm kur hapet harta, jo më pas hyrjes.
export function useVendndodhjaIme() {
  const [gjendja, setGjendja] = useState<Gjendja>({ pika: PIKA_PA_LEJE, kaLeje: null });

  useEffect(() => {
    let aktiv = true;
    let ndalo: (() => void) | null = null;
    (async () => {
      try {
        let leja = await Location.getForegroundPermissionsAsync();
        if (!leja.granted && leja.canAskAgain) leja = await Location.requestForegroundPermissionsAsync();
        if (!leja.granted) {
          if (aktiv) setGjendja({ pika: PIKA_PA_LEJE, kaLeje: false });
          return;
        }
        const pozita = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!aktiv) return;
        setGjendja({ pika: { lat: pozita.coords.latitude, lng: pozita.coords.longitude }, kaLeje: true });
        // Si te Google Maps: pika ndiqet ndërsa klienti lëviz (çdo 50 m), që koha deri te Studio të
        // mbetet e saktë.
        const abonimi = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, distanceInterval: 50 },
          (p) => setGjendja({ pika: { lat: p.coords.latitude, lng: p.coords.longitude }, kaLeje: true }),
        );
        if (aktiv) ndalo = () => abonimi.remove();
        else abonimi.remove();
      } catch {
        if (aktiv) setGjendja({ pika: PIKA_PA_LEJE, kaLeje: false });
      }
    })();
    return () => {
      aktiv = false;
      ndalo?.();
    };
  }, []);

  // Kur sistemi s'e pyet më (leja u refuzua njëherë), hapen Cilësimet e telefonit.
  const kerkoLeje = useCallback(async () => {
    const leja = await Location.getForegroundPermissionsAsync().catch(() => null);
    if (leja && !leja.granted && !leja.canAskAgain) {
      void Linking.openSettings();
      return;
    }
    const pika = await merrVendndodhjen().catch(() => null);
    if (pika) setGjendja({ pika, kaLeje: true });
  }, []);

  return { ...gjendja, kerkoLeje };
}
