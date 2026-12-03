import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokali } from "../../../api/lokalet";
import { useOrari } from "../../../api/orari";
import { useSherbimet } from "../../../api/sherbimet";
import { useTerminetEMia } from "../../../api/terminet";
import { useHapUdhezimet } from "../../../api/udhezimet";
import Ikona, { ikonat, type EmriIkones } from "../../../components/Ikona";
import {
  IkonaEInstagramit,
  IkonaETelefonit,
  IkonaEVendit,
} from "../../../components/IkonatEKontaktit";
import KartaSiIshte from "../../../components/KartaSiIshte";
import LogoStudio from "../../../components/LogoStudio";
import ShiritiIBerberit from "../../../components/ShiritiIBerberit";
import { SfondXhami } from "../../../components/Xham";
import { useAuth } from "../../../context/AuthContext";
import { useStilet, useTema } from "../../../context/TemaContext";
import { formatoDaten } from "../../../lib/datat";
import { formatoCmimin } from "../../../lib/formatimi";
import { sinkronizoKujtesat } from "../../../lib/kujtesat";
import { prekja } from "../../../lib/prekja";
import {
  EMRI_I_STUDIOS,
  FOTO_E_LOKALIT,
  INSTAGRAMI,
  STUDIO_ID,
} from "../../../lib/studio";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../../theme";

// "HH:MM" + minuta → "HH:MM".
function shtoMinuta(ora: string, minuta: number): string {
  const [h, m] = ora.split(":").map(Number);
  const gjithsej = h * 60 + m + minuta;
  return `${String(Math.floor(gjithsej / 60) % 24).padStart(2, "0")}:${String(gjithsej % 60).padStart(2, "0")}`;
}

// Ballina e klientit, si te dizajni me sfond bakri: sipër logoja dhe asistenti në rrathë xhami,
// përshëndetja e madhe, kapsa "Rezervo termin të ri", foto e madhe e Studios me statusin dhe rrugën,
// vizita e ardhshme, çmimet, "Si ishte qethja?" dhe kontaktet. Gjithçka është Liquid Glass.
export default function Ballina() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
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
      contentContainerStyle={[
        styles.permbajtja,
        {
          paddingTop: insets.top + hapesira.md,
          paddingBottom: insets.bottom + 110,
        },
      ]}
    >
      {/* Sipër: logoja (te Studio) dhe asistenti, në rrathë xhami. */}
      <View style={styles.koka}>
        <ButoniRrethor
          etiketa={EMRI_I_STUDIOS}
          onPress={() =>
            router.push({ pathname: "/lokali/[id]", params: { id: STUDIO_ID } })
          }
        >
          <LogoStudio madhesia={34} />
        </ButoniRrethor>
        <ShiritiIBerberit gjeresia={40} lartesia={6} iGjalle />
        <ButoniRrethor
          etiketa={t("asistenti.ballinaTitulli")}
          onPress={() => router.push("/asistenti")}
        >
          <Ikona
            emri={ikonat.asistenti}
            madhesia={20}
            ngjyra={ngjyrat.teksti}
          />
        </ButoniRrethor>
      </View>

      <View>
        <Text style={styles.pershendetja}>
          {emriIPare
            ? t("ballina.tung", { emri: emriIPare })
            : t("ballina.tungPaEmer")}
        </Text>
        <Text style={styles.pyetja}>{t("ballina.kohaPerQethje")}</Text>
      </View>

      {/* Kapsa e rezervimit, si "Book a New Appointment". */}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          prekja.lehte();
          router.navigate("/studio");
        }}
        style={({ pressed }) => [styles.kapsa, pressed && styles.shtypur]}
      >
        <SfondXhami iPrekshem />
        <View style={styles.kapsaIkona}>
          <SfondXhami />
          <Ikona emri={ikonat.kalendar} madhesia={18} ngjyra={ngjyrat.teksti} />
        </View>
        <Text style={styles.kapsaTeksti}>{t("ballina.rezervoTeRi")}</Text>
        <Ikona emri={ikonat.djathtas} madhesia={16} ngjyra={ngjyrat.teksti} />
      </Pressable>

      {/* Foto e madhe e Studios: statusi sipër, emri dhe rruga poshtë. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={EMRI_I_STUDIOS}
        onPress={() =>
          router.push({ pathname: "/lokali/[id]", params: { id: STUDIO_ID } })
        }
        style={({ pressed }) => [styles.foto, pressed && styles.shtypur]}
      >
        <Image
          source={FOTO_E_LOKALIT}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        {studio && orari.length > 0 ? (
          <View style={styles.statusi}>
            <SfondXhami />
            <View
              style={[
                styles.pika,
                {
                  backgroundColor: studio.i_hapur_tani
                    ? ngjyrat.jeshile
                    : ngjyrat.rrezik,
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
        <View style={styles.fotoShirit}>
          <SfondXhami />
          <View style={styles.fotoTeksti}>
            <Text style={styles.fotoEmri} numberOfLines={1}>
              {EMRI_I_STUDIOS}
            </Text>
            <View style={styles.rreshti}>
              <Ikona
                emri={ikonat.vendi}
                madhesia={12}
                ngjyra={ngjyrat.tekstiDyte}
              />
              <Text style={styles.fotoAdresa} numberOfLines={1}>
                {studio
                  ? `${studio.adresa}, ${studio.qyteti}`
                  : t("ballina.studioTeksti")}
              </Text>
            </View>
          </View>
          <ButoniRrethor
            etiketa={t("ballina.rruga")}
            onPress={() => studio && hapUdhezimet(studio)}
            iVogel
          >
            <Ikona emri={ikonat.harta} madhesia={16} ngjyra={ngjyrat.teksti} />
          </ButoniRrethor>
        </View>
      </Pressable>

      {/* Vizita e ardhshme. */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.navigate(iRadhes ? "/terminet-e-mia" : "/studio")}
        style={({ pressed }) => [styles.vizita, pressed && styles.shtypur]}
      >
        <SfondXhami />
        <View style={styles.vizitaKoka}>
          <Text style={styles.vizitaTitulli}>
            {t("ballina.vizitaEArdhshme")}
          </Text>
          <View style={styles.vizitaMeShume}>
            <SfondXhami />
            <Ikona
              emri={ikonat.djathtas}
              madhesia={12}
              ngjyra={ngjyrat.teksti}
            />
          </View>
        </View>
        {iRadhes ? (
          <>
            <View style={styles.vizitaRreshti}>
              <View style={styles.avatari}>
                <Text style={styles.avatariShkronja}>
                  {iRadhes.berberi_emri.charAt(0)}
                </Text>
              </View>
              <Text style={styles.vizitaMe} numberOfLines={1}>
                {t("ballina.meBerberin", {
                  berberi: iRadhes.berberi_emri.split(" ")[0],
                })}
              </Text>
              <Text style={styles.vizitaSherbimi} numberOfLines={1}>
                {iRadhes.sherbimi_emri}
              </Text>
            </View>
            <View style={styles.cipat}>
              <Cipi ikona={ikonat.ora}>
                {iRadhes.ora_lokale} –{" "}
                {shtoMinuta(iRadhes.ora_lokale, iRadhes.kohezgjatja_min)}
              </Cipi>
              <Cipi ikona={ikonat.kalendar}>
                {formatoDaten(iRadhes.data_lokale, t)}
              </Cipi>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.vizitaMe}>{t("ballina.paVizite")}</Text>
            <Text style={styles.vizitaSherbimi}>
              {t("ballina.paTerminTeksti")}
            </Text>
          </>
        )}
      </Pressable>

      {/* Çmimet: tre shërbimet e para. */}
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
                pressed && styles.shtypur,
              ]}
            >
              <SfondXhami />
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

      <View style={styles.kontaktet}>
        {studio?.telefoni ? (
          <Kontakti
            Ikona={IkonaETelefonit}
            etiketa={t("profiliLokalit.thirr")}
            onPress={() =>
              void Linking.openURL(`tel:${studio.telefoni?.replace(/\s/g, "")}`)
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
      </View>
    </ScrollView>
  );
}

function ButoniRrethor({
  etiketa,
  onPress,
  children,
  iVogel = false,
}: {
  etiketa: string;
  onPress: () => void;
  children: ReactNode;
  iVogel?: boolean;
}) {
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiketa}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.rrethi,
        iVogel && styles.rrethiIVogel,
        pressed && styles.shtypur,
      ]}
    >
      <SfondXhami iPrekshem />
      {children}
    </Pressable>
  );
}

