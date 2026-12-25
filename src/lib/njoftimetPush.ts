import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { t as perkthe } from "i18next";
import { Platform } from "react-native";
import { supabase } from "./supabase";

// Njoftimet push nga serveri (funksioni "dergo-njoftimin"): berberi merr kërkesën e re për termin,
// klienti merr konfirmimin ose refuzimin. Telefoni ruan në databazë "adresën" e vet të njoftimeve
// (Expo push token) pas hyrjes dhe e fshin para daljes.
//
// projectId jepet këtu dhe jo në app.json, që Expo Go të vazhdojë të hapë projektin pa kërkuar
// llogarinë e Expo-s. Në Expo Go në Android push-i s'punon: atëherë thjesht s'ka token.

const PROJEKTI_EAS = "c7c3162d-5e73-4551-9bcd-c59f21c01dc4";
const CELESI = "studioburimi.njoftimet.tokeni";
export const KANALI_I_TERMINEVE = "terminet";

export async function regjistroNjoftimetPush(): Promise<void> {
  if (Platform.OS === "web") return;
  const leja = await Notifications.getPermissionsAsync();
  if (!leja.granted) return;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(KANALI_I_TERMINEVE, {
      name: perkthe("kujtesat.kanaliTerminet"),
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const projectId = Constants.easConfig?.projectId ?? PROJEKTI_EAS;
  const { data: tokeni } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.rpc("ruaj_tokenin_e_njoftimeve", {
    p_tokeni: tokeni,
    p_platforma: Platform.OS,
  });
  if (error) throw error;
  await AsyncStorage.setItem(CELESI, tokeni);
}

// Para daljes nga llogaria: ky telefon s'merr më njoftimet e saj.
export async function cregjistroNjoftimetPush(): Promise<void> {
  if (Platform.OS === "web") return;
  const tokeni = await AsyncStorage.getItem(CELESI);
  if (!tokeni) return;
  await supabase.rpc("fshi_tokenin_e_njoftimeve", { p_tokeni: tokeni });
  await AsyncStorage.removeItem(CELESI);
}

// Njoftimi push për një termin ose porosi (në sfond; dështimi s'e prish veprimin):
//  "kerkese"  → klienti sapo rezervoi: njoftohet berberi (ose pronari);
//  "anulim"   → klienti e anuloi terminin: njoftohet berberi, edhe me email;
//  "ndryshim" → klienti e ndryshoi orën: njoftohet berberi, edhe me email;
//  "statusi"  → stafi e konfirmoi ose refuzoi: njoftohet klienti, edhe me email;
//  "porosi"   → klienti sapo porositi nga dyqani: njoftohet stafi, pronari edhe me email;
//  "porosi_statusi" → stafi e bëri porosinë gati ose e anuloi: njoftohet klienti, edhe me email;
//  "stafi"    → kjo llogari kërkoi të hyjë në staf: njoftohen pronarët, edhe me email.
export function dergoNjoftimin(
  lloji: "kerkese" | "anulim" | "ndryshim" | "statusi" | "porosi" | "porosi_statusi" | "stafi",
  id: string | null | undefined,
) {
  if (!id) return;
  void supabase.functions.invoke("dergo-njoftimin", { body: { lloji, id } }).catch(() => {});
}
