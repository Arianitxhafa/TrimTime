import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { pyetTeCilesimet } from "../lib/lejet";
import { SAKTESIA_MINIMALE_M, type PikaGPS } from "../lib/navigimi";

// Pse nuk ka vendndodhje: mungon leja, GPS-i i telefonit është i fikur, ose s'ka sinjal.
export type ProblemiIVendndodhjes = "leja" | "gps" | "sinjali";

type Gjendja = {
  pika: PikaGPS;
  // Drejtimi i fundit i lëvizjes në gradë (0 = veri); null derisa klienti të lëvizë.
  kursi: number | null;
  // Metra në sekondë; null kur telefoni nuk e di.
  shpejtesia: number | null;
  // null derisa të dihet nëse leja është dhënë.
  kaLeje: boolean | null;
  problemi: ProblemiIVendndodhjes | null;
};

// Pa leje, harta qendrohet te Studio Burimi (Mitrovicë).
const PIKA_PA_LEJE: PikaGPS = {
  lat: 42.8874874,
  lng: 20.8706086,
  saktesia: null,
};

const paVendndodhje = (problemi: ProblemiIVendndodhjes): Gjendja => ({
  pika: PIKA_PA_LEJE,
  kursi: null,
  shpejtesia: null,
  kaLeje: false,
  problemi,
});

function ngaPozita(p: Location.LocationObject): Pick<Gjendja, "pika" | "kursi" | "shpejtesia"> {
  const kursi = p.coords.heading;
  const levizje = (p.coords.speed ?? 0) > 0.5;
  return {
    pika: {
      lat: p.coords.latitude,
      lng: p.coords.longitude,
      saktesia: p.coords.accuracy,
    },
    kursi: levizje && kursi != null && kursi >= 0 ? kursi : null,
    shpejtesia:
      p.coords.speed != null && p.coords.speed >= 0 ? p.coords.speed : null,
  };
}

// Klienti mund ta lejojë vetëm vendndodhjen e përafërt (disa kilometra); rruga do të ishte e gabuar.
function eshteEPerafert(leja: Location.LocationPermissionResponse): boolean {
  return leja.ios?.accuracy === "reduced" || leja.android?.accuracy === "coarse";
}

// Vendndodhja e saktë e përdoruesit për hartën. Leja kërkohet vetëm kur hapet harta, jo më pas
// hyrjes. Me `meNavigim` pika ndiqet çdo 5 m me saktësinë e navigimit; përndryshe çdo 10 m.
export function useVendndodhjaIme(meNavigim = false) {
  const [gjendja, setGjendja] = useState<Gjendja>({
    pika: PIKA_PA_LEJE,
    kursi: null,
    shpejtesia: null,
    kaLeje: null,
    problemi: null,
  });
  // Gjatë navigimit: leximi i fundit ishte tepër i pasaktë dhe u la jashtë.
  const [gpsIDobet, setGpsIDobet] = useState(false);
  const [ePerafert, setEPerafert] = useState(false);

  // Lexon pikën me lejen e dhënë; null kur s'ka leje ose GPS-i nuk përgjigjet.
  const lexo = useCallback(
    async (
      leja: Location.LocationPermissionResponse,
    ): Promise<PikaGPS | null> => {
      if (!leja.granted) {
        setGjendja(paVendndodhje("leja"));
        return null;
      }
      // Vendi që telefoni e di tashmë: rruga del menjëherë, pa pritur leximin e ri të GPS-it.
      const eFundit = await Location.getLastKnownPositionAsync({
        maxAge: 60_000,
        requiredAccuracy: 100,
      }).catch(() => null);
      if (eFundit) setGjendja({ ...ngaPozita(eFundit), kaLeje: true, problemi: null });
      try {
        setEPerafert(eshteEPerafert(leja));
        const pozita = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        const eRe = ngaPozita(pozita);
        setGjendja({ ...eRe, kaLeje: true, problemi: null });
        return eRe.pika;
      } catch {
        const iNdezur = await Location.hasServicesEnabledAsync().catch(
          () => true,
        );
        // Pa sinjal për lexim të ri mbetet vendi që telefoni e dinte.
        if (iNdezur && eFundit) return ngaPozita(eFundit).pika;
        setGjendja(paVendndodhje(iNdezur ? "sinjali" : "gps"));
        return null;
      }
    },
    [],
  );

  // Dritarja e sistemit kur mund të dalë ende; përndryshe pyetja që hap Cilësimet e telefonit.
  const kerkoLeje = useCallback(async (): Promise<PikaGPS | null> => {
    // GPS-i i fikur për gjithë telefonin: Android e ndez me një prekje, iOS vetëm te Cilësimet.
    if (!(await Location.hasServicesEnabledAsync().catch(() => true))) {
      const uNdez =
        Platform.OS === "android" &&
        (await Location.enableNetworkProviderAsync().then(
          () => true,
          () => false,
        ));
      if (!uNdez) {
        setGjendja(paVendndodhje("gps"));
        if (Platform.OS === "ios") pyetTeCilesimet("gps");
        return null;
      }
    }
    const eTanishme = await Location.getForegroundPermissionsAsync().catch(
      () => null,
    );
    if (!eTanishme) return null;
    if (!eTanishme.granted && !eTanishme.canAskAgain) {
      setGjendja(paVendndodhje("leja"));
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
    // Kur klienti ndalet, GPS-i nuk dërgon më lexime: shpejtësia e fundit do të mbetej në ekran.
    let ndalesa: ReturnType<typeof setTimeout> | undefined;
    Location.watchPositionAsync(
      meNavigim
        ? {
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 5,
            timeInterval: 1000,
          }
        : { accuracy: Location.Accuracy.High, distanceInterval: 10 },
      (p) => {
        const iDobet =
          meNavigim && (p.coords.accuracy ?? 0) > SAKTESIA_MINIMALE_M;
        setGpsIDobet(iDobet);
        if (iDobet) return;
        const eRe = ngaPozita(p);
        setGjendja((g) => ({
          ...eRe,
          kursi: eRe.kursi ?? g.kursi,
          kaLeje: true,
          problemi: null,
        }));
        clearTimeout(ndalesa);
        if (eRe.shpejtesia)
          ndalesa = setTimeout(
            () => setGjendja((g) => ({ ...g, shpejtesia: 0 })),
            5000,
          );
      },
    )
      .then((abonimi) => {
        if (aktiv) ndalo = () => abonimi.remove();
        else abonimi.remove();
      })
      .catch(() => {});
    return () => {
      aktiv = false;
      clearTimeout(ndalesa);
      ndalo?.();
    };
  }, [kaLeje, meNavigim]);

  return { ...gjendja, ePerafert, gpsIDobet, kerkoLeje, saktesoje };
}
