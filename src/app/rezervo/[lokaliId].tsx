import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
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
import Animated from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSot } from "../../hooks/useSot";
import { useLokali } from "../../api/lokalet";
import { useSherbimet } from "../../api/sherbimet";
import { useStafi } from "../../api/stafi";
import {
  useListaImeEPritjes,
  useShtoNeListenEPritjes,
} from "../../api/listaEPritjes";
import { bashkangjitFotonEStilit } from "../../api/stili";
import { useAuth } from "../../context/AuthContext";
import { zgjidhFoton, type BurimiIFotos, type Fotoja } from "../../lib/fotot";
import { prekja } from "../../lib/prekja";
import {
  mesazhiIGabimitTeRezervimit,
  useCmimiITerminit,
  useOraretELira,
  useRezervoTermin,
} from "../../api/terminet";
import Avatar from "../../components/Avatar";
import Butoni from "../../components/Butoni";
import EkraniINgarkimit from "../../components/EkraniINgarkimit";
import FushaTekstit from "../../components/FushaTekstit";
import KokaERezervimit from "../../components/KokaERezervimit";
import ShiritiIBerberit from "../../components/ShiritiIBerberit";
import { FOTO_E_LOKALIT } from "../../lib/studio";
import Ikona, { ikonat } from "../../components/Ikona";
import { GabimiIFormes } from "../../components/KornizaAuth";
import RrjetaEOrareve from "../../components/RrjetaEOrareve";
import ZgjedhesiIDites from "../../components/ZgjedhesiIDites";
import { useStilet, useTema } from "../../context/TemaContext";
import { ditetEArdhshme, formatoDaten, formatoDatenNeFjali, ngaISO } from "../../lib/datat";
import { formatoCmimin, formatoCmiminESherbimit, formatoKohezgjatjen } from "../../lib/formatimi";
import { shtoNeKalendar } from "../../lib/kalendari";
import { afatiIAnulimit, formatoAfatin } from "../../lib/afatiIAnulimit";
import { planifikoKujtesat } from "../../lib/kujtesat";
import type { OraELire } from "../../lib/tipet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../theme";
import { useEmratNeGjuhe } from "../../hooks/useEmratNeGjuhe";

const DITET_PERPARA = 30;

type Suksesi = {
  data: string;
  ora: string;
  konfirmuar: boolean;
  fillonMe: string;
  kohezgjatjaMin: number;
};

