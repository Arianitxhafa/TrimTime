import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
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
import { celesiIDites } from "../../../components/RedaktoriIOrarit";
import { useAuth } from "../../../context/AuthContext";
import { useStilet, useTema } from "../../../context/TemaContext";
import { formatoDaten } from "../../../lib/datat";
import { formatoCmimin, formatoKohezgjatjen } from "../../../lib/formatimi";
import { sinkronizoKujtesat } from "../../../lib/kujtesat";
import { prekja } from "../../../lib/prekja";
import {
  EMRI_I_STUDIOS,
  FOTO_E_LOKALIT,
  INSTAGRAMI,
  STUDIO_ID,
} from "../../../lib/studio";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../../theme";

// Ballina e klientit, "Clean Pro": gjithçka e qartë me një shikim. Sipër data dhe përshëndetja,
// termini i radhës në kartën e errët (me statusin, "Ndrysho orën" dhe "Rruga"), dy veprimet e
// shpejta (Rezervo, Me fjalë), shërbimet me kohë dhe çmim, Studio dhe kontaktet.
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
    .slice(0, 4);
  const [sot] = useState(() => new Date());

  const tani = terminet.dataUpdatedAt;
  const iRadhes = (terminet.data ?? [])
    .filter(
      (x) =>
        (x.statusi === "ne_pritje" || x.statusi === "konfirmuar") &&
        new Date(x.fillon_me).getTime() > tani,
    )
    .sort((a, b) => a.fillon_me.localeCompare(b.fillon_me))[0];

  const intervaletESotme = orari.filter((o) => o.dita === sot.getDay());
  const mbylletSot = intervaletESotme.length
    ? intervaletESotme[intervaletESotme.length - 1].mbyllet
    : null;
  const emriIPare =
    emriIShfaqur.includes("@") || /^\+?\d+$/.test(emriIShfaqur)
      ? ""
      : emriIShfaqur.split(" ")[0];
  const dataESotme = `${t(celesiIDites(sot.getDay()))}, ${sot.getDate()} ${t(`koha.m${sot.getMonth()}` as "koha.m0")}`;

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
      <View style={styles.koka}>
        <View style={styles.kokaTeksti}>
          <Text style={styles.data}>{dataESotme}</Text>
          <Text style={styles.pershendetja} numberOfLines={1}>
            {emriIPare
              ? t("ballina.tung", { emri: emriIPare })
              : t("ballina.tungPaEmer")}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={EMRI_I_STUDIOS}
          onPress={() =>
            router.push({ pathname: "/lokali/[id]", params: { id: STUDIO_ID } })
          }
          hitSlop={6}
        >
          <LogoStudio madhesia={44} />
        </Pressable>
      </View>

      {/* Termini i radhës, në kartën e errët. */}
      <View style={styles.termini}>
        <View style={styles.terminiKoka}>
          <Text style={styles.terminiEtiketa}>{t("terminetEMia.iRadhes")}</Text>
          {iRadhes ? (
            <View
              style={[
                styles.statusi,
                {
                  backgroundColor:
                    iRadhes.statusi === "konfirmuar" ? "#2E7D4F" : "#9A6212",
                },
              ]}
            >
              <Text style={styles.statusiTeksti}>
                {t(`statuset.${iRadhes.statusi}` as "statuset.konfirmuar")}
              </Text>
            </View>
          ) : null}
        </View>
        {iRadhes ? (
          <>
            <Text style={styles.terminiKur}>
              {formatoDaten(iRadhes.data_lokale, t)} · {iRadhes.ora_lokale}
            </Text>
            <Text style={styles.terminiCka} numberOfLines={1}>
              {iRadhes.sherbimi_emri} ·{" "}
              {t("terminetEMia.me", {
                berberi: iRadhes.berberi_emri.split(" ")[0],
              })}{" "}
              ·{" "}
              {iRadhes.shperblim
                ? t("pagesa.falas")
                : formatoCmimin(iRadhes.cmimi_centa)}
            </Text>
            <View style={styles.terminiVeprimet}>
              <VeprimINeKarte
                ikona={iRadhes.mund_te_ndryshohet ? ikonat.ora : ikonat.shenime}
                teksti={
                  iRadhes.mund_te_ndryshohet
                    ? t("ballina.ndryshoOren")
                    : t("ballina.detajet")
                }
                onPress={() =>
                  iRadhes.mund_te_ndryshohet
                    ? router.push({
                        pathname: "/riplanifiko/[id]",
                        params: { id: iRadhes.id },
                      })
                    : router.navigate("/terminet-e-mia")
                }
              />
              <VeprimINeKarte
                ikona={ikonat.harta}
                teksti={t("ballina.rrugaShkurt")}
                onPress={() =>
                  hapUdhezimet({ lat: iRadhes.lat, lng: iRadhes.lng })
                }
              />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.terminiKur}>{t("ballina.paVizite")}</Text>
            <Text style={styles.terminiCka}>{t("ballina.paViziteTeksti")}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                prekja.lehte();
                router.navigate("/studio");
              }}
              style={({ pressed }) => [
                styles.terminiButoni,
                pressed && styles.shtypur,
              ]}
            >
              <Ikona
                emri={ikonat.kalendar}
                madhesia={16}
                ngjyra={ngjyrat.ari}
              />
              <Text style={styles.terminiButoniTeksti}>
                {t("ballina.rezervo")}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <KartaSiIshte terminet={terminet.data} />

      {/* Dy veprimet e shpejta. */}
      <View style={styles.pllakat}>
        <Pllaka
          ikona={ikonat.gershere}
          titulli={t("ballina.rezervoShkurt")}
          nentitulli={t("ballina.treHapa")}
          onPress={() => router.navigate("/studio")}
        />
        <Pllaka
          ikona={ikonat.asistenti}
          titulli={t("ballina.meFjale")}
          nentitulli={t("ballina.asistentiAI")}
          onPress={() => router.push("/asistenti")}
        />
      </View>

      {/* Shërbimet me kohë dhe çmim. */}
      {sherbimet.length > 0 ? (
        <View style={styles.seksioni}>
          <View style={styles.seksioniKoka}>
            <Text style={styles.seksioniTitulli}>{t("ballina.sherbimet")}</Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.navigate("/studio")}
              hitSlop={8}
            >
              <Text style={styles.lidhja}>{t("ballina.teGjitha")}</Text>
            </Pressable>
          </View>
          <View style={styles.lista}>
            {sherbimet.map((s, i) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.emri}, ${formatoKohezgjatjen(s.kohezgjatja_min)}, ${formatoCmimin(s.cmimi_centa)}`}
                onPress={() => router.navigate("/studio")}
                style={({ pressed }) => [
                  styles.rreshti,
                  i > 0 && styles.rreshtiKufi,
                  pressed && styles.shtypur,
                ]}
              >
                <View style={styles.rreshtiTeksti}>
                  <Text style={styles.rreshtiEmri} numberOfLines={1}>
                    {s.emri}
                  </Text>
                  <Text style={styles.rreshtiKoha}>
                    {formatoKohezgjatjen(s.kohezgjatja_min)}
                  </Text>
                </View>
                <Text style={styles.rreshtiCmimi}>
                  {formatoCmimin(s.cmimi_centa)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Studio: foto, statusi dhe rruga. */}
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({ pathname: "/lokali/[id]", params: { id: STUDIO_ID } })
        }
        style={({ pressed }) => [styles.studio, pressed && styles.shtypur]}
      >
        <Image
          source={FOTO_E_LOKALIT}
          style={styles.studioFoto}
          contentFit="cover"
        />
        <View style={styles.studioTeksti}>
          <Text style={styles.studioEmri} numberOfLines={1}>
            {EMRI_I_STUDIOS}
          </Text>
          {studio && orari.length > 0 ? (
            <View style={styles.studioStatusi}>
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
              <Text style={styles.studioStatusiTeksti}>
                {studio.i_hapur_tani
                  ? mbylletSot
                    ? t("ballina.hapurDeri", { ora: mbylletSot })
                    : t("lokali.hapur")
                  : t("lokali.mbyllur")}
              </Text>
            </View>
          ) : (
            <Text style={styles.studioStatusiTeksti} numberOfLines={1}>
              {studio
                ? `${studio.adresa}, ${studio.qyteti}`
                : t("ballina.studioTeksti")}
            </Text>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("ballina.rruga")}
          onPress={() => studio && hapUdhezimet(studio)}
          hitSlop={6}
          style={({ pressed }) => [
            styles.studioRruga,
            pressed && styles.shtypur,
          ]}
        >
          <Ikona emri={ikonat.harta} madhesia={16} ngjyra={ngjyrat.theksi} />
        </Pressable>
      </Pressable>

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

function VeprimINeKarte({
  ikona,
  teksti,
  onPress,
}: {
  ikona: EmriIkones;
  teksti: string;
  onPress: () => void;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        prekja.lehte();
        onPress();
      }}
      style={({ pressed }) => [styles.veprimi, pressed && styles.shtypur]}
    >
      <Ikona emri={ikona} madhesia={15} ngjyra={ngjyrat.mbiAri} />
      <Text style={styles.veprimiTeksti} numberOfLines={1}>
        {teksti}
      </Text>
    </Pressable>
  );
}

function Pllaka({
  ikona,
  titulli,
  nentitulli,
  onPress,
}: {
  ikona: EmriIkones;
  titulli: string;
  nentitulli: string;
  onPress: () => void;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulli}, ${nentitulli}`}
      onPress={() => {
        prekja.lehte();
        onPress();
      }}
      style={({ pressed }) => [styles.pllaka, pressed && styles.shtypur]}
    >
      <Ikona emri={ikona} madhesia={22} ngjyra={ngjyrat.theksi} />
      <Text style={styles.pllakaTitulli}>{titulli}</Text>
      <Text style={styles.pllakaNentitulli}>{nentitulli}</Text>
    </Pressable>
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
      <IkonaEKontaktit madhesia={24} ngjyra={ngjyrat.teksti} />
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
      opacity: 0.7,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    kokaTeksti: {
      flex: 1,
    },
    data: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 14,
    },
    pershendetja: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 28,
      fontWeight: "700",
      letterSpacing: -0.6,
      marginTop: 2,
    },
    // Karta e errët e terminit (në pamjen e errët bëhet e çelët).
    termini: {
      backgroundColor: ngjyrat.ari,
      borderRadius: 24,
      borderCurve: "continuous",
      padding: hapesira.lg,
      gap: 4,
    },
    terminiKoka: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    terminiEtiketa: {
      color: ngjyrat.mbiAri,
      opacity: 0.65,
      fontSize: 14,
    },
    statusi: {
      borderRadius: rrezja.plote,
      paddingHorizontal: 10,
      paddingVertical: 3,
    },
    statusiTeksti: {
      ...shkronjat.etiketeBold,
      color: "#FFFFFF",
      fontSize: 12,
    },
    terminiKur: {
      ...shkronjat.titull,
      color: ngjyrat.mbiAri,
      fontSize: 26,
      fontWeight: "700",
      letterSpacing: -0.4,
      marginTop: 2,
    },
    terminiCka: {
      color: ngjyrat.mbiAri,
      opacity: 0.75,
      fontSize: 15,
    },
    terminiVeprimet: {
      flexDirection: "row",
      gap: hapesira.sm,
      marginTop: hapesira.md,
    },
    veprimi: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      height: 42,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: "rgba(127,127,127,0.35)",
    },
    veprimiTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.mbiAri,
      fontSize: 14,
    },
    terminiButoni: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      height: 46,
      marginTop: hapesira.md,
      borderRadius: 14,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.mbiAri,
    },
    terminiButoniTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 15,
    },
    pllakat: {
      flexDirection: "row",
      gap: hapesira.md,
    },
    pllaka: {
      flex: 1,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      borderRadius: 20,
      borderCurve: "continuous",
      padding: hapesira.lg,
      gap: 2,
    },
    pllakaTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 16,
      marginTop: hapesira.sm,
    },
    pllakaNentitulli: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
    },
    seksioni: {
      gap: hapesira.sm,
    },
    seksioniKoka: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
    },
    seksioniTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
    },
    lidhja: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 14,
    },
    lista: {
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      borderRadius: 20,
      borderCurve: "continuous",
      overflow: "hidden",
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      paddingVertical: hapesira.md,
      paddingHorizontal: hapesira.lg,
    },
    rreshtiKufi: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ngjyrat.kufiri,
    },
    rreshtiTeksti: {
      flex: 1,
      gap: 2,
    },
    rreshtiEmri: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "600",
    },
    rreshtiKoha: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
    },
    rreshtiCmimi: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    studio: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      borderRadius: 20,
      borderCurve: "continuous",
      padding: hapesira.sm,
      paddingRight: hapesira.md,
    },
    studioFoto: {
      width: 56,
      height: 56,
      borderRadius: 14,
    },
    studioTeksti: {
      flex: 1,
      gap: 3,
    },
    studioEmri: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    studioStatusi: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    pika: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    studioStatusiTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
    },
    studioRruga: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: ngjyrat.siperfaqja2,
      alignItems: "center",
      justifyContent: "center",
    },
    kontaktet: {
      flexDirection: "row",
      justifyContent: "center",
      gap: hapesira.lg,
      marginTop: hapesira.sm,
    },
    kontakti: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      alignItems: "center",
      justifyContent: "center",
    },
  });
