import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStilet, useTema } from "../context/TemaContext";
import { dataISO, ngaISO } from "../lib/datat";
import { prekja } from "../lib/prekja";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";

type Props = {
  iDukshem: boolean;
  // Data e zgjedhur, e para dhe e fundit që lejohen ("YYYY-MM-DD").
  data: string;
  min: string;
  max: string;
  onZgjidh: (data: string) => void;
  onMbyll: () => void;
};

// E hëna e para, si te kalendari në Kosovë.
const RENDI = [1, 2, 3, 4, 5, 6, 0] as const;

// Kalendari i muajit, në një fletë poshtë: muaji me shigjeta, ditët e javës dhe ditët. Ditët jashtë
// afatit të rezervimit janë të zbehta dhe nuk zgjidhen.
export default function KalendariIMuajit({ iDukshem, data, min, max, onZgjidh, onMbyll }: Props) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const zgjedhur = ngaISO(data);
  const [muaji, setMuaji] = useState(() => new Date(zgjedhur.getFullYear(), zgjedhur.getMonth(), 1));

  const minMuaji = (() => {
    const d = ngaISO(min);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  })();
  const maxMuaji = (() => {
    const d = ngaISO(max);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  })();
  const kaMeParshem = muaji > minMuaji;
  const kaTjeter = muaji < maxMuaji;

  // 6 javë: nga e hëna para ditës 1 të muajit.
  const zhvendosja = (muaji.getDay() + 6) % 7;
  const fillimi = new Date(muaji.getFullYear(), muaji.getMonth(), 1 - zhvendosja);
  const ditet = Array.from({ length: 42 }, (_, i) => new Date(fillimi.getFullYear(), fillimi.getMonth(), fillimi.getDate() + i));

  function ndryshoMuajin(hapi: number) {
    prekja.zgjedhje();
    setMuaji((m) => new Date(m.getFullYear(), m.getMonth() + hapi, 1));
  }

  return (
    <Modal visible={iDukshem} transparent animationType="fade" onRequestClose={onMbyll}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("pergjithshme.anulo")} style={styles.mbulesa} onPress={onMbyll} />
      <View style={[styles.fleta, { paddingBottom: insets.bottom + hapesira.lg }]}>
        <View style={styles.koka}>
          <Text style={styles.titulli}>
            {t(`koha.m${muaji.getMonth()}` as "koha.m0")} {muaji.getFullYear()}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("kalendari.muajiIKaluar")}
            disabled={!kaMeParshem}
            onPress={() => ndryshoMuajin(-1)}
            style={[styles.shigjeta, !kaMeParshem && styles.joAktive]}
          >
            <Ikona emri={ikonat.majtas} madhesia={16} ngjyra={ngjyrat.teksti} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("kalendari.muajiTjeter")}
            disabled={!kaTjeter}
            onPress={() => ndryshoMuajin(1)}
            style={[styles.shigjeta, !kaTjeter && styles.joAktive]}
          >
            <Ikona emri={ikonat.djathtas} madhesia={16} ngjyra={ngjyrat.teksti} />
          </Pressable>
        </View>

        <View style={styles.rreshti}>
          {RENDI.map((d) => (
            <Text key={d} style={styles.emriIDites}>
              {t(`koha.d${d}` as "koha.d0").toUpperCase()}
            </Text>
          ))}
        </View>

        <View style={styles.rrjeta}>
          {ditet.map((d) => {
            const iso = dataISO(d);
            const neMuaj = d.getMonth() === muaji.getMonth();
            const lejohet = neMuaj && iso >= min && iso <= max;
            const eZgjedhur = iso === data;
            return (
              <Pressable
                key={iso}
                accessibilityRole="button"
                accessibilityState={{ selected: eZgjedhur, disabled: !lejohet }}
                accessibilityLabel={`${d.getDate()} ${t(`koha.m${d.getMonth()}` as "koha.m0")}`}
                disabled={!lejohet}
                onPress={() => {
                  prekja.zgjedhje();
                  onZgjidh(iso);
                }}
                style={styles.qeliza}
              >
                <View style={[styles.dita, eZgjedhur && styles.ditaEZgjedhur]}>
                  <Text
                    style={[
                      styles.ditaTeksti,
                      !lejohet && styles.ditaJoAktive,
                      eZgjedhur && styles.ditaTekstiZgjedhur,
                    ]}
                  >
                    {d.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    mbulesa: {
      flex: 1,
      backgroundColor: ngjyrat.mbulesa,
    },
    fleta: {
      backgroundColor: ngjyrat.siperfaqjaSolide,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      paddingHorizontal: hapesira.lg,
      paddingTop: hapesira.xl,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      marginBottom: hapesira.lg,
      paddingHorizontal: hapesira.sm,
    },
    titulli: {
      ...shkronjat.titullBold,
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 24,
    },
    shigjeta: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
      alignItems: "center",
      justifyContent: "center",
    },
    joAktive: {
      opacity: 0.35,
    },
    rreshti: {
      flexDirection: "row",
      marginBottom: hapesira.sm,
    },
    emriIDites: {
      ...shkronjat.etiketeBold,
      width: `${100 / 7}%`,
      textAlign: "center",
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      letterSpacing: 0.5,
    },
    rrjeta: {
      flexDirection: "row",
      flexWrap: "wrap",
    },
    qeliza: {
      width: `${100 / 7}%`,
      height: 52,
      alignItems: "center",
      justifyContent: "center",
    },
    dita: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: "center",
      justifyContent: "center",
    },
    ditaEZgjedhur: {
      backgroundColor: ngjyrat.ari,
    },
    ditaTeksti: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
      fontVariant: ["tabular-nums"],
    },
    ditaJoAktive: {
      color: ngjyrat.tekstiZbehte,
      fontWeight: "500",
    },
    ditaTekstiZgjedhur: {
      color: ngjyrat.mbiAri,
    },
  });