export default function Rezervo() {
  const { emriNeGjuhe, adresaNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const {
    lokaliId,
    sherbimiId: sherbimiNgaParametri,
    data: dataNgaParametri,
    ora: oraNgaParametri,
  } = useLocalSearchParams<{
    lokaliId: string;
    sherbimiId?: string;
    // Nga lista e pritjes: hapet direkt dita kur u lirua ora.
    data?: string;
    // Nga asistenti AI: ora e gjetur ("HH:MM") zgjidhet vetë sapo ngarkohen oraret.
    ora?: string;
  }>();

  const lokali = useLokali(lokaliId);
  const sherbimet = useSherbimet(lokaliId);
  const stafi = useStafi(lokaliId);
  const rezervo = useRezervoTermin();

  const sot = useSot();
  const ditet = useMemo(() => ditetEArdhshme(DITET_PERPARA, ngaISO(sot)), [sot]);
  const [sherbimiId, setSherbimiId] = useState<string | null>(
    sherbimiNgaParametri ?? null,
  );
  const [berberiId, setBerberiId] = useState<string | null>(null);
  const [data, setData] = useState(
    dataNgaParametri && ditet.includes(dataNgaParametri)
      ? dataNgaParametri
      : ditet[0],
  );
  if (data < sot) setData(sot);
  const [oraEZgjedhur, setOra] = useState<OraELire | null>(null);
  const [oraNgaAsistenti, setOraNgaAsistenti] = useState<string | null>(
    oraNgaParametri ?? null,
  );
  const [shenime, setShenime] = useState("");
  const [suksesi, setSuksesi] = useState<Suksesi | null>(null);
  const { sesioni } = useAuth();
  const [fotoStili, setFotoStili] = useState<Fotoja | null>(null);
  const [fotoNgarkohet, setFotoNgarkohet] = useState(false);
  const [gabimiFotos, setGabimiFotos] = useState(false);
  const [paLejeKamere, setPaLejeKamere] = useState(false);

  async function merrFotonEStilit(burimi: BurimiIFotos) {
    setPaLejeKamere(false);
    const rezultati = await zgjidhFoton(burimi, [3, 4]).catch(() => null);
    if (rezultati === "pa_leje") setPaLejeKamere(true);
    else if (rezultati) {
      prekja.lehte();
      setFotoStili(rezultati);
    }
  }

  const oraret = useOraretELira({ lokaliId, sherbimiId, data, berberiId });
  // Ora e zgjedhur me dorë, ose ajo që solli asistenti (nëse është ende e lirë).
  const ora =
    oraEZgjedhur ??
    (oraNgaAsistenti
      ? (oraret.data?.find((o) => o.ora === oraNgaAsistenti) ?? null)
      : null);
  // Çmimi me promocionin e orës së zgjedhur (i njëjti llogaritje si gjatë rezervimit).
  const cmimi = useCmimiITerminit(lokaliId, sherbimiId, ora?.fillon_me ?? null);

  const sherbimetAktive = (sherbimet.data ?? []).filter((s) => s.aktiv);
  const sherbimi = sherbimetAktive.find((s) => s.id === sherbimiId) ?? null;
  const berberet = (stafi.data ?? []).filter((a) => a.aktiv);

  // Çdo ndryshim sipër e bën orën e zgjedhur të pavlefshme.
  function pastroOren() {
    setOra(null);
    setOraNgaAsistenti(null);
  }
  function zgjidhSherbimin(id: string) {
    setSherbimiId(id);
    pastroOren();
  }
  function zgjidhBerberin(id: string | null) {
    setBerberiId(id);
    pastroOren();
  }
  function zgjidhDiten(d: string) {
    setData(d);
    pastroOren();
  }

  function konfirmo() {
    if (!sherbimi || !ora || !lokali.data) return;
    rezervo.mutate(
      {
        lokaliId,
        sherbimiId: sherbimi.id,
        fillonMe: ora.fillon_me,
        berberiId,
        shenime: shenime.trim() || null,
      },
      {
        onSuccess: (id) => {
          const konfirmuar = lokali.data!.pranimi_automatik;
          prekja.sukses();
          setSuksesi({
            data,
            ora: ora.ora,
            konfirmuar,
            fillonMe: ora.fillon_me,
            kohezgjatjaMin: sherbimi.kohezgjatja_min,
          });
          // Termini është i rezervuar; fotoja e stilit ngarkohet pas tij dhe nuk e bllokon rezervimin.
          if (fotoStili && sesioni) {
            setFotoNgarkohet(true);
            bashkangjitFotonEStilit(id, sesioni.user.id, fotoStili)
              .catch(() => setGabimiFotos(true))
              .finally(() => setFotoNgarkohet(false));
          }
          planifikoKujtesat(
            {
              id,
              fillon_me: ora.fillon_me,
              ora_lokale: ora.ora,
              lokali_emri: lokali.data!.emri,
              sherbimi_emri: sherbimi.emri,
              statusi: konfirmuar ? "konfirmuar" : "ne_pritje",
              kohezgjatja_min: sherbimi.kohezgjatja_min,
            },
            t,
          );
        },
        // Ora u zu nga dikush tjetër: hiqet zgjedhja, oraret rifreskohen vetë.
        onError: () => pastroOren(),
      },
    );
  }

  if (!lokali.data || !sherbimet.data) {
    return (
      <>
        <Stack.Screen options={{ title: t("rezervimi.titulli") }} />
        <EkraniINgarkimit
          pyetjet={[lokali, sherbimet]}
          mungon={lokali.isSuccess && !lokali.data}
        />
      </>
    );
  }

  if (suksesi) {
    const l = lokali.data;
    const dataTekst = formatoDatenNeFjali(suksesi.data, t);
    return (
      <View style={[styles.container, styles.qendra, styles.suksesi]}>
        <Stack.Screen
          options={{
            title: "",
            headerBackVisible: false,
            gestureEnabled: false,
          }}
        />
        <View style={styles.suksesiQendra}>
          <Unaza />
          <Animated.View style={styles.suksesiRrethi}>
            <Ikona
              emri={ikonat.konfirmo}
              madhesia={46}
              ngjyra={ngjyrat.mbiAri}
            />
          </Animated.View>
        </View>
        <Animated.View style={styles.suksesiTeksti}>
          <Text style={styles.suksesiTitulli}>
            {t(suksesi.konfirmuar ? "rezervimi.suksesTitulli" : "rezervimi.suksesTitulliPritje")}
          </Text>
          <Text style={styles.suksesiPershkrimi}>
            {suksesi.konfirmuar
              ? t("rezervimi.suksesKonfirmuar", {
                  data: dataTekst,
                  ora: suksesi.ora,
                })
              : t("rezervimi.suksesPritje", {
                  data: dataTekst,
                  ora: suksesi.ora,
                })}
          </Text>
          <Animated.View style={styles.bileta}>
            <Image
              source={FOTO_E_LOKALIT}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <LinearGradient
              colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.85)"]}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.biletaOra}>{suksesi.ora}</Text>
            <Text style={styles.biletaData}>
              {formatoDaten(suksesi.data, t)}
            </Text>
            <Text style={styles.biletaLokali} numberOfLines={1}>
              {lokali.data.emri} ·{" "}
              {sherbimi ? emriNeGjuhe(sherbimi.emri, sherbimi.emri_en) : ""}
            </Text>
            <ShiritiIBerberit
              gjeresia={56}
              lartesia={6}
              style={styles.biletaShtylla}
            />
          </Animated.View>
          {fotoNgarkohet ? <ActivityIndicator color={ngjyrat.ari} /> : null}
          {gabimiFotos ? (
            <Text style={styles.suksesiGabim}>{t("stili.gabimNgarkimi")}</Text>
          ) : null}
        </Animated.View>
        <Animated.View style={styles.suksesiButonat}>
          <Butoni
            titulli={t("rezervimi.shikoTerminet")}
            ikona={ikonat.kalendar}
            onPress={() => {
              router.dismissAll();
              router.navigate("/terminet-e-mia");
            }}
          />
          <Butoni
            titulli={t("terminetEMia.shtoNeKalendar")}
            ikona={ikonat.kalendar}
            varianti="dytesor"
            onPress={() => {
              const fillon = new Date(suksesi.fillonMe);
              void shtoNeKalendar({
                titulli: `${sherbimi ? emriNeGjuhe(sherbimi.emri, sherbimi.emri_en) : ""} · ${l.emri}`,
                fillon,
                mbaron: new Date(
                  fillon.getTime() + suksesi.kohezgjatjaMin * 60_000,
                ),
                vendi: `${l.emri}, ${adresaNeGjuhe(l.adresa, l.qyteti)}`,
              });
            }}
          />
          <Butoni
            titulli={t("rezervimi.kthehu")}
            varianti="dytesor"
            onPress={() => router.back()}
          />
        </Animated.View>
      </View>
    );
  }

  const afati = afatiIAnulimit(lokali.data);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen options={{ title: lokali.data.emri }} />
      <ScrollView
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={styles.permbajtja}
        keyboardShouldPersistTaps="handled"
      >
        <KokaERezervimit
          emri={lokali.data.emri}
          adresa={adresaNeGjuhe(lokali.data.adresa, lokali.data.qyteti)}
          hapi={!sherbimi ? 0 : !ora ? 1 : 2}
        />
        <Text style={styles.seksioni}>{t("rezervimi.sherbimi")}</Text>
        <View style={styles.grupi}>
          {sherbimetAktive.map((s, i) => {
            const aktiv = s.id === sherbimiId;
            return (
              <Animated.View key={s.id}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: aktiv }}
                  onPress={() => zgjidhSherbimin(s.id)}
                  style={[
                    styles.sherbimi,
                    i > 0 && styles.meKufi,
                    aktiv && styles.sherbimiAktiv,
                  ]}
                >
                  <View style={[styles.radio, aktiv && styles.radioAktiv]}>
                    {aktiv && <View style={styles.radioPika} />}
                  </View>
                  <View style={styles.sherbimiTeksti}>
                    <Text style={styles.sherbimiEmri}>
                      {emriNeGjuhe(s.emri, s.emri_en)}
                    </Text>
                    <Text style={styles.sherbimiKoha}>
                      {formatoKohezgjatjen(s.kohezgjatja_min)}
                    </Text>
                  </View>
                  <Text style={styles.sherbimiCmimi}>
                    {formatoCmiminESherbimit(s)}
                  </Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {sherbimi && (
          <Animated.View>
            <Text style={styles.seksioni}>{t("rezervimi.berberi")}</Text>
            <ScrollView
              bounces={false}
              overScrollMode="never"
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.berberetScroll}
              contentContainerStyle={styles.berberet}
            >
              <Berberi
                emri={t("rezervimi.kushdo")}
                nentitulli={t("rezervimi.kushdoTeksti")}
                aktiv={berberiId === null}
                onPress={() => zgjidhBerberin(null)}
                kushdo
              />
              {berberet.map((b) => (
                <Berberi
                  key={b.profili_id}
                  emri={b.emri.split(" ")[0] || "—"}
                  aktiv={berberiId === b.profili_id}
                  onPress={() => zgjidhBerberin(b.profili_id)}
                />
              ))}
            </ScrollView>

            <Text style={styles.seksioni}>{t("rezervimi.dita")}</Text>
            <ZgjedhesiIDites
              ditet={ditet}
              zgjedhur={data}
              onZgjidh={zgjidhDiten}
            />

            <Text style={styles.seksioni}>{t("rezervimi.ora")}</Text>
            <RrjetaEOrareve
              pyetja={oraret}
              zgjedhur={ora?.fillon_me ?? null}
              onZgjidh={setOra}
            />

            {oraret.data?.length === 0 && !oraret.isFetching && (
              <ListaEPritjes
                lokaliId={lokaliId}
                sherbimiId={sherbimi.id}
                data={data}
                berberiId={berberiId}
              />
            )}

            <View style={styles.stili}>
              <Text style={styles.stiliTitulli}>{t("stili.titulli")}</Text>
              <Text style={styles.stiliTeksti}>{t("stili.teksti")}</Text>
              {fotoStili ? (
                <View style={styles.stiliParapamja}>
                  <Image
                    source={{ uri: fotoStili.uri }}
                    style={styles.stiliFoto}
                    contentFit="cover"
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setFotoStili(null)}
                    style={({ pressed }) => [
                      styles.stiliHiq,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Ikona
                      emri={ikonat.mbyll}
                      madhesia={14}
                      ngjyra={ngjyrat.rrezik}
                    />
                    <Text style={styles.stiliHiqTeksti}>{t("stili.hiq")}</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.stiliButonat}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => merrFotonEStilit("kamera")}
                    style={({ pressed }) => [
                      styles.stiliButoni,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Ikona
                      emri={ikonat.kamera}
                      madhesia={18}
                      ngjyra={ngjyrat.ari}
                    />
                    <Text style={styles.stiliButoniTeksti}>
                      {t("stili.bejFoto")}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => merrFotonEStilit("galeria")}
                    style={({ pressed }) => [
                      styles.stiliButoni,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Ikona
                      emri={ikonat.foto}
                      madhesia={18}
                      ngjyra={ngjyrat.ari}
                    />
                    <Text style={styles.stiliButoniTeksti}>
                      {t("stili.ngaGaleria")}
                    </Text>
                  </Pressable>
                </View>
              )}
              {paLejeKamere ? (
                <Text style={styles.suksesiGabim}>
                  {t("portofoli.paLejeKamere")}
                </Text>
              ) : null}
            </View>

            <View style={styles.shenime}>
              <FushaTekstit
                etiketa={t("rezervimi.shenime")}
                value={shenime}
                onChangeText={setShenime}
                placeholder={t("rezervimi.shenimeShembull")}
                maxLength={500}
              />
            </View>

            <Text style={styles.info}>
              {afati > 0
                ? t("rezervimi.anulimiInfo", { afati: formatoAfatin(afati, t) })
                : t("rezervimi.anulimiKurdo")}{" "}
              {t("rezervimi.paguanNeLokal")}
            </Text>
          </Animated.View>
        )}

        {rezervo.isError && (
          <View style={styles.gabimi}>
            <GabimiIFormes
              mesazhi={mesazhiIGabimitTeRezervimit(rezervo.error, t)}
            />
          </View>
        )}
      </ScrollView>

      <Animated.View
        style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.md }]}
      >
        <View style={styles.fundiTeksti}>
          <Text style={styles.fundiEtiketa}>
            {cmimi.data?.promocioni_titulli
              ? `${t("rezervimi.totali")} · ${t("promocionet.etiketa", { perqindja: cmimi.data.perqindja })}`
              : t("rezervimi.totali")}
          </Text>
          <View style={styles.fundiCmimet}>
            {cmimi.data && cmimi.data.zbritja_centa > 0 && (
              <Text style={styles.fundiCmimiIVjeter}>
                {formatoCmimin(cmimi.data.cmimi_baze_centa)}
              </Text>
            )}
            {(() => {
              const teksti = cmimi.data
                ? formatoCmimin(cmimi.data.cmimi_centa)
                : sherbimi
                  ? formatoCmimin(sherbimi.cmimi_centa)
                  : "—";
              return (
                <Animated.Text key={teksti} style={styles.fundiCmimi}>
                  {teksti}
                </Animated.Text>
              );
            })()}
          </View>
          {ora ? (
            <Text style={styles.fundiKoha}>
              {formatoDaten(data, t)} · {ora.ora}
            </Text>
          ) : null}
        </View>
        <Butoni
          titulli={ora ? t("rezervimi.konfirmo") : t("rezervimi.zgjidhOren")}
          joAktiv={!ora || !sherbimi}
          ngarkohet={rezervo.isPending}
          onPress={konfirmo}
          style={styles.butoni}
        />
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// Unazë e palëvizshme rreth shenjës së suksesit.
function Unaza() {
  const { ngjyrat } = useTema();
  return (
    <View
      pointerEvents="none"
      style={[unaza.rrethi, { borderColor: ngjyrat.ari, opacity: 0.35 }]}
    />
  );
}

const unaza = StyleSheet.create({
  rrethi: {
    position: "absolute",
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
  },
});

type ListaEPritjesProps = {
  lokaliId: string;
  sherbimiId: string;
  data: string;
  berberiId: string | null;
};

// Kur dita është e plotë, klienti hyn në listën e pritjes dhe njoftohet kur lirohet një orë.
function ListaEPritjes({
  lokaliId,
  sherbimiId,
  data,
  berberiId,
}: ListaEPritjesProps) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const lista = useListaImeEPritjes();
  const shto = useShtoNeListenEPritjes();
  const neListe = lista.data?.some(
    (h) =>
      h.lokali_id === lokaliId &&
      h.sherbimi_id === sherbimiId &&
      h.data === data,
  );

  return (
    <View style={styles.pritja}>
      <View style={styles.pritjaKoka}>
        <Ikona emri={ikonat.zile} madhesia={18} ngjyra={ngjyrat.ari} />
        <Text style={styles.pritjaTitulli}>
          {neListe ? t("listaEPritjes.neListe") : t("listaEPritjes.meNjofto")}
        </Text>
      </View>
      <Text style={styles.pritjaTeksti}>
        {t("listaEPritjes.meNjoftoTeksti")}
      </Text>
      {!neListe && (
        <Butoni
          titulli={t("listaEPritjes.meNjofto")}
          varianti="dytesor"
          ikona={ikonat.zile}
          ngarkohet={shto.isPending}
          onPress={() => shto.mutate({ lokaliId, sherbimiId, data, berberiId })}
        />
      )}
      {shto.isError && (
        <GabimiIFormes mesazhi={mesazhiIGabimitTeRezervimit(shto.error, t)} />
      )}
    </View>
  );
}

