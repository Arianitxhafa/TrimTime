import * as LidhjetExpo from "expo-linking";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useOrari } from "../api/orari";
import type { MenyraEUdhetimit, Rruga } from "../api/udhezimet";
import {
  permbledhjaEVleresimeve,
  useVleresimetNgaGoogle,
} from "../api/vleresimet";
import { useStilet, useTema } from "../context/TemaContext";
import { SKEMA } from "../lib/qr";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";
import { formatoDistancen } from "../lib/formatimi";
import {
  ikonaEHapit,
  tekstiIHapit,
  type Perkthyesi,
} from "../lib/hapatERruges";
import { rrumbullakoPerNavigim } from "../lib/navigimi";
import { prekja } from "../lib/prekja";
import type { Lokali } from "../lib/tipet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat, type EmriIkones } from "./Ikona";

type Props = {
  iDukshem: boolean;
  onMbyll: () => void;
  studio: Lokali;
  rruga: Rruga | undefined;
  menyra: MenyraEUdhetimit;
  satelit: boolean;
  onSatelit: (po: boolean) => void;
  treD: boolean;
  onTreD: (po: boolean) => void;
};

// Mënyra e udhëtimit te lidhjet zyrtare të Google Maps.
const MENYRA_GOOGLE: Record<MenyraEUdhetimit, string> = {
  makine: "driving",
  kembe: "walking",
  biciklete: "bicycling",
};

