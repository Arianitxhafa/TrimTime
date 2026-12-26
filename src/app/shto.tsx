import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSot } from "../hooks/useSot";
import { useLokaliIm } from "../api/lokalet";
import { useSherbimet } from "../api/sherbimet";
import { useStafi } from "../api/stafi";
import {
  aiAktiv,
  mesazhiIAsistentit,
  usePlotesoTerminin,
} from "../api/asistenti";
import {
  mesazhiIGabimitTeRezervimit,
  useOraretELira,
  useShtoTerminNgaStafi,
} from "../api/terminet";
import Butoni from "../components/Butoni";
import EkraniINgarkimit from "../components/EkraniINgarkimit";
import ButoniIZerit from "../components/ButoniIZerit";
import FushaTekstit from "../components/FushaTekstit";
import KartaEAI from "../components/KartaEAI";
import { ikonat } from "../components/Ikona";
import { GabimiIFormes } from "../components/KornizaAuth";
import RrjetaEOrareve from "../components/RrjetaEOrareve";
import ZgjedhesiIDites from "../components/ZgjedhesiIDites";
import { useStilet } from "../context/TemaContext";
import { ditetEArdhshme, ngaISO } from "../lib/datat";
import { useEshteOnline } from "../lib/lidhja";
import { formatoCmiminESherbimit, formatoKohezgjatjen } from "../lib/formatimi";
import type { OraELire } from "../lib/tipet";
import { hapesira, rrezja, type Ngjyrat } from "../theme";
import HyrjaMeRadhe from "../components/HyrjaMeRadhe";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";

function kthehu() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

