import { hapCilesimetETelefonit } from "./cilesimetETelefonit";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { t as perkthe } from "i18next";
import { Alert, AppState, Platform } from "react-native";
import { gjendjaENjoftimeve, kerkoLejenENjoftimeve } from "./kujtesat";
import { regjistroNjoftimetPush } from "./njoftimetPush";

const CELESI_JO_TANI = "studioburimi.njoftimet.joTani";
// Pas "Jo tani", pyetja nuk del sërish për tri ditë.
const PUSHIMI_MS = 3 * 24 * 60 * 60 * 1000;

// Hap Cilësimet; kur përdoruesi kthehet me njoftimet e ndezura, telefoni regjistrohet menjëherë për
// njoftimet nga serveri, pa pritur hapjen tjetër të aplikacionit.
export function ndizNjoftimetTeCilesimet() {
  const abonimi = AppState.addEventListener("change", (gjendja) => {
    if (gjendja !== "active") return;
    abonimi.remove();
    void regjistroNjoftimetPush().catch(() => {});
  });
  hapCilesimetETelefonit();
}

// Pyetja për njoftimet kur hyn klienti ose stafi:
//  * pa pyetur ende: dritarja e sistemit (Allow / Don't Allow);
//  * të fikura më parë: iOS dhe Android nuk e tregojnë më dritaren e sistemit, ndaj del një pyetje e
//    thjeshtë që hap Cilësimet e telefonit;
//  * të lejuara: asgjë.
// "Jo tani" vlen vetëm për atë llogari: një klient i ri në të njëjtin telefon pyetet sërish.
export async function pyetPerNjoftimet(perdoruesiId: string): Promise<void> {
  const celesiJoTani = `${CELESI_JO_TANI}.${perdoruesiId}`;
  if (Platform.OS === "web") return;
  const gjendja = await gjendjaENjoftimeve();
  if (gjendja === "lejuar") return;
  if (gjendja === "pa_pyetur") {
    await kerkoLejenENjoftimeve();
    return;
  }
  const joTani = Number((await AsyncStorage.getItem(celesiJoTani)) ?? 0);
  if (Date.now() - joTani < PUSHIMI_MS) return;
  Alert.alert(
    perkthe("lejaENjoftimeve.titulli"),
    perkthe("lejaENjoftimeve.teksti"),
    [
      {
        text: perkthe("lejaENjoftimeve.joTani"),
        style: "cancel",
        onPress: () =>
          void AsyncStorage.setItem(celesiJoTani, String(Date.now())),
      },
      {
        text: perkthe("lejaENjoftimeve.hapCilesimet"),
        onPress: ndizNjoftimetTeCilesimet,
      },
    ],
  );
}
