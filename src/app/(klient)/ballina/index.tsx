import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSherbimet } from "../../../api/sherbimet";
import { useTerminetEMia } from "../../../api/terminet";
import Ikona, { ikonat } from "../../../components/Ikona";
import KartaSiIshte from "../../../components/KartaSiIshte";
import { useAuth } from "../../../context/AuthContext";
import { useStilet, useTema } from "../../../context/TemaContext";
import { formatoDaten } from "../../../lib/datat";
import { formatoCmimin, formatoKohezgjatjen } from "../../../lib/formatimi";
import { sinkronizoKujtesat } from "../../../lib/kujtesat";
import { prekja } from "../../../lib/prekja";
import { EMRI_I_STUDIOS, FOTO_E_LOKALIT, STUDIO_ID } from "../../../lib/studio";
import type { Sherbimi } from "../../../lib/tipet";
import { hapesira, shkronjat, type Ngjyrat } from "../../../theme";

// Përshëndetja sipas orës: mëngjes, ditë, mbrëmje.
function celesiIPershendetjes(ora: number) {
  if (ora < 12) return "ballina.mengjes" as const;
  if (ora < 18) return "ballina.dite" as const;
  return "ballina.mbremje" as const;
}

// Ballina e klientit, si te dizajni i bardhë me navy: koka (Studio, "Ballina", njoftimet),
// përshëndetja, kërkimi, karta e mirëseardhjes me terminin e radhës dhe shërbimet në rrjetë 2×2,
// ku e para është navy e plotë.
export default function Ballina() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const { emriIShfaqur } = useAuth();
  const terminet = useTerminetEMia();
  // Kujtesat dhe njoftimi "Si ishte qethja?" ndjekin terminet, edhe ato të rezervuara sipas berberit.
  useEffect(() => {
    if (terminet.data) void sinkronizoKujtesat(terminet.data, t);
  }, [terminet.data, t]);
  const sherbimet = (useSherbimet(STUDIO_ID).data ?? [])
    .filter((s) => s.aktiv)
    .slice(0, 4);
  const [tani] = useState(() => new Date());

  const iRadhes = (terminet.data ?? [])
    .filter(
      (x) =>
        (x.statusi === "ne_pritje" || x.statusi === "konfirmuar") &&
        new Date(x.fillon_me).getTime() > terminet.dataUpdatedAt,
    )
    .sort((a, b) => a.fillon_me.localeCompare(b.fillon_me))[0];
  const emriIPare =
    emriIShfaqur.includes("@") || /^\+?\d+$/.test(emriIShfaqur)
      ? ""
      : emriIShfaqur.split(" ")[0];
  const kohaMeEGjate = Math.max(60, ...sherbimet.map((s) => s.kohezgjatja_min));

  return (
    <ScrollView
      bounces={false}
      overScrollMode="never"
      style={styles.container}
      contentContainerStyle={[
        styles.permbajtja,
        {
          paddingTop: insets.top + hapesira.sm,
          paddingBottom: insets.bottom + 120,
        },
      ]}
    >
      {/* Koka: Studio majtas, titulli në mes, njoftimet djathtas. */}
      <View style={styles.koka}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={EMRI_I_STUDIOS}
          onPress={() =>
            router.push({ pathname: "/lokali/[id]", params: { id: STUDIO_ID } })
          }
          hitSlop={10}
          style={styles.kokaButoni}
        >
          <Ikona emri={ikonat.rrjeta} madhesia={22} ngjyra={ngjyrat.ari} />
        </Pressable>
        <Text style={styles.kokaTitulli}>{t("tabs.ballina")}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("tabs.terminet")}
          onPress={() => router.navigate("/terminet-e-mia")}
          hitSlop={10}
          style={styles.kokaButoni}
        >
          <Ikona emri={ikonat.zile} madhesia={22} ngjyra={ngjyrat.ari} />
          {iRadhes ? <View style={styles.pikaEZiles} /> : null}
        </Pressable>
      </View>

      <View>
        <Text style={styles.pershendetja} numberOfLines={1}>
          {emriIPare
            ? t("ballina.tung", { emri: emriIPare })
            : t("ballina.tungPaEmer")}
        </Text>
        <Text style={styles.nentitulli}>
          {t(celesiIPershendetjes(tani.getHours()))}
        </Text>
      </View>

      {/* Kërkimi: të çon te shërbimet dhe berberët. */}
      <Pressable
        accessibilityRole="search"
        onPress={() => router.navigate("/studio")}
        style={({ pressed }) => [styles.kerkimi, pressed && styles.shtypur]}
      >
        <Ikona
          emri={ikonat.kerko}
          madhesia={18}
          ngjyra={ngjyrat.tekstiZbehte}
        />
        <Text style={styles.kerkimiTeksti}>{t("ballina.kerko")}</Text>
      </Pressable>

      {/* Karta e mirëseardhjes: termini i radhës, ose ftesa për ta caktuar. */}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          prekja.lehte();
          router.navigate(iRadhes ? "/terminet-e-mia" : "/studio");
        }}
        style={({ pressed }) => [
          styles.mireseardhja,
          pressed && styles.shtypur,
        ]}
      >
        <View style={styles.mireseardhjaTeksti}>
          <Text style={styles.mireseardhjaTitulli}>
            {iRadhes ? t("ballina.terminiYt") : t("ballina.mireSeErdhe")}
          </Text>
          <Text style={styles.mireseardhjaPershkrimi}>
            {iRadhes
              ? `${formatoDaten(iRadhes.data_lokale, t)} · ${iRadhes.ora_lokale}\n${iRadhes.sherbimi_emri} · ${t("terminetEMia.me", { berberi: iRadhes.berberi_emri.split(" ")[0] })}`
              : t("ballina.leTaCaktojme")}
          </Text>
        </View>
        <Image
          source={FOTO_E_LOKALIT}
          style={styles.mireseardhjaFoto}
          contentFit="cover"
        />
      </Pressable>

      <KartaSiIshte terminet={terminet.data} />

      {/* Shërbimet në rrjetë 2×2: e para navy e plotë. */}
      {sherbimet.length > 0 ? (
        <View style={styles.seksioni}>
          <View style={styles.seksioniKoka}>
            <Text style={styles.seksioniTitulli}>{t("ballina.sherbimet")}</Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.navigate("/studio")}
              hitSlop={8}
            >
              <Text style={styles.lidhja}>{t("ballina.shikoTeGjitha")}</Text>
            </Pressable>
          </View>
          <View style={styles.rrjeta}>
            {sherbimet.map((s, i) => (
              <KartaESherbimit
                key={s.id}
                sherbimi={s}
                eTheksuar={i === 0}
                pjesa={s.kohezgjatja_min / kohaMeEGjate}
                onPress={() => router.navigate("/studio")}
              />
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

// Karta e një shërbimi: çmimi sipër, ikona, emri dhe shiriti i kohëzgjatjes.
function KartaESherbimit({
  sherbimi: s,
  eTheksuar,
  pjesa,
  onPress,
}: {
  sherbimi: Sherbimi;
  eTheksuar: boolean;
  pjesa: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const teksti = eTheksuar ? ngjyrat.mbiAri : ngjyrat.teksti;
  const tekstiDyte = eTheksuar ? ngjyrat.mbiAri : ngjyrat.tekstiDyte;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${s.emri}, ${formatoKohezgjatjen(s.kohezgjatja_min)}, ${formatoCmimin(s.cmimi_centa)}`}
      onPress={() => {
        prekja.lehte();
        onPress();
      }}
      style={({ pressed }) => [
        styles.karta,
        eTheksuar && styles.kartaETheksuar,
        pressed && styles.shtypur,
      ]}
    >
      <Text style={[styles.kartaCmimi, { color: tekstiDyte }]}>
        {formatoCmimin(s.cmimi_centa)}
      </Text>
      <View style={styles.kartaRreshti}>
        <View
          style={[
            styles.kartaIkona,
            { borderColor: eTheksuar ? "rgba(255,255,255,0.5)" : ngjyrat.ari },
          ]}
        >
          <Ikona
            emri={ikonat.gershere}
            madhesia={16}
            ngjyra={eTheksuar ? ngjyrat.mbiAri : ngjyrat.ari}
          />
        </View>
        <Text style={[styles.kartaEmri, { color: teksti }]} numberOfLines={2}>
          {s.emri}
        </Text>
      </View>
      <View style={styles.kartaFundi}>
        <Text style={[styles.kartaEtiketa, { color: tekstiDyte }]}>
          {t("ballina.kohezgjatja")}
        </Text>
        <View
          style={[
            styles.shiriti,
            {
              backgroundColor: eTheksuar
                ? "rgba(255,255,255,0.25)"
                : ngjyrat.kufiri,
            },
          ]}
        >
          <View
            style={[
              styles.shiritiPlot,
              {
                width: `${Math.round(Math.min(1, pjesa) * 100)}%`,
                backgroundColor: eTheksuar ? ngjyrat.mbiAri : ngjyrat.ari,
              },
            ]}
          />
        </View>
        <Text style={[styles.kartaMinutat, { color: tekstiDyte }]}>
          {formatoKohezgjatjen(s.kohezgjatja_min)}
        </Text>
      </View>
    </Pressable>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    permbajtja: {
      paddingHorizontal: hapesira.xl,
      gap: hapesira.lg,
    },
    shtypur: {
      opacity: 0.75,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      height: 44,
    },
    kokaButoni: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    kokaTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    pikaEZiles: {
      position: "absolute",
      top: 5,
      right: 6,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: ngjyrat.rrezik,
      borderWidth: 1.5,
      borderColor: ngjyrat.sfondi,
    },
    pershendetja: {
      ...shkronjat.titull,
      color: ngjyrat.ari,
      fontSize: 30,
      fontWeight: "700",
      letterSpacing: -0.5,
    },
    nentitulli: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 15,
      marginTop: 2,
    },
    kerkimi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      height: 50,
      paddingHorizontal: hapesira.lg,
      borderRadius: 25,
      backgroundColor: ngjyrat.siperfaqja,
    },
    kerkimiTeksti: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 15,
    },
    mireseardhja: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      padding: hapesira.lg,
      borderRadius: 20,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.sfondi,
    },
    mireseardhjaTeksti: {
      flex: 1,
      gap: 4,
    },
    mireseardhjaTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.ari,
      fontSize: 17,
    },
    mireseardhjaPershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
    },
    mireseardhjaFoto: {
      width: 96,
      height: 84,
      borderRadius: 14,
    },
    seksioni: {
      gap: hapesira.md,
    },
    seksioniKoka: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
    },
    seksioniTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.ari,
      fontSize: 17,
    },
    lidhja: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 14,
    },
    rrjeta: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.md,
    },
    karta: {
      width: "47.8%",
      flexGrow: 1,
      minHeight: 150,
      padding: hapesira.md,
      borderRadius: 18,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.siperfaqja,
      gap: hapesira.sm,
    },
    kartaETheksuar: {
      backgroundColor: ngjyrat.ari,
    },
    kartaCmimi: {
      ...shkronjat.etiketeBold,
      fontSize: 12,
    },
    kartaRreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
    },
    kartaIkona: {
      width: 32,
      height: 32,
      borderRadius: 9,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
    },
    kartaEmri: {
      ...shkronjat.titullBold,
      flex: 1,
      fontSize: 15,
    },
    kartaFundi: {
      marginTop: "auto",
      gap: 5,
    },
    kartaEtiketa: {
      fontSize: 12,
    },
    shiriti: {
      height: 4,
      borderRadius: 2,
      overflow: "hidden",
    },
    shiritiPlot: {
      height: 4,
      borderRadius: 2,
    },
    kartaMinutat: {
      fontSize: 12,
      alignSelf: "flex-end",
    },
  });