// Termin i shtuar nga stafi: klient pa llogari (walk-in ose rezervim me telefon).
export default function ShtoTermin() {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const online = useEshteOnline();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  // Nga kalendari vjen data; nga profili i klientit vijnë emri dhe telefoni.
  const parametrat = useLocalSearchParams<{
    data?: string;
    emri?: string;
    telefoni?: string;
  }>();
  const dataNgaParametri = parametrat.data;
  const lokaliIm = useLokaliIm();
  const lokaliId = lokaliIm.data?.lokali.id;
  const sherbimet = useSherbimet(lokaliId);
  const stafi = useStafi(lokaliId);
  const shto = useShtoTerminNgaStafi();

  const sot = useSot();
  const ditet = useMemo(() => ditetEArdhshme(30, ngaISO(sot)), [sot]);
  const [klienti, setKlienti] = useState(parametrat.emri ?? "");
  const [telefoni, setTelefoni] = useState(parametrat.telefoni ?? "");
  const [sherbimiId, setSherbimiId] = useState<string | null>(null);
  const [berberiId, setBerberiId] = useState<string | null>(null);
  const [data, setData] = useState(
    dataNgaParametri && ditet.includes(dataNgaParametri)
      ? dataNgaParametri
      : ditet[0],
  );
  if (data < sot) setData(sot);
  const [oraEZgjedhur, setOra] = useState<OraELire | null>(null);
  const [oraNgaAI, setOraNgaAI] = useState<string | null>(null);
  const [fjalet, setFjalet] = useState("");
  const plotesoMeAI = usePlotesoTerminin();
  const [shenime, setShenime] = useState("");
  const [provuar, setProvuar] = useState(false);

  const oraret = useOraretELira({
    lokaliId: lokaliId ?? "",
    sherbimiId,
    data,
    berberiId,
    perStafin: true,
  });
  const ora =
    oraEZgjedhur ??
    (oraNgaAI
      ? ((oraret.data ?? []).find((o) => o.ora === oraNgaAI) ?? null)
      : null);

  // "Arben, 044 123 456, nesër në 3 fade te Bujari" → AI plotëson fushat; stafi i kontrollon dhe ruan.
  function plotesoNgaFjalet(tekstiIDegjuar?: string) {
    const kerkesa = (tekstiIDegjuar ?? fjalet).trim();
    if (!lokaliId || !kerkesa || !sherbimet.data || !stafi.data) return;
    if (tekstiIDegjuar) setFjalet(tekstiIDegjuar);
    plotesoMeAI.mutate(
      {
        teksti: kerkesa,
        lokaliId,
        sherbimet: sherbimet.data.filter((s) => s.aktiv),
        berberet: stafi.data.filter((a) => a.aktiv),
      },
      {
        onSuccess: (r) => {
          if (!r.e_qarte) return;
          if (r.emri_klientit) setKlienti(r.emri_klientit);
          if (r.telefoni) setTelefoni(r.telefoni);
          if (r.sherbimi_id !== "asnje") setSherbimiId(r.sherbimi_id);
          setBerberiId(r.berberi_id === "kushdo" ? null : r.berberi_id);
          if (ditet.includes(r.data)) setData(r.data);
          if (r.shenime) setShenime(r.shenime);
          setOra(null);
          setOraNgaAI(r.ora || null);
        },
      },
    );
  }

  const gabimet = {
    klienti: klienti.trim().length >= 2 ? null : t("terminIRi.gabimEmri"),
    sherbimi: sherbimiId ? null : t("terminIRi.gabimSherbimi"),
    ora: ora ? null : t("terminIRi.gabimOra"),
  };

  function ruaj() {
    setProvuar(true);
    if (!lokaliId || !sherbimiId || !ora || gabimet.klienti) return;
    shto.mutate(
      {
        lokaliId,
        sherbimiId,
        fillonMe: ora.fillon_me,
        berberiId: berberiId ?? ora.berberi_id,
        emriKlientit: klienti.trim(),
        telefoni: telefoni.trim() || null,
        shenime: shenime.trim() || null,
      },
      { onSuccess: kthehu, onError: () => setOra(null) },
    );
  }

  if (!lokaliId || !sherbimet.data || !stafi.data) {
    return (
      <EkraniINgarkimit
        pyetjet={[lokaliIm, sherbimet, stafi]}
        mungon={lokaliIm.isSuccess && !lokaliId}
      />
    );
  }

  const berberet = stafi.data.filter((a) => a.aktiv);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={styles.permbajtja}
        keyboardShouldPersistTaps="handled"
      >
        <HyrjaMeRadhe>
          {shto.isError && (
            <GabimiIFormes
              mesazhi={mesazhiIGabimitTeRezervimit(shto.error, t)}
            />
          )}

          <View style={styles.kartaEAI}>
            <KartaEAI
              titulli={t("asistenti.stafiTerminTitulli")}
              pershkrimi={t("asistenti.stafiTerminTeksti")}
            >
              <View style={styles.fushaEAI}>
                <FushaTekstit
                  etiketa={t("asistenti.kerkesa")}
                  value={fjalet}
                  onChangeText={setFjalet}
                  placeholder={t("asistenti.stafiTerminShembull")}
                  maxLength={400}
                  shumeRreshta
                />
              </View>
              <Butoni
                titulli={t("asistenti.ploteso")}
                ikona={ikonat.asistenti}
                varianti="dytesor"
                ngarkohet={plotesoMeAI.isPending}
                joAktiv={!fjalet.trim()}
                onPress={() => plotesoNgaFjalet()}
              />
              {/* Me zë: stafi dikton terminin dhe AI e plotëson formularin. */}
              {aiAktiv ? (
                <ButoniIZerit
                  onTeksti={plotesoNgaFjalet}
                  joAktiv={plotesoMeAI.isPending}
                />
              ) : null}
              {plotesoMeAI.isError ? (
                <GabimiIFormes
                  mesazhi={mesazhiIAsistentit(
                    plotesoMeAI.error,
                    t,
                    online,
                  )}
                />
              ) : null}
              {plotesoMeAI.data ? (
                <Text style={styles.kuptova}>
                  {plotesoMeAI.data.e_qarte
                    ? `${t("asistenti.kuptova")} ${plotesoMeAI.data.kuptova} ${t("asistenti.kontrollo")}`
                    : t("asistenti.paKuptova")}
                </Text>
              ) : null}
            </KartaEAI>
          </View>

          <FushaTekstit
            etiketa={t("terminIRi.klienti")}
            ikona={ikonat.personi}
            value={klienti}
            onChangeText={setKlienti}
            placeholder={t("terminIRi.klientiShembull")}
            autoCapitalize="words"
            maxLength={80}
            gabimi={provuar ? gabimet.klienti : null}
          />
          <FushaTekstit
            etiketa={t("terminIRi.telefoni")}
            ikona={ikonat.telefoni}
            value={telefoni}
            onChangeText={setTelefoni}
            placeholder="+383 4x xxx xxx"
            keyboardType="phone-pad"
            maxLength={30}
          />

          <Text style={styles.etiketa}>{t("rezervimi.sherbimi")}</Text>
          <View style={styles.zgjedhjet}>
            {sherbimet.data
              .filter((s) => s.aktiv)
              .map((s) => {
                const aktiv = s.id === sherbimiId;
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: aktiv }}
                    onPress={() => {
                      setSherbimiId(s.id);
                      setOra(null);
                      setOraNgaAI(null);
                    }}
                    style={[styles.zgjedhja, aktiv && styles.zgjedhjaAktive]}
                  >
                    <Text
                      style={[
                        styles.zgjedhjaTeksti,
                        aktiv && styles.zgjedhjaTekstiAktiv,
                      ]}
                    >
                      {emriNeGjuhe(s.emri, s.emri_en)}
                    </Text>
                    <Text
                      style={[
                        styles.zgjedhjaDetaje,
                        aktiv && styles.zgjedhjaTekstiAktiv,
                      ]}
                    >
                      {formatoKohezgjatjen(s.kohezgjatja_min)} ·{" "}
                      {formatoCmiminESherbimit(s)}
                    </Text>
                  </Pressable>
                );
              })}
          </View>
          {provuar && gabimet.sherbimi ? (
            <Text style={styles.gabimi}>{gabimet.sherbimi}</Text>
          ) : null}

          <Text style={styles.etiketa}>{t("rezervimi.berberi")}</Text>
          <View style={styles.zgjedhjet}>
            {[
              { profili_id: null, emri: t("rezervimi.kushdo") },
              ...berberet,
            ].map((b) => {
              const aktiv = berberiId === b.profili_id;
              return (
                <Pressable
                  key={b.profili_id ?? "kushdo"}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: aktiv }}
                  onPress={() => {
                    setBerberiId(b.profili_id);
                    setOra(null);
                    setOraNgaAI(null);
                  }}
                  style={[styles.zgjedhja, aktiv && styles.zgjedhjaAktive]}
                >
                  <Text
                    style={[
                      styles.zgjedhjaTeksti,
                      aktiv && styles.zgjedhjaTekstiAktiv,
                    ]}
                  >
                    {b.emri.split(" ")[0] || "—"}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.etiketa}>{t("rezervimi.dita")}</Text>
          <View style={styles.ditet}>
            <ZgjedhesiIDites
              ditet={ditet}
              zgjedhur={data}
              onZgjidh={(d) => {
                setData(d);
                setOra(null);
                setOraNgaAI(null);
              }}
            />
          </View>

          {sherbimiId && (
            <>
              <Text style={styles.etiketa}>{t("rezervimi.ora")}</Text>
              <RrjetaEOrareve
                pyetja={oraret}
                zgjedhur={ora?.fillon_me ?? null}
                onZgjidh={setOra}
              />
              {provuar && gabimet.ora ? (
                <Text style={styles.gabimi}>{gabimet.ora}</Text>
              ) : null}
            </>
          )}

          <View style={styles.shenime}>
            <FushaTekstit
              etiketa={t("rezervimi.shenime")}
              value={shenime}
              onChangeText={setShenime}
              shumeRreshta
              maxLength={500}
            />
          </View>
        </HyrjaMeRadhe>
      </ScrollView>

      <View
        style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.md }]}
      >
        <Butoni
          titulli={t("pergjithshme.anulo")}
          varianti="dytesor"
          onPress={kthehu}
          style={styles.butoniAnulo}
        />
        <Butoni
          titulli={t("terminIRi.ruaj")}
          ikona={ikonat.konfirmo}
          ngarkohet={shto.isPending}
          onPress={ruaj}
          style={styles.butoniRuaj}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    // Karta e AI-së ndahet qartë nga forma poshtë saj.
    kartaEAI: {
      marginBottom: hapesira.xxl,
    },
    // Fusha e ka hapësirën e vet poshtë; pa këtë do t'i shtohej edhe ajo e kartës.
    fushaEAI: {
      marginBottom: -hapesira.lg,
    },
    kuptova: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
    },
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    permbajtja: {
      padding: hapesira.xl,
      paddingBottom: hapesira.xxl,
    },
    etiketa: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      fontWeight: "700",
      marginTop: hapesira.sm,
      marginBottom: hapesira.md,
    },
    zgjedhjet: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.md,
      marginBottom: hapesira.xl,
    },
    zgjedhja: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja,
      gap: 2,
    },
    zgjedhjaAktive: {
      backgroundColor: ngjyrat.ari,
      borderColor: ngjyrat.ari,
    },
    zgjedhjaTeksti: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "700",
    },
    zgjedhjaDetaje: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
    },
    zgjedhjaTekstiAktiv: {
      color: ngjyrat.mbiAri,
    },
    ditet: {
      marginBottom: hapesira.lg,
    },
    gabimi: {
      color: ngjyrat.rrezik,
      fontSize: 13,
      fontWeight: "600",
      marginTop: -4,
      marginBottom: hapesira.md,
    },
    shenime: {
      marginTop: hapesira.xl,
    },
    fundi: {
      flexDirection: "row",
      gap: hapesira.md,
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      borderTopWidth: 1,
      borderTopColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
    },
    butoniAnulo: {
      flex: 1,
    },
    butoniRuaj: {
      flex: 2,
    },
  });
