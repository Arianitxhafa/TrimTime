import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Lejet e njoftimeve dhe njoftimet e menjëhershme në telefon. Kujtesat e termineve (24 dhe 2 orë para)
// dhe "Si ishte qethja?" i dërgon serveri (dergo_kujtesat në databazë), që të mos vijnë kurrë për një
// termin të anuluar ndërkohë.

const KANALI = "kujtesat";
const PARASHTESA = "trimtime.kujtesat.";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function kaLeje(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  return (await Notifications.getPermissionsAsync()).granted;
}

export type GjendjaELejes = "lejuar" | "refuzuar" | "pa_pyetur";

export async function gjendjaENjoftimeve(): Promise<GjendjaELejes> {
  if (Platform.OS === "web") return "refuzuar";
  const leja = await Notifications.getPermissionsAsync();
  return leja.granted ? "lejuar" : leja.canAskAgain ? "pa_pyetur" : "refuzuar";
}

// Thirret nga ekrani i lejeve pas hyrjes së parë.
export async function kerkoLejenENjoftimeve(): Promise<GjendjaELejes> {
  if (Platform.OS === "web") return "refuzuar";
  const leja = await Notifications.requestPermissionsAsync();
  return leja.granted ? "lejuar" : leja.canAskAgain ? "pa_pyetur" : "refuzuar";
}

// Njoftim i menjëhershëm kur lirohet një orë në listën e pritjes. Pa server push, vjen vetëm
// kur aplikacioni është i hapur ose në sfond; push nga serveri shtohet me development build.
export async function njoftoOrenELire(
  titulli: string,
  teksti: string,
  te: { lokaliId: string; data: string; sherbimiId?: string },
) {
  // Prekja e njoftimit hap rezervimin direkt te dita dhe shërbimi që klienti priste.
  const parametrat = new URLSearchParams({
    data: te.data,
    ...(te.sherbimiId ? { sherbimiId: te.sherbimiId } : {}),
  });
  const url = `/rezervo/${te.lokaliId}?${parametrat.toString()}`;
  try {
    if (!(await kaLeje())) return;
    await Notifications.setNotificationChannelAsync(KANALI, {
      name: titulli,
      // AndroidImportance eksportohet si enum i kompiluar, që eslint-plugin-import nuk e njeh.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
    });
    await Notifications.scheduleNotificationAsync({
      content: { title: titulli, body: teksti, data: { ...te, url } },
      trigger: null,
    });
  } catch {
    // Lista në ekran tregon gjithsesi orën e liruar.
  }
}

// Njoftim i menjëhershëm për një ndryshim te terminet (shih useNjoftimetNeApp).
export async function njoftoMenjehere(titulli: string, teksti: string, url: string) {
  try {
    if (!(await kaLeje())) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: titulli, body: teksti, sound: true, data: { url } },
      trigger: null,
    });
  } catch {
    // Lista në ekran e tregon gjithsesi ndryshimin.
  }
}

// Versionet e vjetra i planifikonin kujtesat në telefon. Hiqen sa herë hapet aplikacioni, që të mos vijnë
// dy herë ose për një termin që s'vlen më.
export async function hiqKujtesatEVjetra() {
  if (Platform.OS === "web") return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const celesat = await AsyncStorage.getAllKeys();
    for (const celesi of celesat) {
      if (celesi.startsWith(PARASHTESA)) await AsyncStorage.removeItem(celesi);
    }
  } catch {
    // Provohet sërish te hapja tjetër.
  }
}
