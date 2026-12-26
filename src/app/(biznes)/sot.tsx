import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTani } from "../../hooks/useTani";
import { useHapesiraETabeve } from "../../hooks/useHapesiraETabeve";
import { useTerminetEAfert } from "../../api/biznesi";
import { useLokaliIm } from "../../api/lokalet";
import { useKerkesatPerStaf } from "../../api/stafi";
import { useTerminetELokalit } from "../../api/terminet";
import BrifinguIDites from "../../components/BrifinguIDites";
import Butoni from "../../components/Butoni";
import Ikona, { ikonat } from "../../components/Ikona";
import KartaTerminit from "../../components/KartaTerminit";
import LogoStudio from "../../components/LogoStudio";
import NeDitetETjera from "../../components/NeDitetETjera";
import ShiritiIBerberit from "../../components/ShiritiIBerberit";
import { useAuth } from "../../context/AuthContext";
import { FOTO_E_LOKALIT } from "../../lib/studio";
import ZgjedhesiIDites from "../../components/ZgjedhesiIDites";
import { useStilet, useTema } from "../../context/TemaContext";
import { ditetEArdhshme, formatoDaten, ngaISO } from "../../lib/datat";
import { useSot } from "../../hooks/useSot";
import { formatoCmimin } from "../../lib/formatimi";
import { STATUSET, type StatusiTerminit } from "../../lib/tipet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../theme";
import { useEmratNeGjuhe } from "../../hooks/useEmratNeGjuhe";
import { terminiNeDiteTjeter } from "../../lib/vizitat";

type Filtri = "te_gjitha" | StatusiTerminit;

function pershendetja(tani: number): "sot.mirmengjes" | "sot.mirdita" | "sot.mirembrema" {
  const ora = new Date(tani).getHours();
  return ora < 11
    ? "sot.mirmengjes"
    : ora < 18
      ? "sot.mirdita"
      : "sot.mirembrema";
}

function hapTerminin(id: string, data: string) {
  router.push({ pathname: "/termini/[id]", params: { id, data } });
}