function Cipi({ ikona, children }: { ikona: EmriIkones; children: ReactNode }) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <View style={styles.cipi}>
      <SfondXhami />
      <Ikona emri={ikona} madhesia={13} ngjyra={ngjyrat.tekstiDyte} />
      <Text style={styles.cipiTeksti} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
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
      style={({ pressed }) => [styles.kontakti, pressed && styles.shtypur]}
    >
      <SfondXhami iPrekshem />
      <IkonaEKontaktit madhesia={26} ngjyra={ngjyrat.teksti} />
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
      opacity: 0.85,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    rrethi: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
    },
    rrethiIVogel: {
      width: 40,
      height: 40,
      borderRadius: 20,
    },
    pershendetja: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 30,
      fontWeight: "700",
      letterSpacing: -0.6,
    },
    pyetja: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      marginTop: 4,
    },
    kapsa: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      height: 58,
      paddingLeft: 7,
      paddingRight: hapesira.lg,
      borderRadius: 29,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.3)",
      overflow: "hidden",
    },
    kapsaIkona: {
      width: 44,
      height: 44,
      borderRadius: 22,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
    },
    kapsaTeksti: {
      ...shkronjat.etiketeBold,
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 16,
      textAlign: "center",
    },
    foto: {
      height: 280,
      borderRadius: 30,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      overflow: "hidden",
      justifyContent: "space-between",
      padding: hapesira.sm,
    },
    statusi: {
      alignSelf: "flex-end",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: rrezja.plote,
      overflow: "hidden",
      margin: 4,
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
    fotoShirit: {
      marginTop: "auto",
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      padding: hapesira.md,
      paddingLeft: hapesira.lg,
      borderRadius: 22,
      borderCurve: "continuous",
      overflow: "hidden",
    },
    fotoTeksti: {
      flex: 1,
      gap: 2,
    },
    fotoEmri: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    fotoAdresa: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      flexShrink: 1,
    },
    vizita: {
      padding: hapesira.lg,
      gap: hapesira.md,
      borderRadius: 26,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      overflow: "hidden",
    },
    vizitaKoka: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    vizitaTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    vizitaMeShume: {
      width: 28,
      height: 28,
      borderRadius: 14,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
    },
    vizitaRreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
    },
    avatari: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    avatariShkronja: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 14,
    },
    vizitaMe: {
      ...shkronjat.etiketeBold,
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 15,
    },
    vizitaSherbimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    cipat: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    cipi: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: hapesira.md,
      paddingVertical: 9,
      borderRadius: rrezja.plote,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      overflow: "hidden",
    },
    cipiTeksti: {
      color: ngjyrat.teksti,
      fontSize: 13,
      fontWeight: "600",
      flexShrink: 1,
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
      borderRadius: 20,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      overflow: "hidden",
    },
    pllakaEmri: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      fontWeight: "600",
    },
    pllakaCmimi: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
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
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
  });
