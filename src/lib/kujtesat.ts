import { gjuhaAktuale } from "../i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import type { TFunction } from "i18next";
import { Platform } from "react-native";
import type { TerminiIKlientit } from "./tipet";
import { emriNeGjuhe } from "./emratNeGjuhe";

// Kujtesa lokale në telefon: 24 orë dhe 2 orë para terminit, dhe një orë pas tij "Si ishte
// qethja?" për vlerësim. Nuk kërkojnë server, prandaj punojnë edhe në Expo Go.

const KANALI = "kujtesat";
const PARASHTESA = "trimtime.kujtesat.";
const ORET_PARA = [24, 2];
// Njoftimi për vlerësim: një orë pasi mbaron termini.
const VLERESIMI_PAS_MIN = 60;

// `gjuha`: gjuha në të cilën janë shkruar kujtesat; kur ndryshon, planifikohen sërish.
type KujtesatERuajtura = { fillon_me: string; idte: string[]; gjuha?: string };

// Mjaftojnë këto fusha, që kujtesat të planifikohen menjëherë pas rezervimit.
export type TerminiPerKujtese = Pick<
  TerminiIKlientit,
  | "id"
  | "fillon_me"
  | "ora_lokale"
  | "lokali_emri"
  | "sherbimi_emri"
  | "statusi"
> & {
  kohezgjatja_min?: number;
  vleresimi_yjet?: number | null;
  idte?: string[];
};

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

async function kaLeje(kerkoNeseMungon: boolean): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const leja = await Notifications.getPermissionsAsync();
  if (leja.granted) return true;
  if (!kerkoNeseMungon || !leja.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Një punë në një kohë: rezervimi, Ballina dhe Terminet i prekin kujtesat njëkohësisht, dhe pa radhë
// planifikoheshin dy herë. Dyfishi mbetej në telefon edhe pasi termini anulohej.
let radha: Promise<unknown> = Promise.resolve();
function neRadhe<T>(puna: () => Promise<T>): Promise<T> {
  const rezultati = radha.then(puna);
  radha = rezultati.catch(() => {});
  return rezultati;
}

// Kujtesat që telefoni i ka vërtet të planifikuara, jo vetëm ato që i mban mend aplikacioni.
async function tePlanifikuarat() {
  const teGjitha = await Notifications.getAllScheduledNotificationsAsync();
  return teGjitha.flatMap(({ identifier, content }) => {
    const terminiId = content.data?.terminiId;
    return typeof terminiId === "string" ? [{ identifier, terminiId }] : [];
  });
}

async function anuloTeRuajturat(terminiId: string) {
  for (const kujtesa of await tePlanifikuarat()) {
    if (kujtesa.terminiId === terminiId)
      await Notifications.cancelScheduledNotificationAsync(kujtesa.identifier);
  }
  await AsyncStorage.removeItem(PARASHTESA + terminiId);
}

async function planifiko(termini: TerminiPerKujtese, t: TFunction) {
  await Notifications.setNotificationChannelAsync(KANALI, {
    name: t("kujtesat.kanali"),
    // AndroidImportance eksportohet si enum i kompiluar, që eslint-plugin-import nuk e njeh.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.HIGH,
  });

  const fillimi = new Date(termini.fillon_me).getTime();
  const idte: string[] = [];
  for (const oret of ORET_PARA) {
    const kur = fillimi - oret * 3_600_000;
    if (kur <= Date.now() + 60_000) continue;
    idte.push(
      await Notifications.scheduleNotificationAsync({
        content: {
          title: t(
            oret === 24 ? "kujtesat.titulliNeser" : "kujtesat.titulliSot",
            {
              sherbimi: emriNeGjuhe(termini.sherbimi_emri),
            },
          ),
          body: t("kujtesat.teksti", {
            ora: termini.ora_lokale,
            lokali: termini.lokali_emri,
          }),
          // `url` hapet kur përdoruesi prek njoftimin (shih useNjoftimetEPrekura).
          data: { terminiId: termini.id, url: "/terminet-e-mia" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(kur),
          channelId: KANALI,
        },
      }),
    );
  }
  // "Si ishte qethja?": prekja hap vlerësimin e këtij termini.
  const pasVleresimit =
    fillimi + ((termini.kohezgjatja_min ?? 30) + VLERESIMI_PAS_MIN) * 60_000;
  if (pasVleresimit > Date.now() + 60_000) {
    idte.push(
      await Notifications.scheduleNotificationAsync({
        content: {
          title: t("vleresimet.njoftimiTitulli"),
          body: t("vleresimet.njoftimiTeksti", {
            sherbimi: emriNeGjuhe(termini.sherbimi_emri),
            lokali: termini.lokali_emri,
          }),
          data: { terminiId: termini.id, url: `/vlereso/${termini.id}` },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(pasVleresimit),
          channelId: KANALI,
        },
      }),
    );
  }
  const teRuajtura: KujtesatERuajtura = {
    fillon_me: termini.fillon_me,
    idte,
    gjuha: gjuhaAktuale(),
  };
  await AsyncStorage.setItem(
    PARASHTESA + termini.id,
    JSON.stringify(teRuajtura),
  );
}

// Thirret pas rezervimit: kërkon lejen e njoftimeve vetëm në këtë moment, kur ka kuptim.
export async function planifikoKujtesat(
  termini: TerminiPerKujtese,
  t: TFunction,
) {
  try {
    if (!(await kaLeje(true))) return;
    await neRadhe(async () => {
      await anuloTeRuajturat(termini.id);
      await planifiko(termini, t);
    });
  } catch {
    // Kujtesat janë ndihmë, jo pjesë e domosdoshme e rezervimit.
  }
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
    if (!(await kaLeje(false))) return;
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
    if (!(await kaLeje(false))) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: titulli, body: teksti, sound: true, data: { url } },
      trigger: null,
    });
  } catch {
    // Lista në ekran e tregon gjithsesi ndryshimin.
  }
}

