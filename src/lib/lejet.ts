import * as ImagePicker from "expo-image-picker";
import { t } from "i18next";
import { Alert, PermissionsAndroid, Platform } from "react-native";
import { hapCilesimetETelefonit } from "./cilesimetETelefonit";

export type LlojiILejes = "fotot" | "mikrofoni" | "vendndodhja" | "vendndodhjaESakte";

// Pasi leja refuzohet, iOS dhe Android nuk e tregojnë më dritaren e sistemit: kjo pyetje shpjegon
// pse duhet leja dhe hap Cilësimet e telefonit.
export function pyetTeCilesimet(lloji: LlojiILejes) {
  if (Platform.OS === "web") return;
  Alert.alert(t(`lejaEFikur.${lloji}Titulli`), t(`lejaEFikur.${lloji}Teksti`), [
    { text: t("lejaENjoftimeve.joTani"), style: "cancel" },
    {
      text: t("lejaENjoftimeve.hapCilesimet"),
      onPress: hapCilesimetETelefonit,
    },
  ]);
}

// Android 13+: expo-image-picker nuk kërkon leje vetë, ndaj dritarja e sistemit hapet këtu. Nga
// Android 14 ajo ofron "Lejo të gjitha" ose "Zgjidh fotot".
async function kerkoFototNeAndroid(): Promise<boolean> {
  const { READ_MEDIA_IMAGES, READ_MEDIA_VISUAL_USER_SELECTED } =
    PermissionsAndroid.PERMISSIONS;
  const teGjitha = await PermissionsAndroid.check(READ_MEDIA_IMAGES);
  const kaZgjedhje = Number(Platform.Version) >= 34;
  if (
    teGjitha ||
    (kaZgjedhje &&
      (await PermissionsAndroid.check(READ_MEDIA_VISUAL_USER_SELECTED)))
  )
    return true;
  const pergjigjet = await PermissionsAndroid.requestMultiple(
    kaZgjedhje
      ? [READ_MEDIA_IMAGES, READ_MEDIA_VISUAL_USER_SELECTED]
      : [READ_MEDIA_IMAGES],
  );
  return Object.values(pergjigjet).includes(PermissionsAndroid.RESULTS.GRANTED);
}

// Para se të hapet galeria: klienti lejon të gjitha fotot ose vetëm ato që zgjedh (iOS 14+,
// Android 14+). Të dyja mjaftojnë; false vetëm kur e refuzon.
export async function lejoFotot(): Promise<boolean> {
  if (Platform.OS === "web") return true;
  try {
    const lejuar =
      Platform.OS === "android" && Number(Platform.Version) >= 33
        ? await kerkoFototNeAndroid()
        : (await ImagePicker.requestMediaLibraryPermissionsAsync()).granted;
    if (!lejuar) pyetTeCilesimet("fotot");
    return lejuar;
  } catch {
    // Zgjedhësi i sistemit punon edhe pa leje dhe i jep aplikacionit vetëm foton e zgjedhur.
    return true;
  }
}