export default function Sot() {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat, statusetMeta } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const hapesiraETabeve = useHapesiraETabeve();
  const lokaliIm = useLokaliIm();
  const lokali = lokaliIm.data?.lokali;
  const { emriIShfaqur } = useAuth();
  const emriIPare = emriIShfaqur.includes("@")
    ? ""
    : emriIShfaqur.split(" ")[0];

  const kerkesat = useKerkesatPerStaf(lokaliIm.data?.roli === "pronar").data?.length;

  const sot = useSot();
  const ditet = useMemo(() => ditetEArdhshme(14, ngaISO(sot)), [sot]);
  const [data, setData] = useState(sot);
  // Ka ndërruar dita me aplikacionin hapur: kalon vetë te dita e re.
  if (data < sot) setData(sot);
  const [filtri, setFiltri] = useState<Filtri>("te_gjitha");
  const [kerkimi, setKerkimi] = useState("");

  const terminet = useTerminetELokalit(lokali?.id, data);

  const lista = useMemo(() => terminet.data ?? [], [terminet.data]);
  const numri = (s: StatusiTerminit) =>
    lista.filter((x) => x.statusi === s).length;
  const teArdhurat = lista
    .filter((x) => x.statusi === "perfunduar")
    .reduce((shuma, x) => shuma + x.cmimi_centa, 0);

  const taniMs = useTani();
  const tani = new Date(taniMs).toISOString();
  const iKesajDite = lista.find(
    (x) =>
      (x.statusi === "konfirmuar" || x.statusi === "ne_pritje") &&
      (data !== sot || x.fillon_me >= tani),
  );
  // Kur dita e zgjedhur s'ka termin të hapur, shfaqet më i afërti i ditëve të tjera, me datën e tij.
  const teAfert = useTerminetEAfert(lokali?.id, sot);
  const neDiteTjeter =
    iKesajDite || terminet.isPending
      ? undefined
      : terminiNeDiteTjeter(teAfert.data, data, Date.parse(tani));
  const iRadhes = iKesajDite ?? neDiteTjeter;

  const teFiltruara = useMemo(() => {
    const k = kerkimi.trim().toLowerCase();
    return lista.filter(
      (x) =>
        (filtri === "te_gjitha" || x.statusi === filtri) &&
        (k === "" ||
          x.klienti_emri.toLowerCase().includes(k) ||
          x.sherbimi_emri.toLowerCase().includes(k) ||
          emriNeGjuhe(x.sherbimi_emri).toLowerCase().includes(k)),
    );
  }, [lista, filtri, kerkimi, emriNeGjuhe]);

  const kaFiltra = filtri !== "te_gjitha" || kerkimi.trim() !== "";

  if (lokaliIm.isPending) {
    return (
      <View style={[styles.container, styles.qendra]}>
        <ActivityIndicator color={ngjyrat.ari} />
      </View>
    );
  }

  if (!lokali) {
    return (
      <View
        style={[styles.container, styles.qendra, { paddingTop: insets.top }]}
      >
        <View style={styles.boshIkona}>
          <Ikona emri={ikonat.lokali} madhesia={28} ngjyra={ngjyrat.ari} />
        </View>
        <Text style={styles.boshTeksti}>{t("sot.paLokal")}</Text>
        <Butoni
          titulli={t("sot.hapLokalin")}
          ikona={ikonat.lokali}
          onPress={() => router.navigate("/lokali")}
        />
      </View>
    );
  }

  const koka = (
    <View>
      <View style={styles.koka}>
        <LogoStudio madhesia={52} />
        <View style={styles.kokaTeksti}>
          <Text style={styles.data}>
            {formatoDaten(data, t)} · {lokali.emri}
          </Text>
          <Text
            style={styles.titulli}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {t(pershendetja(taniMs))}
            {emriIPare ? `, ${emriIPare}` : ""}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("sot.shtoTermin")}
          onPress={() => router.push({ pathname: "/shto", params: { data } })}
          style={({ pressed }) => [
            styles.butoniShto,
            pressed && styles.shtypur,
          ]}
        >
          <Ikona emri={ikonat.shto} madhesia={22} ngjyra={ngjyrat.mbiAri} />
        </Pressable>
      </View>
      <ShiritiIBerberit gjeresia={64} lartesia={6} style={styles.shtylla} />

      <View style={styles.ditet}>
        <ZgjedhesiIDites ditet={ditet} zgjedhur={data} onZgjidh={setData} />
      </View>

      {kerkesat ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/menaxho/stafi")}
          style={({ pressed }) => [styles.kerkesat, pressed && styles.shtypur]}
        >
          <Ikona emri={ikonat.klientet} madhesia={20} ngjyra={ngjyrat.ari} />
          <Text style={styles.kerkesatTeksti}>{t("stafi.kerkesat", { count: kerkesat })}</Text>
          <Ikona emri={ikonat.djathtas} madhesia={14} ngjyra={ngjyrat.tekstiZbehte} />
        </Pressable>
      ) : null}

      <NeDitetETjera lokaliId={lokali.id} dataEHapur={data} />

      {iRadhes ? (
        <Animated.View>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              hapTerminin(iRadhes.id, neDiteTjeter?.data_lokale ?? data)
            }
            style={({ pressed }) => [styles.iRadhes, pressed && styles.shtypur]}
          >
            <Image
              source={FOTO_E_LOKALIT}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <LinearGradient
              colors={["rgba(0,0,0,0.35)", "rgba(0,0,0,0.85)"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.iRadhesKoka}>
              <Text style={styles.iRadhesEtiketa}>
                {t("sot.terminiIRadhes").toUpperCase()}
              </Text>
              <Ikona emri={ikonat.djathtas} madhesia={18} ngjyra="#FFFFFF" />
            </View>
            {neDiteTjeter ? (
              <Text style={styles.iRadhesData}>
                {formatoDaten(neDiteTjeter.data_lokale, t)}
              </Text>
            ) : null}
            <Text style={styles.iRadhesOra}>{iRadhes.ora_lokale}</Text>
            <Text style={styles.iRadhesKlienti}>{iRadhes.klienti_emri}</Text>
            <Text style={styles.iRadhesSherbimi}>
              {emriNeGjuhe(iRadhes.sherbimi_emri)} ·{" "}
              {t(`statuset.${iRadhes.statusi}`)}
            </Text>
          </Pressable>
        </Animated.View>
      ) : (
        <View style={[styles.iRadhes, styles.iRadhesBosh]}>
          <Text style={styles.iRadhesBoshTeksti}>{t("sot.asnjeIHapur")}</Text>
          {teAfert.isSuccess ? (
            <Text style={styles.iRadhesBoshNen}>
              {t("sot.asnjeNeDitetETjera")}
            </Text>
          ) : null}
        </View>
      )}

      <Animated.View style={styles.statistikat}>
        <Statistika
          etiketa={t("statuset.ne_pritje")}
          vlera={String(numri("ne_pritje"))}
          ngjyra={statusetMeta.ne_pritje.ngjyra}
          aktiv={filtri === "ne_pritje"}
          onPress={() =>
            setFiltri(filtri === "ne_pritje" ? "te_gjitha" : "ne_pritje")
          }
        />
        <Statistika
          etiketa={t("statuset.konfirmuar")}
          vlera={String(numri("konfirmuar"))}
          ngjyra={statusetMeta.konfirmuar.ngjyra}
          aktiv={filtri === "konfirmuar"}
          onPress={() =>
            setFiltri(filtri === "konfirmuar" ? "te_gjitha" : "konfirmuar")
          }
        />
        <Statistika
          etiketa={t("sot.teArdhura")}
          vlera={formatoCmimin(teArdhurat)}
          ngjyra={statusetMeta.perfunduar.ngjyra}
          aktiv={filtri === "perfunduar"}
          onPress={() =>
            setFiltri(filtri === "perfunduar" ? "te_gjitha" : "perfunduar")
          }
        />
      </Animated.View>

      {/* AI: përmbledhja e ditës, kujdeset dhe sugjerimet për stafin. */}
      <View style={styles.brifingu}>
        <BrifinguIDites
          key={data}
          lokaliId={lokali.id}
          data={data}
          terminet={lista}
        />
      </View>

      <View style={styles.kerkimi}>
        <Ikona
          emri={ikonat.kerko}
          madhesia={18}
          ngjyra={ngjyrat.tekstiZbehte}
        />
        <TextInput
          value={kerkimi}
          onChangeText={setKerkimi}
          placeholder={t("sot.kerko")}
          placeholderTextColor={ngjyrat.tekstiZbehte}
          style={styles.kerkimiInput}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={t("sot.kerko")}
        />
        {kerkimi !== "" && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setKerkimi("")}
            hitSlop={10}
          >
            <Ikona
              emri={ikonat.pastro}
              madhesia={18}
              ngjyra={ngjyrat.tekstiDyte}
            />
          </Pressable>
        )}
      </View>

      <ScrollView
        bounces={false}
        overScrollMode="never"
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtrat}
        style={styles.filtratScroll}
      >
        {(["te_gjitha", ...STATUSET] as Filtri[]).map((f) => {
          const aktiv = filtri === f;
          const sasia = f === "te_gjitha" ? lista.length : numri(f);
          return (
            <Pressable
              key={f}
              accessibilityRole="button"
              accessibilityState={{ selected: aktiv }}
              onPress={() => setFiltri(f)}
              style={[styles.chip, aktiv && styles.chipAktiv]}
            >
              <Text
                style={[styles.chipTeksti, aktiv && styles.chipTekstiAktiv]}
              >
                {f === "te_gjitha" ? t("sot.teGjitha") : t(`statuset.${f}`)}
              </Text>
              <Text style={[styles.chipNumri, aktiv && styles.chipTekstiAktiv]}>
                {sasia}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.seksioni}>
        {filtri === "te_gjitha"
          ? t("sot.orariIDites")
          : t(`statuset.${filtri}`)}{" "}
        · {teFiltruara.length}
      </Text>
    </View>
  );

  return (
    <FlatList
      bounces={false}
      overScrollMode="never"
      style={styles.container}
      contentContainerStyle={[
        styles.lista,
        {
          paddingTop: insets.top + hapesira.lg,
          paddingBottom: hapesiraETabeve,
        },
      ]}
      data={teFiltruara}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={koka}
      refreshControl={
        <RefreshControl
          refreshing={terminet.isRefetching}
          onRefresh={() => void terminet.refetch()}
          tintColor={ngjyrat.ari}
        />
      }
      renderItem={({ item, index }) => (
        <Animated.View>
          <KartaTerminit
            termini={item}
            onPress={() => hapTerminin(item.id, data)}
          />
        </Animated.View>
      )}
      ListEmptyComponent={
        terminet.isPending ? (
          <ActivityIndicator color={ngjyrat.ari} style={styles.ngarkimi} />
        ) : terminet.isError ? (
          <View style={styles.bosh}>
            <Ikona
              emri={ikonat.gabim}
              madhesia={28}
              ngjyra={ngjyrat.tekstiDyte}
            />
            <Text style={styles.boshTeksti}>
              {t("pergjithshme.gabimPapritur")}
            </Text>
            <Butoni
              titulli={t("zbulo.provoPerseri")}
              varianti="dytesor"
              ikona={ikonat.kthe}
              onPress={() => terminet.refetch()}
            />
          </View>
        ) : (
          <View style={styles.bosh}>
            <View style={styles.boshIkona}>
              <Ikona
                emri={ikonat.bosh}
                madhesia={28}
                ngjyra={ngjyrat.tekstiDyte}
              />
            </View>
            <Text style={styles.boshTitulli}>
              {kaFiltra ? t("sot.asnjePerputhet") : t("sot.paTermine")}
            </Text>
            <Text style={styles.boshTeksti}>
              {kaFiltra ? t("sot.provoKerkim") : t("sot.paTermineTeksti")}
            </Text>
            {kaFiltra ? (
              <Butoni
                titulli={t("sot.pastroFiltrat")}
                varianti="dytesor"
                ikona={ikonat.kthe}
                onPress={() => {
                  setFiltri("te_gjitha");
                  setKerkimi("");
                }}
              />
            ) : (
              <Butoni
                titulli={t("sot.shtoTermin")}
                ikona={ikonat.shto}
                onPress={() =>
                  router.push({ pathname: "/shto", params: { data } })
                }
              />
            )}
          </View>
        )
      }
    />
  );
}

type StatistikaProps = {
  etiketa: string;
  vlera: string;
  ngjyra: string;
  aktiv: boolean;
  onPress: () => void;
};

function Statistika({
  etiketa,
  vlera,
  ngjyra,
  aktiv,
  onPress,
}: StatistikaProps) {
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: aktiv }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.statistika,
        aktiv && { borderColor: ngjyra },
        pressed && styles.shtypur,
      ]}
    >
      <View style={[styles.statistikaPika, { backgroundColor: ngjyra }]} />
      <Text style={styles.statistikaVlera}>{vlera}</Text>
      <Text style={styles.statistikaEtiketa}>{etiketa}</Text>
    </Pressable>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    kerkesat: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      minHeight: 52,
      paddingHorizontal: hapesira.lg,
      marginBottom: hapesira.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
    },
    kerkesatTeksti: {
      ...shkronjat.etiketeBold,
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 15,
    },
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    qendra: {
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: hapesira.xxl,
      gap: hapesira.md,
    },
    lista: {
      paddingHorizontal: hapesira.xl,
    },
    shtypur: {
      opacity: 0.85,
      transform: [{ scale: 0.98 }],
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: hapesira.md,
      marginBottom: hapesira.md,
    },
    shtylla: {
      marginBottom: hapesira.lg,
    },
    kokaTeksti: {
      flex: 1,
      gap: 2,
    },
    data: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      fontWeight: "600",
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 26,
      letterSpacing: -0.6,
      fontWeight: "800",
    },
    butoniShto: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: ngjyrat.ari,
      alignItems: "center",
      justifyContent: "center",
    },
    ditet: {
      marginBottom: hapesira.lg,
    },
    iRadhes: {
      backgroundColor: "#0A0A0A",
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      overflow: "hidden",
      padding: hapesira.xl,
      paddingTop: hapesira.xxl * 2,
      marginBottom: hapesira.lg,
    },
    iRadhesKoka: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: hapesira.sm,
    },
    iRadhesEtiketa: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.6,
      opacity: 0.7,
    },
    iRadhesData: {
      ...shkronjat.titullBold,
      color: "#FFFFFF",
      fontSize: 18,
    },
    iRadhesOra: {
      ...shkronjat.etiketeBold,
      color: "#FFFFFF",
      fontSize: 36,
      letterSpacing: -1,
      fontVariant: ["tabular-nums"],
    },
    iRadhesKlienti: {
      ...shkronjat.titullBold,
      color: "#FFFFFF",
      fontSize: 18,
      marginTop: 2,
    },
    iRadhesSherbimi: {
      color: "#FFFFFF",
      fontSize: 14,
      opacity: 0.75,
      marginTop: 2,
    },
    iRadhesBosh: {
      paddingTop: hapesira.xl,
      gap: 4,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
    },
    iRadhesBoshTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      fontWeight: "600",
    },
    iRadhesBoshNen: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
    },
    brifingu: {
      marginBottom: hapesira.md,
    },
    statistikat: {
      flexDirection: "row",
      gap: hapesira.sm,
      marginBottom: hapesira.lg,
    },
    statistika: {
      flex: 1,
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.md,
    },
    statistikaPika: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginBottom: hapesira.sm,
    },
    statistikaVlera: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 22,
      fontVariant: ["tabular-nums"],
    },
    statistikaEtiketa: {
      color: ngjyrat.tekstiDyte,
      fontSize: 12,
      fontWeight: "600",
      marginTop: 2,
    },
    kerkimi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      paddingHorizontal: hapesira.md,
      height: 48,
      marginBottom: hapesira.md,
    },
    kerkimiInput: {
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 15,
      height: "100%",
    },
    filtratScroll: {
      marginHorizontal: -hapesira.xl,
      marginBottom: hapesira.lg,
    },
    filtrat: {
      paddingHorizontal: hapesira.xl,
      gap: hapesira.sm,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 14,
      height: 36,
      borderRadius: rrezja.plote,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
    },
    chipAktiv: {
      backgroundColor: ngjyrat.teksti,
      borderColor: ngjyrat.teksti,
    },
    chipTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      fontWeight: "700",
    },
    chipNumri: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      fontWeight: "700",
    },
    chipTekstiAktiv: {
      color: ngjyrat.sfondi,
    },
    seksioni: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: hapesira.md,
    },
    ngarkimi: {
      marginTop: hapesira.xl,
    },
    bosh: {
      alignItems: "center",
      paddingVertical: hapesira.xxl,
      gap: hapesira.sm,
    },
    boshIkona: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: ngjyrat.siperfaqja,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: hapesira.sm,
    },
    boshTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    boshTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      textAlign: "center",
      marginBottom: hapesira.md,
    },
  });