export async function anuloKujtesat(terminiId: string) {
  if (Platform.OS === "web") return;
  await neRadhe(() => anuloTeRuajturat(terminiId)).catch(() => {});
}

// Te dalja nga llogaria: kujtesat e saj nuk i takojnë kujt hyn pas saj në të njëjtin telefon.
export async function hiqTeGjithaKujtesat() {
  if (Platform.OS === "web") return;
  await neRadhe(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const celesat = await AsyncStorage.getAllKeys();
    for (const celesi of celesat) {
      if (celesi.startsWith(PARASHTESA)) await AsyncStorage.removeItem(celesi);
    }
  }).catch(() => {});
}

// Përputh kujtesat me terminet aktuale: shton për terminet e reja ose të zhvendosura
// (edhe nga lokali) dhe heq për ato të anuluara. Nuk e kërkon lejen vetë.
export async function sinkronizoKujtesat(
  terminet: TerminiPerKujtese[],
  t: TFunction,
) {
  try {
    if (!(await kaLeje(false))) return;
    await neRadhe(() => perputh(terminet, t));
  } catch {
    // Shih planifikoKujtesat.
  }
}

async function perputh(terminet: TerminiPerKujtese[], t: TFunction) {
  for (const termini of terminet) {
    // Vizita ka vetëm një palë kujtesa, te shërbimi i parë.
    for (const id of termini.idte ?? []) {
      if (id !== termini.id) await anuloTeRuajturat(id);
    }
    const aktiv =
      termini.statusi === "ne_pritje" || termini.statusi === "konfirmuar";
    const teRuajtura = await AsyncStorage.getItem(PARASHTESA + termini.id);
    const ruajtur = teRuajtura
      ? (JSON.parse(teRuajtura) as KujtesatERuajtura)
      : null;
    const fillon = ruajtur?.fillon_me ?? null;
    const gjuhaTjeter = ruajtur?.gjuha !== gjuhaAktuale();
    const kaKaluar = new Date(termini.fillon_me).getTime() < Date.now();
    // Pas terminit mbetet vetëm njoftimi i vlerësimit; hiqet kur termini anulohet, klienti
    // nuk erdhi ose e ka vlerësuar tashmë.
    const paVleresim =
      termini.statusi === "anuluar" ||
      termini.statusi === "nuk_erdhi" ||
      termini.vleresimi_yjet != null;

    if (paVleresim || (!aktiv && !kaKaluar)) {
      if (teRuajtura) await anuloTeRuajturat(termini.id);
    } else if (!kaKaluar && (fillon !== termini.fillon_me || gjuhaTjeter)) {
      await anuloTeRuajturat(termini.id);
      await planifiko(termini, t);
    }
  }
  // Çka mbetet pa termin në listë, ose është dyfish i mbetur nga më parë, hiqet.
  const teNjohura = new Set(terminet.map((termini) => termini.id));
  for (const { identifier, terminiId } of await tePlanifikuarat()) {
    const teRuajtura = await AsyncStorage.getItem(PARASHTESA + terminiId);
    const idte = teRuajtura
      ? (JSON.parse(teRuajtura) as KujtesatERuajtura).idte
      : [];
    if (!teNjohura.has(terminiId)) await anuloTeRuajturat(terminiId);
    else if (!idte.includes(identifier))
      await Notifications.cancelScheduledNotificationAsync(identifier);
  }
}