type BerberiProps = {
  emri: string;
  nentitulli?: string;
  aktiv: boolean;
  kushdo?: boolean;
  onPress: () => void;
};

function Berberi({
  emri,
  nentitulli,
  aktiv,
  kushdo = false,
  onPress,
}: BerberiProps) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: aktiv }}
      onPress={onPress}
      style={[styles.berberi, aktiv && styles.berberiAktiv]}
    >
      {kushdo ? (
        <View style={styles.kushdoIkona}>
          <Ikona emri={ikonat.klientet} madhesia={22} ngjyra={ngjyrat.ari} />
        </View>
      ) : (
        <Avatar emri={emri} madhesia={48} />
      )}
      <Text style={styles.berberiEmri} numberOfLines={1}>
        {emri}
      </Text>
      {nentitulli ? (
        <Text style={styles.berberiNentitulli} numberOfLines={1}>
          {nentitulli}
        </Text>
      ) : null}
    </Pressable>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    qendra: {
      alignItems: "center",
      justifyContent: "center",
    },
    permbajtja: {
      padding: hapesira.xl,
      paddingBottom: hapesira.xxl,
    },
    seksioni: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: hapesira.lg,
      marginBottom: hapesira.md,
    },
    grupi: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      overflow: "hidden",
    },
    meKufi: {
      borderTopWidth: 1,
      borderTopColor: ngjyrat.kufiri,
    },
    sherbimi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      padding: hapesira.lg,
    },
    sherbimiAktiv: {
      backgroundColor: ngjyrat.ariIErret,
    },
    radio: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: ngjyrat.tekstiZbehte,
      alignItems: "center",
      justifyContent: "center",
    },
    radioAktiv: {
      borderColor: ngjyrat.ari,
    },
    radioPika: {
      width: 11,
      height: 11,
      borderRadius: 6,
      backgroundColor: ngjyrat.ari,
    },
    sherbimiTeksti: {
      flex: 1,
      gap: 2,
    },
    sherbimiEmri: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "700",
    },
    sherbimiKoha: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
    },
    sherbimiCmimi: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "800",
    },
    berberetScroll: {
      marginHorizontal: -hapesira.xl,
    },
    berberet: {
      paddingHorizontal: hapesira.xl,
      gap: hapesira.sm,
    },
    berberi: {
      width: 96,
      alignItems: "center",
      gap: 6,
      paddingVertical: hapesira.md,
      paddingHorizontal: hapesira.sm,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja,
    },
    berberiAktiv: {
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ariIErret,
    },
    kushdoIkona: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    berberiEmri: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "700",
    },
    berberiNentitulli: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      marginTop: -4,
    },
    shenime: {
      marginTop: hapesira.xl,
    },
    info: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
      lineHeight: 19,
    },
    gabimi: {
      marginTop: hapesira.lg,
    },
    fundi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderTopWidth: 1,
      borderTopColor: ngjyrat.kufiri,
    },
    fundiTeksti: {
      flex: 1,
    },
    fundiEtiketa: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      fontWeight: "600",
    },
    fundiCmimi: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
    },
    stili: {
      marginTop: hapesira.lg,
      gap: hapesira.sm,
    },
    stiliTitulli: {
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "800",
    },
    stiliTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
    },
    stiliButonat: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    stiliButoni: {
      flex: 1,
      height: 64,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
    },
    stiliButoniTeksti: {
      color: ngjyrat.teksti,
      fontSize: 13,
      fontWeight: "700",
    },
    stiliParapamja: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    stiliFoto: {
      width: 84,
      height: 112,
      borderRadius: rrezja.md,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    stiliHiq: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: hapesira.md,
      height: 36,
      borderRadius: rrezja.plote,
      backgroundColor: ngjyrat.rrezikSfond,
    },
    stiliHiqTeksti: {
      color: ngjyrat.rrezik,
      fontSize: 13,
      fontWeight: "700",
    },
    suksesiGabim: {
      color: ngjyrat.rrezik,
      fontSize: 13,
      textAlign: "center",
    },
    fundiCmimet: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 6,
    },
    fundiCmimiIVjeter: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 14,
      textDecorationLine: "line-through",
    },
    pritja: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.ari,
      padding: hapesira.lg,
      gap: hapesira.sm,
      marginTop: hapesira.md,
    },
    pritjaKoka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
    },
    pritjaTitulli: {
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "800",
    },
    pritjaTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
      marginBottom: hapesira.sm,
    },
    fundiKoha: {
      color: ngjyrat.ari,
      fontSize: 13,
      fontWeight: "700",
    },
    butoni: {
      minWidth: 170,
    },
    suksesi: {
      paddingHorizontal: hapesira.xxl,
    },
    suksesiQendra: {
      alignItems: "center",
      justifyContent: "center",
      marginBottom: hapesira.xl,
    },
    suksesiRrethi: {
      width: 104,
      height: 104,
      borderRadius: 52,
      backgroundColor: ngjyrat.ari,
      alignItems: "center",
      justifyContent: "center",
    },
    bileta: {
      alignSelf: "stretch",
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      overflow: "hidden",
      padding: hapesira.lg,
      paddingTop: hapesira.xxl * 2,
      marginTop: hapesira.lg,
      backgroundColor: "#0A0A0A",
    },
    biletaOra: {
      ...shkronjat.titull,
      color: "#FFFFFF",
      fontSize: 44,
      lineHeight: 48,
      letterSpacing: -1.4,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    biletaData: {
      ...shkronjat.etiketeBold,
      color: "#FFFFFF",
      fontSize: 17,
    },
    biletaLokali: {
      color: "rgba(255,255,255,0.78)",
      fontSize: 15,
      marginTop: 2,
    },
    biletaShtylla: {
      marginTop: hapesira.md,
    },
    suksesiTeksti: {
      alignItems: "center",
      gap: hapesira.sm,
    },
    suksesiTitulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 28,
      letterSpacing: -0.5,
      textAlign: "center",
    },
    suksesiPershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
      lineHeight: 23,
      textAlign: "center",
    },
    suksesiLokali: {
      color: ngjyrat.ari,
      fontSize: 14,
      fontWeight: "700",
      textAlign: "center",
    },
    suksesiButonat: {
      alignSelf: "stretch",
      gap: hapesira.md,
      marginTop: hapesira.xxl,
    },
  });
