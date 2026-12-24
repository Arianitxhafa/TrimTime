import { hapCilesimetETelefonit } from "../lib/cilesimetETelefonit";
import {
  getRecordingPermissionsAsync,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GabimIAsistentit, useTranskriptoZerin } from "../api/asistenti";
import { useStilet, useTema } from "../context/TemaContext";
import { pyetTeCilesimet } from "../lib/lejet";
import { eshteOnline } from "../lib/lidhja";
import { prekja } from "../lib/prekja";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";

// Regjistrimi ndalet vetë pas kaq sekondash (një kërkesë rezervimi është e shkurtër).
const SEKONDAT_MAX = 30;

type Props = {
  // Teksti i dëgjuar, kur Gemini e kthen zërin në tekst.
  onTeksti: (teksti: string) => void;
  joAktiv?: boolean;
};

// "Fol": klienti ose stafi prek, flet ("Fade nesër pas 17:00 me Bujarin") dhe prek sërish. Zëri
// dërgohet te asistenti, kthehet në tekst dhe vazhdon si "Rezervo me fjalë" / "Shto me fjalë".
export default function ButoniIZerit({ onTeksti, joAktiv = false }: Props) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const regjistruesi = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const gjendja = useAudioRecorderState(regjistruesi, 250);
  const transkripto = useTranskriptoZerin();
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [paLeje, setPaLeje] = useState(false);
  const duke = useRef(false);

  const regjistron = gjendja.isRecording;
  const sekondat = Math.floor((gjendja.durationMillis ?? 0) / 1000);

  async function nis() {
    setGabimi(null);
    setPaLeje(false);
    if (!eshteOnline()) {
      setGabimi(t("offline.duhetInterneti"));
      return;
    }
    // Leja është refuzuar më parë: sistemi s'e pyet më, ndaj ofrohen Cilësimet.
    const eTanishme = await getRecordingPermissionsAsync().catch(() => null);
    if (eTanishme && !eTanishme.granted && !eTanishme.canAskAgain) {
      setPaLeje(true);
      pyetTeCilesimet("mikrofoni");
      return;
    }
    const leja = await requestRecordingPermissionsAsync().catch(() => null);
    if (!leja?.granted) {
      setPaLeje(true);
      return;
    }
    prekja.mesatare();
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await regjistruesi.prepareToRecordAsync();
    regjistruesi.record();
    duke.current = true;
  }

  async function ndalo() {
    if (!duke.current) return;
    duke.current = false;
    prekja.lehte();
    await regjistruesi.stop();
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    const uri = regjistruesi.uri;
    if (!uri) return;
    transkripto.mutate(uri, {
      onSuccess: (teksti) => onTeksti(teksti),
      onError: (e) => {
        const kodi = e instanceof GabimIAsistentit ? e.kodi : "rrjeti";
        setGabimi(t(`asistenti.gabim_${kodi}` as "asistenti.gabim_rrjeti"));
      },
    });
  }

  // Ndalet vetë pas 30 sekondash.
  useEffect(() => {
    if (regjistron && sekondat >= SEKONDAT_MAX) void ndalo();
    // ndalo lexon gjendjen e fundit nëpërmjet ref-it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regjistron, sekondat]);

  // Mikrofoni lirohet kur mbyllet ekrani gjatë regjistrimit.
  useEffect(
    () => () => {
      if (duke.current) {
        duke.current = false;
        void regjistruesi.stop().catch(() => {});
      }
    },
    [regjistruesi],
  );

  const kupton = transkripto.isPending;

  return (
    <View style={styles.mbajtesi}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          regjistron ? t("asistenti.ndaloZerin") : t("asistenti.fol")
        }
        accessibilityState={{ disabled: joAktiv || kupton, busy: kupton }}
        disabled={joAktiv || kupton}
        onPress={() => void (regjistron ? ndalo() : nis())}
        style={({ pressed }) => [
          styles.butoni,
          regjistron && {
            backgroundColor: ngjyrat.rrezik,
            borderColor: ngjyrat.rrezik,
          },
          (joAktiv || kupton) && styles.joAktiv,
          pressed && { opacity: 0.8 },
        ]}
      >
        {kupton ? (
          <ActivityIndicator color={ngjyrat.ari} />
        ) : (
          <Ikona
            emri={regjistron ? ikonat.ndalo : ikonat.mikrofoni}
            madhesia={18}
            ngjyra={regjistron ? "#FFFFFF" : ngjyrat.ari}
          />
        )}
        <Text
          style={[styles.teksti, regjistron && { color: "#FFFFFF" }]}
          numberOfLines={1}
        >
          {kupton
            ? t("asistenti.dukeKuptuar")
            : regjistron
              ? t("asistenti.dukeDegjuar", {
                  sekondat: SEKONDAT_MAX - sekondat,
                })
              : t("asistenti.fol")}
        </Text>
      </Pressable>
      {paLeje ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => hapCilesimetETelefonit()}
          hitSlop={6}
        >
          <Text style={styles.shenim}>{t("asistenti.paLejeMikrofoni")}</Text>
        </Pressable>
      ) : null}
      {gabimi ? (
        <Text style={[styles.shenim, { color: ngjyrat.rrezik }]}>{gabimi}</Text>
      ) : null}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    mbajtesi: {
      gap: hapesira.sm,
    },
    butoni: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      minHeight: 50,
      paddingHorizontal: hapesira.lg,
      borderRadius: rrezja.md,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.siperfaqja,
    },
    joAktiv: {
      opacity: 0.5,
    },
    teksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 16,
    },
    shenim: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
    },
  });
