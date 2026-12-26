import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  aiAktiv,
  GabimIAsistentit,
  merrFotonPerAsistentin,
  useKeshillaEStilit,
  useRezervoMeFjale,
  type FotojaPerAsistentin,
  type OraEGjetur,
} from "../api/asistenti";
import { useSherbimet } from "../api/sherbimet";
import { useStafi } from "../api/stafi";
import Butoni from "../components/Butoni";
import ButoniIZerit from "../components/ButoniIZerit";
import FushaTekstit from "../components/FushaTekstit";
import Ikona, { ikonat } from "../components/Ikona";
import { GabimiIFormes } from "../components/KornizaAuth";
import { useStilet, useTema } from "../context/TemaContext";
import { formatoDaten } from "../lib/datat";
import { formatoCmiminESherbimit } from "../lib/formatimi";
import { eshteOnline } from "../lib/lidhja";
import { prekja } from "../lib/prekja";
import { STUDIO_ID } from "../lib/studio";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";

const SHEMBUJT = [
  "asistenti.shembull1",
  "asistenti.shembull2",
  "asistenti.shembull3",
] as const;

// Asistenti: "Rezervo me fjalë" (Gemini në server, ose lexuesi falas në telefon) dhe këshilltari i
// stilit me selfie (vetëm me AI). Çdo rezultat çon te orari i rezervimit, i gatshëm.
export default function Asistenti() {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const sherbimet = (useSherbimet(STUDIO_ID).data ?? []).filter((s) => s.aktiv);
  const berberet = (useStafi(STUDIO_ID).data ?? []).filter((b) => b.aktiv);
  const rezervo = useRezervoMeFjale();
  const stili = useKeshillaEStilit();
  const [teksti, setTeksti] = useState("");
  const [foto, setFoto] = useState<FotojaPerAsistentin | null>(null);
  const [gabimiIFotos, setGabimiIFotos] = useState<string | null>(null);
  // Butoni tregon ngarkimin që nga prekja: hapja e zgjedhësit dhe zvogëlimi i fotos.
  const [dukeHapur, setDukeHapur] = useState<"kamera" | "galeria" | null>(null);

  function mesazhi(gabimi: unknown): string {
    if (!eshteOnline()) return t("offline.duhetInterneti");
    const kodi = gabimi instanceof GabimIAsistentit ? gabimi.kodi : "rrjeti";
    return t(`asistenti.gabim_${kodi}` as "asistenti.gabim_rrjeti");
  }

  function gjej(kerkesa: string) {
    const fjalia = kerkesa.trim();
    if (!fjalia || sherbimet.length === 0) return;
    prekja.lehte();
    setTeksti(fjalia);
    rezervo.mutate({ teksti: fjalia, sherbimet, berberet });
  }

  async function zgjidhFoton(burimi: "kamera" | "galeria") {
    if (dukeHapur) return;
    setGabimiIFotos(null);
    setDukeHapur(burimi);
    const e_re = await merrFotonPerAsistentin(burimi)
      .catch(() => null)
      .finally(() => setDukeHapur(null));
    if (e_re === "pa_leje") {
      setGabimiIFotos(t("asistenti.paLejeKamere"));
      return;
    }
    if (!e_re) return;
    setFoto(e_re);
    stili.mutate({ foto: e_re, sherbimet });
  }

  function hapOren(o: OraEGjetur) {
    prekja.zgjedhje();
    router.push({
      pathname: "/rezervo/orari",
      params: {
        berberiId: o.berberi.profili_id,
        emri: o.berberi.emri,
        sherbimet: o.sherbimi.id,
        data: o.data,
        ora: o.ora,
      },
    });
  }

  const rezultati = rezervo.data;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        bounces={false}
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.permbajtja,
          { paddingBottom: insets.bottom + hapesira.xxl },
        ]}
      >
        {/* Rezervo me fjalë */}
        <View style={styles.karta}>
          <View style={styles.koka}>
            <View style={styles.ikona}>
              <Ikona
                emri={ikonat.asistenti}
                madhesia={20}
                ngjyra={ngjyrat.ari}
              />
            </View>
            <View style={styles.kokaTeksti}>
              <Text style={styles.titulli}>
                {t("asistenti.rezervoTitulli")}
              </Text>
              <Text style={styles.pershkrimi}>
                {t(
                  aiAktiv
                    ? "asistenti.rezervoTeksti"
                    : "asistenti.rezervoTekstiFalas",
                )}
              </Text>
            </View>
          </View>
          <FushaTekstit
            etiketa={t("asistenti.kerkesa")}
            value={teksti}
            onChangeText={setTeksti}
            placeholder={t("asistenti.placeholder")}
            maxLength={300}
            returnKeyType="search"
            onSubmitEditing={() => gjej(teksti)}
          />
          {/* Me zë: flet dhe teksti i dëgjuar kërkon menjëherë orët e lira. */}
          {aiAktiv ? (
            <ButoniIZerit
              onTeksti={gjej}
              joAktiv={sherbimet.length === 0 || rezervo.isPending}
            />
          ) : null}
          <View style={styles.shembujt}>
            {SHEMBUJT.map((k) => (
              <Pressable
                key={k}
                accessibilityRole="button"
                onPress={() => gjej(t(k))}
                style={styles.shembulli}
              >
                <Text style={styles.shembulliTeksti}>{t(k)}</Text>
              </Pressable>
            ))}
          </View>
          <Butoni
            titulli={t("asistenti.gjej")}
            ikona={ikonat.kerko}
            ngarkohet={rezervo.isPending}
            joAktiv={!teksti.trim() || sherbimet.length === 0}
            onPress={() => gjej(teksti)}
          />

          {rezervo.isError ? (
            <GabimiIFormes mesazhi={mesazhi(rezervo.error)} />
          ) : null}

          {rezultati ? (
            !rezultati.kerkesa.e_qarte ? (
              <Text style={styles.shenim}>{t("asistenti.paKuptova")}</Text>
            ) : (
              <View style={styles.rezultatet}>
                <Text style={styles.kuptova}>
                  {t("asistenti.kuptova")}{" "}
                  <Text style={styles.kuptovaVlera}>
                    {rezultati.kerkesa.kuptova ||
                      `${rezultati.sherbimi ? emriNeGjuhe(rezultati.sherbimi.emri, rezultati.sherbimi.emri_en) : ""} · ${formatoDaten(rezultati.kerkesa.data, t)} · ${rezultati.kerkesa.ora_nga}–${rezultati.kerkesa.ora_deri}`}
                  </Text>
                </Text>
                {rezultati.oret.length === 0 ? (
                  <Text style={styles.shenim}>{t("asistenti.paOre")}</Text>
                ) : (
                  rezultati.oret.map((o) => (
                    <Pressable
                      key={`${o.berberi.profili_id}-${o.fillon_me}`}
                      accessibilityRole="button"
                      onPress={() => hapOren(o)}
                      style={({ pressed }) => [
                        styles.ora,
                        pressed && styles.shtypur,
                      ]}
                    >
                      <Text style={styles.oraKoha}>{o.ora}</Text>
                      <View style={styles.oraTeksti}>
                        <Text style={styles.oraTitulli} numberOfLines={1}>
                          {o.berberi.emri.split(" ")[0]} ·{" "}
                          {formatoDaten(o.data, t)}
                        </Text>
                        <Text style={styles.oraDetaje} numberOfLines={1}>
                          {emriNeGjuhe(o.sherbimi.emri, o.sherbimi.emri_en)} ·{" "}
                          {formatoCmiminESherbimit(o.sherbimi)}
                        </Text>
                      </View>
                      <Ikona
                        emri={ikonat.djathtas}
                        madhesia={14}
                        ngjyra={ngjyrat.tekstiZbehte}
                      />
                    </Pressable>
                  ))
                )}
                <Butoni
                  titulli={t("asistenti.zgjidhVete")}
                  varianti="dytesor"
                  onPress={() => router.push("/rezervo/berberet")}
                />
              </View>
            )
          ) : null}
        </View>

        {/* Këshilltari i stilit: vetëm me AI */}
        {aiAktiv ? (
          <View style={styles.karta}>
            <View style={styles.koka}>
              <View style={styles.ikona}>
                <Ikona
                  emri={ikonat.kamera}
                  madhesia={20}
                  ngjyra={ngjyrat.ari}
                />
              </View>
              <View style={styles.kokaTeksti}>
                <Text style={styles.titulli}>
                  {t("asistenti.stiliTitulli")}
                </Text>
                <Text style={styles.pershkrimi}>
                  {t("asistenti.stiliTeksti")}
                </Text>
              </View>
            </View>
            {foto ? (
              <Image
                source={{ uri: foto.uri }}
                style={styles.foto}
                contentFit="cover"
              />
            ) : null}
            <View style={styles.butonat}>
              <Butoni
                titulli={t("asistenti.bejSelfie")}
                ikona={ikonat.kamera}
                onPress={() => void zgjidhFoton("kamera")}
                ngarkohet={dukeHapur === "kamera"}
                joAktiv={dukeHapur === "galeria"}
                style={styles.gjysme}
              />
              <Butoni
                titulli={t("asistenti.ngaGaleria")}
                ikona={ikonat.foto}
                varianti="dytesor"
                onPress={() => void zgjidhFoton("galeria")}
                ngarkohet={dukeHapur === "galeria"}
                joAktiv={dukeHapur === "kamera"}
                style={styles.gjysme}
              />
            </View>
            <Text style={styles.privatesia}>{t("asistenti.privatesia")}</Text>
            <GabimiIFormes
              mesazhi={
                gabimiIFotos ?? (stili.isError ? mesazhi(stili.error) : null)
              }
            />
            {stili.isPending ? (
              <ActivityIndicator color={ngjyrat.ari} style={styles.ngarkimi} />
            ) : null}
            {stili.data && !stili.data.eshte_fytyre ? (
              <Text style={styles.shenim}>{t("asistenti.paFytyre")}</Text>
            ) : null}
            {stili.data?.eshte_fytyre ? (
              <View style={styles.rezultatet}>
                <Text style={styles.kuptova}>
                  {t("asistenti.formaEFytyres")}{" "}
                  <Text style={styles.kuptovaVlera}>
                    {stili.data.forma_e_fytyres}
                  </Text>
                </Text>
                <Text style={styles.shenim}>{stili.data.pershkrimi}</Text>
                {stili.data.stilet.map((s) => (
                  <View key={s.emri} style={styles.stili}>
                    <Text style={styles.oraTitulli}>{s.emri}</Text>
                    <Text style={styles.oraDetaje}>{s.pse}</Text>
                    <Text style={styles.siTaKerkosh}>“{s.si_ta_kerkosh}”</Text>
                    <Butoni
                      titulli={t("asistenti.rezervoKete")}
                      varianti="dytesor"
                      onPress={() => router.push("/rezervo/berberet")}
                    />
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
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
      gap: hapesira.lg,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: 28,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      gap: hapesira.md,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    ikona: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
      alignItems: "center",
      justifyContent: "center",
    },
    kokaTeksti: {
      flex: 1,
      gap: 3,
    },
    titulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 19,
    },
    pershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 19,
    },
    shembujt: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.md,
    },
    shembulli: {
      paddingHorizontal: hapesira.md,
      paddingVertical: 8,
      borderRadius: 18,
      backgroundColor: ngjyrat.ariIErret,
    },
    shembulliTeksti: {
      color: ngjyrat.ari,
      fontSize: 13,
      fontWeight: "600",
    },
    rezultatet: {
      gap: hapesira.sm,
    },
    kuptova: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    kuptovaVlera: {
      color: ngjyrat.teksti,
      fontWeight: "700",
    },
    shenim: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
    },
    ora: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      padding: hapesira.md,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
    },
    shtypur: {
      opacity: 0.7,
    },
    oraKoha: {
      ...shkronjat.titullBold,
      color: ngjyrat.ari,
      fontSize: 20,
      fontVariant: ["tabular-nums"],
    },
    oraTeksti: {
      flex: 1,
      gap: 2,
    },
    oraTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    oraDetaje: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
    },
    foto: {
      width: "100%",
      height: 240,
      borderRadius: rrezja.lg,
    },
    // Në ekranet e ngushta butonat bien njëri nën tjetrin, që teksti të mos pritet.
    butonat: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.md,
    },
    gjysme: {
      flexGrow: 1,
      flexBasis: 140,
      paddingHorizontal: hapesira.md,
    },
    privatesia: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      lineHeight: 17,
    },
    ngarkimi: {
      marginVertical: hapesira.md,
    },
    stili: {
      gap: 4,
      padding: hapesira.md,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
    },
    siTaKerkosh: {
      color: ngjyrat.ari,
      fontSize: 14,
      fontStyle: "italic",
      marginBottom: hapesira.sm,
    },
  });