// Paneli që hapet nga gjilpëra ose nga "i": të dhënat e Studios, pamja e hartës dhe hapat e rrugës.
export default function PaneliIHartes({
  iDukshem,
  onMbyll,
  studio,
  rruga,
  menyra,
  satelit,
  onSatelit,
  treD,
  onTreD,
}: Props) {
  const { adresaNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const perkthe = t as unknown as Perkthyesi;
  const { ngjyrat, statusetMeta } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const kaOrar = (useOrari(studio.id).data ?? []).length > 0;
  const vleresimi = permbledhjaEVleresimeve(
    studio,
    useVleresimetNgaGoogle(studio.id).data ?? [],
  );
  const adresa = adresaNeGjuhe(studio.adresa, studio.qyteti);
  const vendi = `${studio.lat},${studio.lng}`;
  const hap = (adresaEWebit: string) =>
    void Linking.openURL(adresaEWebit).catch(() => {});

  return (
    <Modal
      visible={iDukshem}
      transparent
      animationType="fade"
      onRequestClose={onMbyll}
    >
      <View style={styles.mbulesa}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onMbyll}
          accessibilityLabel={t("pergjithshme.mbyll")}
        />
        <View style={styles.paneli}>
          <View style={styles.koka}>
            <View style={styles.kokaTeksti}>
              <Text style={styles.emri}>{studio.emri}</Text>
              <View style={styles.statusi}>
                {kaOrar ? (
                  <Text
                    style={[
                      styles.statusiTeksti,
                      {
                        color: studio.i_hapur_tani
                          ? statusetMeta.konfirmuar.ngjyra
                          : ngjyrat.tekstiDyte,
                      },
                    ]}
                  >
                    {studio.i_hapur_tani
                      ? t("lokali.hapur")
                      : t("lokali.mbyllur")}
                  </Text>
                ) : null}
                {vleresimi ? (
                  <Text style={[styles.statusiTeksti, { color: ngjyrat.teksti }]}>
                    ★ {vleresimi.mesatarja.toFixed(1)} ({vleresimi.numri})
                  </Text>
                ) : null}
              </View>
              <Text style={styles.adresa}>{adresa}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("pergjithshme.mbyll")}
              onPress={onMbyll}
              hitSlop={6}
              style={styles.mbyll}
            >
              <Ikona
                emri={ikonat.mbyll}
                madhesia={16}
                ngjyra={ngjyrat.teksti}
              />
            </Pressable>
          </View>

          <ScrollView
            bounces={false}
            overScrollMode="never"
            style={styles.lista}
            contentContainerStyle={[
              styles.listaPermbajtja,
              { paddingBottom: insets.bottom + hapesira.lg },
            ]}
          >
            <View style={styles.veprimet}>
              {studio.telefoni ? (
                <Veprimi
                  ikona={ikonat.telefoni}
                  teksti={t("profiliLokalit.thirr")}
                  onPress={() =>
                    hap(`tel:${studio.telefoni?.replace(/\s/g, "")}`)
                  }
                />
              ) : null}
              <Veprimi
                ikona={ikonat.ndaj}
                teksti={t("profiliLokalit.ndaj")}
                onPress={() =>
                  void Share.share({
                    message: `${studio.emri} · ${adresa}\n${LidhjetExpo.createURL(`/lokali/${studio.id}`, { scheme: SKEMA })}`,
                  }).catch(() => {})
                }
              />
              <Veprimi
                ikona={ikonat.rrugaNeFoto}
                teksti={t("harta.streetView")}
                onPress={() =>
                  hap(
                    `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${vendi}`,
                  )
                }
              />
              <Veprimi
                ikona={ikonat.harta}
                teksti={t("harta.googleMaps")}
                onPress={() =>
                  hap(
                    `https://www.google.com/maps/dir/?api=1&destination=${vendi}&travelmode=${MENYRA_GOOGLE[menyra]}`,
                  )
                }
              />
            </View>

            <Text style={styles.titulli}>{t("harta.pamja")}</Text>
            <View style={styles.zgjedhjet}>
              <Zgjedhja
                opsionet={[t("harta.harta"), t("harta.satelit")]}
                eDyta={satelit}
                onNdrysho={onSatelit}
              />
              <Zgjedhja
                opsionet={[t("harta.sheshte"), t("harta.treD")]}
                eDyta={treD}
                onNdrysho={onTreD}
              />
            </View>

            {rruga?.hapat.length ? (
              <>
                <Text style={styles.titulli}>{t("harta.hapat")}</Text>
                {rruga.hapat.map((h, i) => (
                  <View key={i} style={styles.hapi}>
                    <View style={styles.hapiIkona}>
                      <Ikona
                        emri={ikonaEHapit(h)}
                        madhesia={20}
                        ngjyra={ngjyrat.ari}
                      />
                    </View>
                    <Text style={styles.hapiTeksti}>
                      {tekstiIHapit(h, perkthe)}
                    </Text>
                    {h.distanca_m > 0 ? (
                      <Text style={styles.hapiDistanca}>
                        {formatoDistancen(rrumbullakoPerNavigim(h.distanca_m))}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Veprimi({
  ikona,
  teksti,
  onPress,
}: {
  ikona: EmriIkones;
  teksti: string;
  onPress: () => void;
}): ReactNode {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        prekja.lehte();
        onPress();
      }}
      style={({ pressed }) => [styles.veprimi, pressed && { opacity: 0.7 }]}
    >
      <Ikona emri={ikona} madhesia={20} ngjyra={ngjyrat.ari} />
      <Text style={styles.veprimiTeksti} numberOfLines={2}>
        {teksti}
      </Text>
    </Pressable>
  );
}

// Dy mundësi krah njëra-tjetrës; `eDyta` tregon cila është zgjedhur.
function Zgjedhja({
  opsionet,
  eDyta,
  onNdrysho,
}: {
  opsionet: [string, string];
  eDyta: boolean;
  onNdrysho: (eDyta: boolean) => void;
}) {
  const styles = useStilet(krijoStilet);
  return (
    <View style={styles.zgjedhja}>
      {opsionet.map((o, i) => {
        const aktive = eDyta === (i === 1);
        return (
          <Pressable
            key={o}
            accessibilityRole="button"
            accessibilityState={{ selected: aktive }}
            onPress={() => {
              if (aktive) return;
              prekja.zgjedhje();
              onNdrysho(i === 1);
            }}
            style={[styles.opsioni, aktive && styles.opsioniAktiv]}
          >
            <Text
              style={[styles.opsioniTeksti, aktive && styles.opsioniTekstiAktiv]}
            >
              {o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    mbulesa: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: ngjyrat.mbulesa,
    },
    paneli: {
      maxHeight: "78%",
      paddingTop: hapesira.xl,
      paddingHorizontal: hapesira.xl,
      backgroundColor: ngjyrat.siperfaqja,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderCurve: "continuous",
    },
    koka: {
      flexDirection: "row",
      gap: hapesira.md,
      marginBottom: hapesira.lg,
    },
    kokaTeksti: {
      flex: 1,
      gap: 4,
    },
    emri: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 21,
    },
    statusi: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.md,
    },
    statusiTeksti: {
      fontSize: 15,
      fontWeight: "600",
    },
    adresa: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
    mbyll: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: ngjyrat.siperfaqja2,
    },
    // Lista shkon deri te buza e panelit, që shiriti i lëvizjes të dalë anash numrave, jo mbi ta.
    lista: {
      marginRight: -hapesira.xl,
    },
    listaPermbajtja: {
      paddingRight: hapesira.xl,
    },
    veprimet: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    veprimi: {
      flex: 1,
      minHeight: 72,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 4,
      paddingVertical: hapesira.md,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.siperfaqja2,
    },
    veprimiTeksti: {
      color: ngjyrat.teksti,
      fontSize: 12,
      fontWeight: "600",
      textAlign: "center",
    },
    titulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
      marginTop: hapesira.xl,
      marginBottom: hapesira.md,
    },
    zgjedhjet: {
      flexDirection: "row",
      gap: hapesira.md,
    },
    zgjedhja: {
      flex: 1,
      flexDirection: "row",
      padding: 4,
      borderRadius: 24,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    opsioni: {
      flex: 1,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 20,
    },
    opsioniAktiv: {
      backgroundColor: ngjyrat.ari,
    },
    opsioniTeksti: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "600",
    },
    opsioniTekstiAktiv: {
      color: ngjyrat.mbiAri,
    },
    hapi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      minHeight: 52,
      paddingVertical: hapesira.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ngjyrat.kufiri,
    },
    hapiIkona: {
      width: 28,
      alignItems: "center",
    },
    hapiTeksti: {
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 15,
      lineHeight: 21,
    },
    hapiDistanca: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      fontWeight: "600",
    },
  });
