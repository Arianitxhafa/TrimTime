import { hapCilesimetETelefonit } from "../lib/cilesimetETelefonit";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import type { Koordinata } from "../lib/tipet";
import { merrVendndodhjen } from "../lib/vendndodhja";

type Gjendja = {
  pika: Koordinata;
  // Drejtimi i lëvizjes në gradë (0 = veri); null kur klienti s'po lëviz.
  kursi: number | null;
  // null derisa të dihet nëse leja është dhënë.
  kaLeje: boolean | null;
};

// Pa leje, harta qendrohet te Studio Burimi (Mitrovicë).
const PIKA_PA_LEJE: Koordinata = { lat: 42.8874874, lng: 20.8706086 };

function ngaPozita(p: Location.LocationObject): Omit<Gjendja, "kaLeje"> {
  const kursi = p.coords.heading;
  const levizje = (p.coords.speed ?? 0) > 0.5;
  return {
    pika: { lat: p.coords.latitude, lng: p.coords.longitude },
    kursi: levizje && kursi != null && kursi >= 0 ? kursi : null,
  };
}

// Vendndodhja e përdoruesit për hartën. Leja kërkohet vetëm kur hapet harta, jo më pas hyrjes.
// Me `meNavigim` pika ndiqet çdo 5 m me saktësinë e navigimit; përndryshe çdo 50 m.
export function useVendndodhjaIme(meNavigim = false) {
  const [gjendja, setGjendja] = useState<Gjendja>({
    pika: PIKA_PA_LEJE,
    kursi: null,
    kaLeje: null,
  });

  // Leja dhe pika e parë.
  useEffect(() => {
    let aktiv = true;
    (async () => {
      try {
        let leja = await Location.getForegroundPermissionsAsync();
        if (!leja.granted && leja.canAskAgain)
          leja = await Location.requestForegroundPermissionsAsync();
        if (!leja.granted) {
          if (aktiv)
            setGjendja({ pika: PIKA_PA_LEJE, kursi: null, kaLeje: false });
          return;
        }
        const pozita = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (aktiv) setGjendja({ ...ngaPozita(pozita), kaLeje: true });
      } catch {
        if (aktiv)
          setGjendja({ pika: PIKA_PA_LEJE, kursi: null, kaLeje: false });
      }
    })();
    return () => {
      aktiv = false;
    };
  }, []);

  // Ndjekja: nis pasi të jepet leja dhe ndryshon shpeshtësinë kur nis ose mbaron navigimi.
  const kaLeje = gjendja.kaLeje;
  useEffect(() => {
    if (kaLeje !== true) return;
    let aktiv = true;
    let ndalo: (() => void) | null = null;
    Location.watchPositionAsync(
      meNavigim
        ? {
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 5,
            timeInterval: 1000,
          }
        : { accuracy: Location.Accuracy.Balanced, distanceInterval: 50 },
      (p) => setGjendja({ ...ngaPozita(p), kaLeje: true }),
    )
      .then((abonimi) => {
        if (aktiv) ndalo = () => abonimi.remove();
        else abonimi.remove();
      })
      .catch(() => {});
    return () => {
      aktiv = false;
      ndalo?.();
    };
  }, [kaLeje, meNavigim]);

  // Kur sistemi s'e pyet më (leja u refuzua njëherë), hapen Cilësimet e telefonit.
  // Kthen pikën kur leja jepet, përndryshe null.
  const kerkoLeje = useCallback(async (): Promise<Koordinata | null> => {
    const leja = await Location.getForegroundPermissionsAsync().catch(
      () => null,
    );
    if (leja && !leja.granted && !leja.canAskAgain) {
      hapCilesimetETelefonit();
      return null;
    }
    const pika = await merrVendndodhjen().catch(() => null);
    if (pika) setGjendja({ pika, kursi: null, kaLeje: true });
    return pika;
  }, []);

  return { ...gjendja, kerkoLeje };
}
