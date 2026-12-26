import { router } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useKerkesaIme, useKerkoStafin } from "../api/stafi";
import Butoni from "../components/Butoni";
import EkraniINgarkimit from "../components/EkraniINgarkimit";
import Ikona, { ikonat } from "../components/Ikona";
import { GabimiIFormes } from "../components/KornizaAuth";
import { useStilet, useTema } from "../context/TemaContext";
import { useModiAktiv } from "../hooks/useModiAktiv";
import { useEshteOnline } from "../lib/lidhja";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";

function mbyll() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

// Berberi pa anëtarësi: kërkesa te pronari dhe gjendja e saj. Sapo pronari e pranon, hapet pjesa e stafit.
export default function Bashkohu() {
  const { t } = useTranslation();
  const online = useEshteOnline();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const modi = useModiAktiv();
  const kerkesa = useKerkesaIme();
  const dergo = useKerkoStafin();
  const nePritje = kerkesa.data === "ne_pritje";

  useEffect(() => {
    if (modi === "biznes") mbyll();
  }, [modi]);

  if (!kerkesa.data) return <EkraniINgarkimit pyetjet={[kerkesa]} />;

  return (
    <ScrollView bounces={false} overScrollMode="never" style={styles.container} contentContainerStyle={styles.permbajtja}>
      <View style={styles.ikona}>
        <Ikona emri={nePritje ? ikonat.ora : ikonat.klientet} madhesia={32} ngjyra={ngjyrat.ari} />
      </View>
      <Text style={styles.titulli}>{t(nePritje ? "stafi.nePritjeTitulli" : "stafi.bashkohuTitulli")}</Text>
      <Text style={styles.teksti}>{t(nePritje ? "stafi.nePritjeTeksti" : "stafi.bashkohuTeksti")}</Text>
      <GabimiIFormes
        mesazhi={
          dergo.isError ? t(online ? "pergjithshme.gabimPapritur" : "offline.duhetInterneti") : null
        }
      />
      {nePritje ? null : (
        <Butoni
          titulli={t("stafi.dergoKerkesen")}
          ngarkohet={dergo.isPending || kerkesa.data === "staf"}
          onPress={() => dergo.mutate()}
        />
      )}
      <Butoni titulli={t("auth.vazhdoSiKlient")} varianti="dytesor" onPress={mbyll} />
    </ScrollView>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    permbajtja: {
      padding: hapesira.xl,
      paddingTop: hapesira.xxl,
      gap: hapesira.md,
    },
    ikona: {
      width: 72,
      height: 72,
      borderRadius: 36,
      alignSelf: "center",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: ngjyrat.ariIErret,
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 26,
      letterSpacing: -0.5,
      textAlign: "center",
      marginTop: hapesira.sm,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
      lineHeight: 23,
      textAlign: "center",
      marginBottom: hapesira.lg,
    },
  });
