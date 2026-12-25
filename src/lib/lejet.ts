import * as ImagePicker from "expo-image-picker";
import { t } from "i18next";
import { Alert, PermissionsAndroid, Platform } from "react-native";
import { hapCilesimetETelefonit } from "./cilesimetETelefonit";

export type LlojiILejes = "fotot" | "mikrofoni" | "vendndodhja" | "vendndodhjaESakte" | "gps";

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

// Sa foto sheh aplikacioni: të gjitha, vetëm ato që ka zgjedhur klienti, ose asnjë.
export type QasjaTeFotot = "te_gjitha" | "te_zgjedhura" | "asnje";

// Android 13+: expo-image-picker nuk kërkon leje vetë, ndaj dritarja e sistemit hapet këtu. Nga
// Android 14 ajo ofron "Lejo të gjitha" ose "Zgjidh fotot".
async function kerkoFototNeAndroid(): Promise<QasjaTeFotot> {
  const { READ_MEDIA_IMAGES, READ_MEDIA_VISUAL_USER_SELECTED } =
    PermissionsAndroid.PERMISSIONS;
  const kaZgjedhje = Number(Platform.Version) >= 34;
  const gjendja = async (): Promise<QasjaTeFotot> => {
    if (await PermissionsAndroid.check(READ_MEDIA_IMAGES)) return "te_gjitha";
    return kaZgjedhje &&
      (await PermissionsAndroid.check(READ_MEDIA_VISUAL_USER_SELECTED))
      ? "te_zgjedhura"
      : "asnje";
  };
  const eTanishme = await gjendja();
  if (eTanishme !== "asnje") return eTanishme;
  await PermissionsAndroid.requestMultiple(
    kaZgjedhje
      ? [READ_MEDIA_IMAGES, READ_MEDIA_VISUAL_USER_SELECTED]
      : [READ_MEDIA_IMAGES],
  );
  return gjendja();
}

// Para se të hapet galeria: klienti lejon të gjitha fotot ose vetëm ato që zgjedh (iOS 14+,
// Android 14+). Kur e refuzon, del pyetja që hap Cilësimet.
export async function lejoFotot(): Promise<QasjaTeFotot> {
  if (Platform.OS === "web") return "te_gjitha";
  try {
    let qasja: QasjaTeFotot;
    if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
      qasja = await kerkoFototNeAndroid();
    } else {
      const leja = await ImagePicker.requestMediaLibraryPermissionsAsync();
      qasja = !leja.granted
        ? "asnje"
        : leja.accessPrivileges === "limited"
          ? "te_zgjedhura"
          : "te_gjitha";
    }
    if (qasja === "asnje") pyetTeCilesimet("fotot");
    return qasja;
  } catch {
    // Zgjedhësi i sistemit punon edhe pa leje dhe i jep aplikacionit vetëm foton e zgjedhur.
    return "te_gjitha";
  }
}
