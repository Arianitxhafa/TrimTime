import { hapCilesimetETelefonit } from "./cilesimetETelefonit";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { t as perkthe } from "i18next";
import { Alert, Platform } from "react-native";
import { gjendjaENjoftimeve, kerkoLejenENjoftimeve } from "./kujtesat";

const CELESI_JO_TANI = "studioburimi.njoftimet.joTani";
// Pas "Jo tani", pyetja nuk del sërish për tri ditë.
const PUSHIMI_MS = 3 * 24 * 60 * 60 * 1000;

// Pyetja për njoftimet kur hyn klienti ose stafi:
//  * pa pyetur ende: dritarja e sistemit (Allow / Don't Allow);
//  * të fikura më parë: iOS dhe Android nuk e tregojnë më dritaren e sistemit, ndaj del një pyetje e
//    thjeshtë që hap Cilësimet e telefonit;
//  * të lejuara: asgjë.
export async function pyetPerNjoftimet(): Promise<void> {
  if (Platform.OS === "web") return;
  const gjendja = await gjendjaENjoftimeve();
  if (gjendja === "lejuar") return;
  if (gjendja === "pa_pyetur") {
    await kerkoLejenENjoftimeve();
    return;
  }
  const joTani = Number((await AsyncStorage.getItem(CELESI_JO_TANI)) ?? 0);
  if (Date.now() - joTani < PUSHIMI_MS) return;
  Alert.alert(
    perkthe("lejaENjoftimeve.titulli"),
    perkthe("lejaENjoftimeve.teksti"),
    [
      {
        text: perkthe("lejaENjoftimeve.joTani"),
        style: "cancel",
        onPress: () =>
          void AsyncStorage.setItem(CELESI_JO_TANI, String(Date.now())),
      },
      {
        text: perkthe("lejaENjoftimeve.hapCilesimet"),
        onPress: () => hapCilesimetETelefonit(),
      },
    ],
  );
}
