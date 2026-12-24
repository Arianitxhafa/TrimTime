import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { pyetTeCilesimet } from "../lib/lejet";
import type { Koordinata } from "../lib/tipet";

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

// Klienti mund ta lejojë vetëm vendndodhjen e përafërt (disa kilometra); rruga do të ishte e gabuar.
function eshteEPerafert(leja: Location.LocationPermissionResponse): boolean {
  return leja.ios?.accuracy === "reduced" || leja.android?.accuracy === "coarse";
}

// Vendndodhja e saktë e përdoruesit për hartën. Leja kërkohet vetëm kur hapet harta, jo më pas
// hyrjes. Me `meNavigim` pika ndiqet çdo 5 m me saktësinë e navigimit; përndryshe çdo 50 m.
export function useVendndodhjaIme(meNavigim = false) {
  const [gjendja, setGjendja] = useState<Gjendja>({
    pika: PIKA_PA_LEJE,
    kursi: null,
    kaLeje: null,
  });
  const [ePerafert, setEPerafert] = useState(false);

  // Lexon pikën me lejen e dhënë; null kur s'ka leje ose GPS-i nuk përgjigjet.
  const lexo = useCallback(
    async (
      leja: Location.LocationPermissionResponse,
    ): Promise<Koordinata | null> => {
      try {
        if (!leja.granted) throw new Error("pa leje");
        setEPerafert(eshteEPerafert(leja));
        const pozita = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        const eRe = ngaPozita(pozita);
        setGjendja({ ...eRe, kaLeje: true });
        return eRe.pika;
      } catch {
        setGjendja({ pika: PIKA_PA_LEJE, kursi: null, kaLeje: false });
        return null;
      }
    },
    [],
  );

  // Dritarja e sistemit kur mund të dalë ende; përndryshe pyetja që hap Cilësimet e telefonit.
  const kerkoLeje = useCallback(async (): Promise<Koordinata | null> => {
    const eTanishme = await Location.getForegroundPermissionsAsync().catch(
      () => null,
    );
    if (!eTanishme) return null;
    if (!eTanishme.granted && !eTanishme.canAskAgain) {
      setGjendja({ pika: PIKA_PA_LEJE, kursi: null, kaLeje: false });
      pyetTeCilesimet("vendndodhja");
      return null;
    }
    const leja = eTanishme.granted
      ? eTanishme
      : await Location.requestForegroundPermissionsAsync().catch(
          () => eTanishme,
        );
    return lexo(leja);
  }, [lexo]);

  // Nga e përafërt te e saktë: Android e pyet sërish vetë, iOS e ndryshon vetëm te Cilësimet.
  const saktesoje = useCallback(async () => {
    if (Platform.OS === "android") {
      const leja = await Location.requestForegroundPermissionsAsync().catch(
        () => null,
      );
      if (leja?.granted && !eshteEPerafert(leja)) {
        await lexo(leja);
        return;
      }
    }
    pyetTeCilesimet("vendndodhjaESakte");
  }, [lexo]);

  // Leja kërkohet sapo hapet harta.
  useEffect(() => {
    // Gjendja ndryshon vetëm pasi përgjigjet sistemi, jo brenda efektit.
    void Promise.resolve().then(kerkoLeje);
  }, [kerkoLeje]);

  // Kur klienti kthehet nga Cilësimet me lejen e ndezur, rruga del vetë.
  const mungon = gjendja.kaLeje === false || ePerafert;
  useEffect(() => {
    if (!mungon) return;
    const abonimi = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      void Location.getForegroundPermissionsAsync()
        .then((leja) =>
          leja.granted && !eshteEPerafert(leja) ? lexo(leja) : null,
        )
        .catch(() => {});
    });
    return () => abonimi.remove();
  }, [mungon, lexo]);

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
        : { accuracy: Location.Accuracy.High, distanceInterval: 50 },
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

  return { ...gjendja, ePerafert, kerkoLeje, saktesoje };
}
