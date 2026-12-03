import { router } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokali } from "../../../api/lokalet";
import { useOrari } from "../../../api/orari";
import { useSherbimet } from "../../../api/sherbimet";
import { useHapUdhezimet } from "../../../api/udhezimet";
import { useTerminetEMia } from "../../../api/terminet";
import Butoni from "../../../components/Butoni";
import Ikona, { ikonat } from "../../../components/Ikona";
import LogoStudio from "../../../components/LogoStudio";
import ShiritiIBerberit from "../../../components/ShiritiIBerberit";
import {
  IkonaEInstagramit,
  IkonaETelefonit,
  IkonaEVendit,
} from "../../../components/IkonatEKontaktit";
import KartaSiIshte from "../../../components/KartaSiIshte";
import { formatoDaten } from "../../../lib/datat";
import { formatoCmimin } from "../../../lib/formatimi";
import { sinkronizoKujtesat } from "../../../lib/kujtesat";
import { useAuth } from "../../../context/AuthContext";
import { useStilet, useTema } from "../../../context/TemaContext";
import { EMRI_I_STUDIOS, INSTAGRAMI, STUDIO_ID } from "../../../lib/studio";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../../theme";

// Ballina e klientit, "Shtylla retro": sipër shtylla e berberit që rrotullohet dhe tabela e zezë e
// Studios; pastaj bileta e terminit të radhës, "Zë karrigen", çmimet, asistenti, Studio dhe kontaktet.
export default function Ballina() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { emriIShfaqur } = useAuth();
  const studio = useLokali(STUDIO_ID).data;
  const hapUdhezimet = useHapUdhezimet();
  const orari = useOrari(STUDIO_ID).data ?? [];
  const terminet = useTerminetEMia();
  // Kujtesat dhe njoftimi "Si ishte qethja?" ndjekin terminet, edhe ato të rezervuara sipas berberit.
  useEffect(() => {
    if (terminet.data) void sinkronizoKujtesat(terminet.data, t);
  }, [terminet.data, t]);
  const sherbimet = (useSherbimet(STUDIO_ID).data ?? [])
    .filter((s) => s.aktiv)
    .slice(0, 3);

  const tani = terminet.dataUpdatedAt;
  const iRadhes = (terminet.data ?? [])
    .filter(
      (x) =>
        (x.statusi === "ne_pritje" || x.statusi === "konfirmuar") &&
        new Date(x.fillon_me).getTime() > tani,
    )
    .sort((a, b) => a.fillon_me.localeCompare(b.fillon_me))[0];

  const sot = new Date().getDay();
  const intervaletESotme = orari.filter((o) => o.dita === sot);
  const mbylletSot = intervaletESotme.length
    ? intervaletESotme[intervaletESotme.length - 1].mbyllet
    : null;
  const emriIPare =
    emriIShfaqur.includes("@") || /^\+?\d+$/.test(emriIShfaqur)
      ? ""
      : emriIShfaqur.split(" ")[0];

  return (
    <ScrollView
      bounces={false}
      overScrollMode="never"
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
    >
      {/* Shtylla e berberit: vijat kuq-krem-blu lëvizin pa ndalim, nën shiritin e statusit. */}
      <ShiritiIBerberit
        gjeresia={width}
        lartesia={insets.top + 112}
        gjeresiaEVijes={20}
        iGjalle
        style={styles.shtylla}
      />
      <View style={styles.tabela}>
        <LogoStudio madhesia={46} />
        <View style={styles.tabelaTeksti}>
          <Text style={styles.tabelaEmri} numberOfLines={1}>
            {EMRI_I_STUDIOS.toUpperCase()}
          </Text>
          <Text style={styles.tabelaNen} numberOfLines={1}>
            {emriIPare
              ? t("ballina.pershendetjaMeEmer", { emri: emriIPare })
              : t("ballina.pershendetja")}
          </Text>
        </View>
      </View>

      <View style={styles.permbajtja}>
        {/* Bileta: termini i radhës, ose ftesa për të zënë karrigen. */}
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.navigate(iRadhes ? "/terminet-e-mia" : "/studio")
          }
          style={({ pressed }) => [styles.bileta, pressed && { opacity: 0.85 }]}
        >
          <View style={[styles.biletaVrima, styles.biletaVrimaMajtas]} />
          <View style={[styles.biletaVrima, styles.biletaVrimaDjathtas]} />
          <View style={styles.biletaEtiketa}>
            <Text style={styles.biletaEtiketaTeksti}>
              {t("ballina.biletaJote")}
            </Text>
          </View>
          {iRadhes ? (
            <>
              <Text style={styles.biletaNen}>{t("terminetEMia.iRadhes")}</Text>
              <Text style={styles.biletaKur}>
                {formatoDaten(iRadhes.data_lokale, t)} · {iRadhes.ora_lokale}
              </Text>
              <Text style={styles.biletaNen} numberOfLines={1}>
                {iRadhes.sherbimi_emri} ·{" "}
                {t("terminetEMia.me", {
                  berberi: iRadhes.berberi_emri.split(" ")[0],
                })}{" "}
                · {formatoCmimin(iRadhes.cmimi_centa)}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.biletaKur}>
                {t("ballina.paTerminTitulli")}
              </Text>
              <Text style={styles.biletaNen}>
                {t("ballina.paTerminTeksti")}
              </Text>
            </>
          )}
        </Pressable>

        <Butoni
          titulli={t("ballina.zeKarrigen")}
          ikona={ikonat.gershere}
          onPress={() => router.navigate("/studio")}
        />

        {/* Çmimet: tre shërbimet e para, si pllaka të zeza me çmim ari. */}
        {sherbimet.length > 0 ? (
          <View style={styles.cmimet}>
            {sherbimet.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.emri}, ${formatoCmimin(s.cmimi_centa)}`}
                onPress={() => router.navigate("/studio")}
                style={({ pressed }) => [
                  styles.pllaka,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={styles.pllakaEmri} numberOfLines={1}>
                  {s.emri}
                </Text>
                <Text style={styles.pllakaCmimi}>
                  {formatoCmimin(s.cmimi_centa)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <KartaSiIshte terminet={terminet.data} />

        <Butoni
          titulli={t("ballina.terminetEMia")}
          ikona={ikonat.ora}
          varianti="dytesor"
          onPress={() => router.navigate("/terminet-e-mia")}
        />

        {/* Asistenti: rezervo me fjalë ("Fade nesër pas 17:00") dhe këshilltari i stilit. */}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/asistenti")}
          style={({ pressed }) => [
            styles.asistenti,
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={styles.asistentiIkona}>
            <Ikona emri={ikonat.asistenti} madhesia={22} ngjyra={ngjyrat.ari} />
          </View>
          <View style={styles.asistentiTeksti}>
            <Text style={styles.asistentiTitulli}>
              {t("asistenti.ballinaTitulli")}
            </Text>
            <Text style={styles.asistentiPershkrimi} numberOfLines={2}>
              {t("asistenti.ballinaTeksti")}
            </Text>
          </View>
          <Ikona
            emri={ikonat.djathtas}
            madhesia={16}
            ngjyra={ngjyrat.tekstiZbehte}
          />
        </Pressable>

        <Karta vonesa={180}>
          <View style={styles.kartaKoka}>
            <View style={styles.ikonaKuti}>
              <Ikona
                emri={ikonat.gershere}
                madhesia={22}
                ngjyra={ngjyrat.ari}
              />
            </View>
            {studio && orari.length > 0 ? (
              <View
                style={[
                  styles.statusi,
                  studio.i_hapur_tani ? styles.statusiHapur : null,
                ]}
              >
                <View
                  style={[
                    styles.pika,
                    {
                      backgroundColor: studio.i_hapur_tani
                        ? ngjyrat.jeshile
                        : ngjyrat.tekstiZbehte,
                    },
                  ]}
                />
                <Text style={styles.statusiTeksti}>
                  {studio.i_hapur_tani
                    ? mbylletSot
                      ? t("ballina.hapurDeri", { ora: mbylletSot })
                      : t("lokali.hapur")
                    : t("lokali.mbyllur")}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.kartaTitulli}>{EMRI_I_STUDIOS}</Text>
          <Text style={styles.kartaTeksti}>
            {studio
              ? `${studio.adresa}, ${studio.qyteti}`
              : t("ballina.studioTeksti")}
          </Text>
          <Butoni
            titulli={t("ballina.shikoStudion")}
            ikona={ikonat.gershere}
            onPress={() =>
              router.push({
                pathname: "/lokali/[id]",
                params: { id: STUDIO_ID },
              })
            }
          />
          <Butoni
            titulli={t("ballina.rruga")}
            ikona={ikonat.harta}
            varianti="dytesor"
            onPress={() => studio && hapUdhezimet(studio)}
          />
        </Karta>

        <Animated.View style={styles.kontaktet}>
          {studio?.telefoni ? (
            <Kontakti
              Ikona={IkonaETelefonit}
              etiketa={t("profiliLokalit.thirr")}
              onPress={() =>
                void Linking.openURL(
                  `tel:${studio.telefoni?.replace(/\s/g, "")}`,
                )
              }
            />
          ) : null}
          <Kontakti
            Ikona={IkonaEInstagramit}
            etiketa="Instagram"
            onPress={() => void Linking.openURL(INSTAGRAMI)}
          />
          <Kontakti
            Ikona={IkonaEVendit}
            etiketa={t("profiliLokalit.udhezimet")}
            onPress={() => studio && hapUdhezimet(studio)}
          />
        </Animated.View>
      </View>
    </ScrollView>
  );
}

function Karta({ children, vonesa }: { children: ReactNode; vonesa: number }) {
  const styles = useStilet(krijoStilet);
  return <Animated.View style={styles.karta}>{children}</Animated.View>;
}

function Kontakti({
  Ikona: IkonaEKontaktit,
  etiketa,
  onPress,
}: {
  Ikona: (p: { madhesia?: number; ngjyra: string }) => ReactNode;
  etiketa: string;
  onPress: () => void;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiketa}
      onPress={onPress}
      style={({ pressed }) => [styles.kontakti, pressed && { opacity: 0.7 }]}
    >
      <IkonaEKontaktit madhesia={26} ngjyra={ngjyrat.ari} />
    </Pressable>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    shtylla: {
      borderRadius: 0,
    },
    // Tabela e zezë e Studios, gjysmë mbi shtyllë.
    tabela: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      marginTop: -40,
      marginHorizontal: hapesira.xl,
      marginBottom: hapesira.xl,
      paddingVertical: hapesira.md,
      paddingHorizontal: hapesira.lg,
      borderRadius: 20,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.shiritiPoshte,
    },
    tabelaTeksti: {
      flex: 1,
    },
    tabelaEmri: {
      ...shkronjat.titullBold,
      color: "#F5EEDC",
      fontSize: 20,
      letterSpacing: 2,
    },
    tabelaNen: {
      color: "#C9BFA8",
      fontSize: 14,
      marginTop: 2,
    },
    bileta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: 20,
      borderCurve: "continuous",
      borderWidth: 2,
      borderStyle: "dashed",
      borderColor: ngjyrat.teksti,
      paddingVertical: hapesira.lg,
      paddingHorizontal: hapesira.xl,
      gap: 2,
      marginTop: hapesira.sm,
    },
    // Dy gjysmërrathë anash, si bileta e prerë.
    biletaVrima: {
      position: "absolute",
      top: "50%",
      width: 20,
      height: 20,
      marginTop: -10,
      borderRadius: 10,
      backgroundColor: ngjyrat.sfondi,
    },
    biletaVrimaMajtas: {
      left: -11,
    },
    biletaVrimaDjathtas: {
      right: -11,
    },
    biletaEtiketa: {
      position: "absolute",
      top: -13,
      right: hapesira.lg,
      backgroundColor: ngjyrat.ari,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 3,
    },
    biletaEtiketaTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.mbiAri,
      fontSize: 12,
    },
    biletaKur: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 26,
      fontWeight: "800",
      letterSpacing: -0.5,
    },
    biletaNen: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
    },
    cmimet: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    pllaka: {
      flex: 1,
      alignItems: "center",
      gap: 2,
      paddingVertical: hapesira.md,
      paddingHorizontal: hapesira.sm,
      borderRadius: 16,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.shiritiPoshte,
    },
    pllakaEmri: {
      color: "#F5EEDC",
      fontSize: 13,
      fontWeight: "600",
    },
    pllakaCmimi: {
      ...shkronjat.titullBold,
      color: ngjyrat.theksi,
      fontSize: 18,
    },
    asistenti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: 28,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.ari,
      padding: hapesira.lg,
    },
    asistentiIkona: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    asistentiTeksti: {
      flex: 1,
      gap: 2,
    },
    asistentiTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
    },
    asistentiPershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 19,
    },
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    permbajtja: {
      paddingHorizontal: hapesira.xl,
      gap: hapesira.lg,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: 28,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.xl,
      gap: hapesira.md,
      shadowColor: "#111111",
      shadowOpacity: 0.08,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 2,
    },
    kartaKoka: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
    },
    ikonaKuti: {
      width: 52,
      height: 52,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    kartaTitulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 30,
      letterSpacing: -0.8,
      fontWeight: "800",
    },
    kartaTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
      lineHeight: 22,
      marginBottom: hapesira.xs,
    },
    statusi: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderRadius: rrezja.plote,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    statusiHapur: {
      backgroundColor: ngjyrat.ariIErret,
    },
    pika: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    statusiTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 13,
    },
    kontaktet: {
      flexDirection: "row",
      justifyContent: "center",
      gap: hapesira.lg,
      marginTop: hapesira.sm,
    },
    kontakti: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: ngjyrat.ariIErret,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      alignItems: "center",
      justifyContent: "center",
    },
  });
