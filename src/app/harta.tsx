import { useKeepAwake } from "expo-keep-awake";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, Polyline } from "../components/HartaBaze";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokali } from "../api/lokalet";
import {
  useRruga,
  type HapiIRruges,
  type MenyraEUdhetimit,
} from "../api/udhezimet";
import Butoni from "../components/Butoni";
import Ikona, { ikonat, type EmriIkones } from "../components/Ikona";
import SiperfaqjaNotuese from "../components/SiperfaqjaNotuese";
import { useStilet, useTema } from "../context/TemaContext";
import { useVendndodhjaIme } from "../hooks/useVendndodhjaIme";
import { formatoDistancen, formatoKohezgjatjen } from "../lib/formatimi";
import {
  pergatitRrugen,
  PRAGU_I_DEVIJIMIT_M,
  progresi,
  rrumbullakoPerNavigim,
} from "../lib/navigimi";
import { prekja } from "../lib/prekja";
import { STUDIO_ID } from "../lib/studio";
import type { Koordinata } from "../lib/tipet";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";

const ZMADHIMI = { latitudeDelta: 0.006, longitudeDelta: 0.006 };
// Rruga rillogaritet më shpesh se kaq vetëm nëse klienti del sërish nga rruga.
const PUSHIMI_I_RILLOGARITJES_MS = 10_000;

// Përkthyesi i thjeshtuar për funksionet ndihmëse jashtë komponentit.
type Perkthyesi = (
  celesi: string,
  opsionet?: Record<string, string | number>,
) => string;

// Harta e Studios, e gjitha brenda aplikacionit dhe pa panel poshtë:
//  * pamja: harta e plotë (satelit) me gjilpërën e Studios dhe rrugën nga klienti; sipër shiriti me
//    emrin dhe butoni "Nis", poshtë tij koha dhe distanca e rrugës më të shkurtër me makinë dhe në këmbë;
//  * navigimi: harta ndjek klientin, baneri me kthesën e radhës, zëri, rillogaritja kur del nga rruga
//    dhe mbërritja te Studio.
export default function Harta() {
  const { t, i18n } = useTranslation();
  const perkthe = t as unknown as Perkthyesi;
  const { ngjyrat, eshteErret } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const harta = useRef<MapView>(null);
  const studio = useLokali(STUDIO_ID).data ?? null;

  const [neNavigim, setNeNavigim] = useState(false);
  const { pika, kursi, kaLeje, ePerafert, kerkoLeje, saktesoje } =
    useVendndodhjaIme(neNavigim);
  const [menyra, setMenyra] = useState<MenyraEUdhetimit>("makine");
  // Harta hapet gjithmonë në satelit (me emrat e rrugëve); butoni i shtresave kalon te harta e zakonshme.
  const [satelit, setSatelit] = useState(true);
  // Ora për "mbërrin në" gjatë navigimit, e rifreskuar çdo 30 sekonda.
  const [oraENavigimit, setOraENavigimit] = useState(() => Date.now());

  // Gjatë navigimit rruga niset nga pika e nisjes (ose e rillogaritjes), jo nga çdo lëvizje.
  const [nisja, setNisja] = useState<Koordinata | null>(null);
  const kohaERillogaritjes = useRef(0);
  const [ndiq, setNdiq] = useState(true);
  const [zeri, setZeri] = useState(true);
  const [kaZe, setKaZe] = useState(false);

  const deri = studio ? { lat: studio.lat, lng: studio.lng } : null;
  const origjina = neNavigim ? nisja : kaLeje ? pika : null;
  // Të dyja llogariten që klienti t'i krahasojë; gjatë navigimit vetëm ajo e zgjedhura.
  const rrugaMakine = useRruga(
    neNavigim && menyra !== "makine" ? null : origjina,
    deri,
    "makine",
  );
  const rrugaKembe = useRruga(
    neNavigim && menyra !== "kembe" ? null : origjina,
    deri,
    "kembe",
  );
  const rruga = menyra === "makine" ? rrugaMakine : rrugaKembe;
  const rrugaNeHarte = origjina ? rruga.data : undefined;

  // Progresi i navigimit: hapi i radhës, sa mbetet, a ka dalë nga rruga, a ka arritur.
  const ePergatitur = useMemo(
    () =>
      neNavigim && rruga.data
        ? pergatitRrugen(
            rruga.data.koordinatat,
            rruga.data.hapat.map((h) => h.vendi),
          )
        : null,
    [neNavigim, rruga.data],
  );
  const pikaIme = { latitude: pika.lat, longitude: pika.lng };
  const pikaEStudios = studio
    ? { latitude: studio.lat, longitude: studio.lng }
    : null;
  const prog =
    ePergatitur && pikaEStudios
      ? progresi(ePergatitur, pikaIme, pikaEStudios)
      : null;
  const hapiIRadhes =
    prog && rruga.data ? rruga.data.hapat[prog.hapi] : undefined;
  const hapiPastaj =
    prog && rruga.data ? rruga.data.hapat[prog.hapi + 1] : undefined;
  const iArritur = prog?.iArritur ?? false;
  const jashteRruges =
    neNavigim && !iArritur && (prog?.devijimi_m ?? 0) > PRAGU_I_DEVIJIMIT_M;

  // Rillogaritja: kur klienti del nga rruga, rruga e re niset nga aty ku është.
  useEffect(() => {
    if (!jashteRruges || rruga.isFetching) return;
    if (Date.now() - kohaERillogaritjes.current < PUSHIMI_I_RILLOGARITJES_MS)
      return;
    kohaERillogaritjes.current = Date.now();
    setNisja(pika);
  }, [jashteRruges, rruga.isFetching, pika]);

  useEffect(() => {
    if (!neNavigim) return;
    const k = setInterval(() => setOraENavigimit(Date.now()), 30_000);
    return () => clearInterval(k);
  }, [neNavigim]);

  // Zëri: vetëm kur telefoni ka zë për gjuhën e aplikacionit.
  const gjuha = i18n.language.startsWith("en") ? "en" : "sq";
  useEffect(() => {
    let aktiv = true;
    Speech.getAvailableVoicesAsync()
      .then(
        (z) =>
          aktiv &&
          setKaZe(z.some((v) => v.language.toLowerCase().startsWith(gjuha))),
      )
      .catch(() => aktiv && setKaZe(false));
    return () => {
      aktiv = false;
    };
  }, [gjuha]);
  const flet = neNavigim && zeri && kaZe;

  // Njoftimet me zë: kur vjen një hap i ri ("Pas 300 m, kthehu djathtas...") dhe pak para kthesës.
  const thenaPerHapin = useRef<string | null>(null);
  const thenaAfer = useRef<string | null>(null);
  const thenaMberritja = useRef(false);
  useEffect(() => {
    if (!flet || !hapiIRadhes || !prog) return;
    const gjuhaEZerit = gjuha === "en" ? "en-US" : "sq-AL";
    if (iArritur) {
      if (!thenaMberritja.current) {
        thenaMberritja.current = true;
        Speech.speak(t("harta.keArritur"), { language: gjuhaEZerit });
      }
      return;
    }
    const celesi = `${prog.hapi}-${hapiIRadhes.vendi.latitude}`;
    const udhezimi = tekstiIHapit(hapiIRadhes, perkthe);
    if (thenaPerHapin.current !== celesi) {
      thenaPerHapin.current = celesi;
      const teksti =
        prog.deriHapit_m > 60
          ? `${t("harta.pasDistances", { distanca: formatoDistancen(rrumbullakoPerNavigim(prog.deriHapit_m)) })}, ${udhezimi.charAt(0).toLowerCase()}${udhezimi.slice(1)}`
          : udhezimi;
      Speech.speak(teksti, { language: gjuhaEZerit });
    } else if (prog.deriHapit_m < 40 && thenaAfer.current !== celesi) {
      thenaAfer.current = celesi;
      Speech.speak(udhezimi, { language: gjuhaEZerit });
    }
  }, [flet, hapiIRadhes, prog, iArritur, gjuha, t, perkthe]);

  // Kamera: Studio në fillim, e gjithë rruga kur vjen ose ndryshon mënyra; te navigimi ndjek klientin.
  // Pas kësaj harta mbetet aty ku e lë klienti.
  const kamera = useRef<string | null>(null);
  const drejtimiIFundit = useRef(0);
  useEffect(() => {
    if (!studio) return;
    if (neNavigim) {
      if (!ndiq) return;
      if (kursi != null) drejtimiIFundit.current = kursi;
      kamera.current = "navigim";
      harta.current?.animateCamera(
        {
          center: { latitude: pika.lat, longitude: pika.lng },
          heading: drejtimiIFundit.current,
          pitch: 55,
          altitude: 450,
          zoom: 17.5,
        },
        { duration: 700 },
      );
      return;
    }
    const celesi = rrugaNeHarte ? `rruga-${menyra}` : "studio";
    if (kamera.current === celesi) return;
    kamera.current = celesi;
    const k = setTimeout(() => {
      if (rrugaNeHarte) {
        harta.current?.fitToCoordinates(
          [
            ...rrugaNeHarte.koordinatat,
            { latitude: studio.lat, longitude: studio.lng },
          ],
          {
            edgePadding: {
              top: insets.top + 170,
              right: 70,
              bottom: insets.bottom + 60,
              left: 50,
            },
            animated: true,
          },
        );
      } else {
        harta.current?.animateCamera(
          {
            center: { latitude: studio.lat, longitude: studio.lng },
            heading: 0,
            pitch: 0,
            altitude: 900,
            zoom: 16.5,
          },
          { duration: 400 },
        );
      }
    }, 60);
    return () => clearTimeout(k);
  }, [
    neNavigim,
    ndiq,
    pika,
    kursi,
    rrugaNeHarte,
    studio,
    menyra,
    insets.top,
    insets.bottom,
  ]);

  function shfaqGjitheRrugen() {
    if (!rruga.data || !studio) return;
    prekja.lehte();
    setNdiq(false);
    harta.current?.fitToCoordinates(
      [
        ...rruga.data.koordinatat,
        { latitude: studio.lat, longitude: studio.lng },
      ],
      {
        edgePadding: {
          top: insets.top + 190,
          right: 50,
          bottom: 170,
          left: 50,
        },
        animated: true,
      },
    );
  }

  // "Vendndodhja ime", si te Google Maps: harta shkon te klienti. Pa leje, kërkohet leja (ose hapen
  // Cilësimet kur është refuzuar më parë) dhe pastaj harta shkon aty.
  async function qendrozo() {
    prekja.lehte();
    if (neNavigim) {
      kamera.current = null;
      setNdiq(true);
      return;
    }
    const ku = kaLeje ? pika : await kerkoLeje();
    if (!ku) return;
    harta.current?.animateCamera(
      {
        center: { latitude: ku.lat, longitude: ku.lng },
        heading: 0,
        pitch: 0,
        altitude: 800,
        zoom: 17,
      },
      { duration: 400 },
    );
  }

  async function nisNavigimin() {
    prekja.mesatare();
    const ku = kaLeje ? pika : await kerkoLeje();
    if (!ku) return;
    thenaPerHapin.current = null;
    thenaAfer.current = null;
    thenaMberritja.current = false;
    kohaERillogaritjes.current = Date.now();
    setNisja(ku);
    setNdiq(true);
    setOraENavigimit(Date.now());
    setNeNavigim(true);
  }

  function perfundoNavigimin() {
    prekja.lehte();
    void Speech.stop();
    kamera.current = null;
    setNeNavigim(false);
  }

  // Zëri ndalet kur mbyllet ekrani.
  useEffect(() => () => void Speech.stop(), []);

  if (!studio) {
    return (
      <View style={[styles.container, styles.qendra]}>
        <ActivityIndicator color={ngjyrat.ari} />
      </View>
    );
  }

  // Koha që mbetet gjatë navigimit, me shpejtësinë mesatare të rrugës.
  const mbeturS =
    prog && rruga.data && rruga.data.distanca_m > 0
      ? (prog.mbetur_m * rruga.data.kohezgjatja_s) / rruga.data.distanca_m
      : null;

  return (
    <View style={styles.container}>
      {neNavigim ? <MbajeEkraninNdezur /> : null}
      <MapView
        ref={harta}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: studio.lat,
          longitude: studio.lng,
          ...ZMADHIMI,
        }}
        mapType={satelit ? "hybrid" : "standard"}
        userInterfaceStyle={eshteErret ? "dark" : "light"}
        showsUserLocation={kaLeje === true}
        showsMyLocationButton={false}
        showsCompass={false}
        showsBuildings
        pitchEnabled
        tintColor={ngjyrat.ari}
        mapPadding={{
          top: insets.top + 64,
          right: 0,
          bottom: neNavigim ? 120 : insets.bottom,
          left: 0,
        }}
        onRegionChangeComplete={(_, detajet) => {
          if (neNavigim && detajet?.isGesture) setNdiq(false);
        }}
      >
        {rrugaNeHarte ? (
          <>
            {/* Kontur i bardhë poshtë vijës së artë, si rruga te Google Maps. */}
            <Polyline
              coordinates={rrugaNeHarte.koordinatat}
              strokeColor="#FFFFFF"
              strokeWidth={neNavigim ? 14 : 10}
              lineCap="round"
              lineJoin="round"
            />
            <Polyline
              coordinates={rrugaNeHarte.koordinatat}
              strokeColor={ngjyrat.ari}
              strokeWidth={neNavigim ? 9 : 6}
              lineCap="round"
              lineJoin="round"
              lineDashPattern={menyra === "kembe" ? [2, 10] : undefined}
            />
            {rrugaNeHarte.koordinatat.length > 0 ? (
              <Polyline
                coordinates={[
                  rrugaNeHarte.koordinatat[rrugaNeHarte.koordinatat.length - 1],
                  { latitude: studio.lat, longitude: studio.lng },
                ]}
                strokeColor={ngjyrat.ari}
                strokeWidth={4}
                lineCap="round"
                lineDashPattern={[2, 8]}
              />
            ) : null}
          </>
        ) : null}
        <Marker
          coordinate={{ latitude: studio.lat, longitude: studio.lng }}
          anchor={{ x: 0.5, y: 1 }}
          tracksViewChanges={false}
        >
          <View style={styles.shenjuesi}>
            <View style={styles.gjilpera}>
              <Ikona emri={ikonat.gershere} madhesia={18} ngjyra="#FFFFFF" />
            </View>
            <View style={styles.maja} />
          </View>
        </Marker>
      </MapView>

      {neNavigim ? (
        <>
          {/* Baneri sipër: kthesa e radhës, si te navigimi i Google Maps. */}
          <View style={[styles.baneri, { top: insets.top + hapesira.sm }]}>
            {iArritur ? (
              <View style={styles.baneriKryesor}>
                <View style={styles.baneriIkona}>
                  <Ikona
                    emri={ikonat.flamuri}
                    madhesia={30}
                    ngjyra={ngjyrat.mbiAri}
                  />
                </View>
                <View style={styles.baneriTeksti}>
                  <Text style={styles.baneriUdhezimi}>
                    {t("harta.keArritur")}
                  </Text>
                  <Text style={styles.baneriNen}>
                    {t("harta.keArriturTeksti")}
                  </Text>
                </View>
              </View>
            ) : jashteRruges || !hapiIRadhes || !prog ? (
              <View style={styles.baneriKryesor}>
                <ActivityIndicator color={ngjyrat.mbiAri} />
                <Text style={styles.baneriUdhezimi}>
                  {t("harta.rillogaritet")}
                </Text>
              </View>
            ) : (
              <>
                <View
                  style={styles.baneriKryesor}
                  accessibilityLiveRegion="polite"
                >
                  <View style={styles.baneriIkona}>
                    <Ikona
                      emri={ikonaEHapit(hapiIRadhes)}
                      madhesia={34}
                      ngjyra={ngjyrat.mbiAri}
                    />
                  </View>
                  <View style={styles.baneriTeksti}>
                    <Text style={styles.baneriDistanca}>
                      {formatoDistancen(
                        rrumbullakoPerNavigim(prog.deriHapit_m),
                      )}
                    </Text>
                    <Text style={styles.baneriUdhezimi} numberOfLines={2}>
                      {tekstiIHapit(hapiIRadhes, perkthe)}
                    </Text>
                  </View>
                </View>
                {hapiPastaj ? (
                  <View style={styles.baneriPastaj}>
                    <Text style={styles.baneriPastajTeksti}>
                      {t("harta.pastaj")}
                    </Text>
                    <Ikona
                      emri={ikonaEHapit(hapiPastaj)}
                      madhesia={16}
                      ngjyra={ngjyrat.mbiAri}
                    />
                  </View>
                ) : null}
              </>
            )}
          </View>

          <View style={[styles.anash, { top: insets.top + 170 }]}>
            {kaZe ? (
              <ButoniIHartes
                ikona={zeri ? ikonat.zeri : ikonat.paZe}
                etiketa={zeri ? t("harta.ndalZerin") : t("harta.ndizZerin")}
                onPress={() => {
                  prekja.zgjedhje();
                  if (zeri) void Speech.stop();
                  setZeri((z) => !z);
                }}
              />
            ) : null}
            <ButoniIHartes
              ikona={ikonat.pamjaEPlote}
              etiketa={t("harta.gjitheRruga")}
              onPress={shfaqGjitheRrugen}
            />
            {!ndiq ? (
              <ButoniIHartes
                ikona={ikonat.nisja}
                etiketa={t("harta.ndiqMua")}
                onPress={() => void qendrozo()}
                theksuar
              />
            ) : null}
          </View>

          {/* Shiriti poshtë: koha, distanca dhe ora e mbërritjes; Përfundo. */}
          <View
            style={[
              styles.navigimiPoshte,
              { paddingBottom: insets.bottom + hapesira.md },
            ]}
          >
            {iArritur ? (
              <Butoni
                titulli={t("harta.perfundo")}
                ikona={ikonat.konfirmo}
                onPress={perfundoNavigimin}
              />
            ) : (
              <View style={styles.navigimiRreshti}>
                <View style={styles.navigimiKoha}>
                  {mbeturS != null && prog ? (
                    <>
                      <Text style={styles.koha}>
                        {formatoKohezgjatjen(
                          Math.max(1, Math.round(mbeturS / 60)),
                        )}
                      </Text>
                      <Text style={styles.zbehte}>
                        {formatoDistancen(prog.mbetur_m)} ·{" "}
                        {oraEMberritjes(oraENavigimit, mbeturS)}
                      </Text>
                    </>
                  ) : (
                    <ActivityIndicator
                      color={ngjyrat.ari}
                      style={styles.ngarkimi}
                    />
                  )}
                </View>
                <Butoni
                  titulli={t("harta.perfundo")}
                  ikona={ikonat.mbyll}
                  varianti="rrezik"
                  onPress={perfundoNavigimin}
                  style={styles.perfundo}
                />
              </View>
            )}
          </View>
        </>
      ) : (
        <>
          {/* Sipër: kthehu, emri me kohën dhe distancën, dhe "Nis". */}
          <View
            style={[styles.siper, { top: insets.top + hapesira.sm }]}
            pointerEvents="box-none"
          >
            <SiperfaqjaNotuese style={styles.fusha}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("harta.kthehu")}
                hitSlop={10}
                onPress={() =>
                  router.canGoBack()
                    ? router.back()
                    : router.navigate("/ballina")
                }
                style={styles.kthehu}
              >
                <Ikona
                  emri={ikonat.majtas}
                  madhesia={18}
                  ngjyra={ngjyrat.teksti}
                />
              </Pressable>
              <View style={styles.fushaTeksti}>
                <Text style={styles.emri} numberOfLines={1}>
                  {studio.emri}
                </Text>
                {kaLeje === false ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void kerkoLeje()}
                    hitSlop={6}
                  >
                    <Text style={styles.nentitulli} numberOfLines={1}>
                      {t("harta.lejoVendndodhjen")}
                    </Text>
                  </Pressable>
                ) : rruga.isError ? (
                  <Text style={styles.nentitulli} numberOfLines={1}>
                    {t("harta.gabimRruga")}
                  </Text>
                ) : rruga.data ? (
                  <Text style={styles.nentitulli} numberOfLines={1}>
                    {t("harta.meEShkurtra")}
                  </Text>
                ) : (kaLeje ?? true) ? (
                  <ActivityIndicator
                    color={ngjyrat.ari}
                    size="small"
                    style={styles.ngarkimi}
                  />
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => void nisNavigimin()}
                style={({ pressed }) => [
                  styles.nis,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ikona
                  emri={ikonat.nisja}
                  madhesia={14}
                  ngjyra={ngjyrat.mbiAri}
                />
                <Text style={styles.nisTeksti}>{t("harta.nis")}</Text>
              </Pressable>
            </SiperfaqjaNotuese>
          </View>

          {/* Rruga më e shkurtër me makinë dhe në këmbë; prekja e tregon në hartë. */}
          {kaLeje ? (
            <View
              style={[styles.menyrat, { top: insets.top + 84 }]}
              pointerEvents="box-none"
            >
              <View style={styles.menyratRreshti}>
                {(
                  [
                    ["makine", rrugaMakine, ikonat.makina],
                    ["kembe", rrugaKembe, ikonat.kembesor],
                  ] as const
                ).map(([m, r, ikona]) => {
                  const eZgjedhur = menyra === m;
                  const ngjyra = eZgjedhur ? ngjyrat.mbiAri : ngjyrat.teksti;
                  return (
                    <Pressable
                      key={m}
                      accessibilityRole="button"
                      accessibilityLabel={`${t(`harta.${m}`)}${r.data ? `, ${formatoKohezgjatjen(Math.max(1, Math.round(r.data.kohezgjatja_s / 60)))}, ${formatoDistancen(r.data.distanca_m)}` : ""}`}
                      accessibilityState={{ selected: eZgjedhur }}
                      onPress={() => {
                        prekja.zgjedhje();
                        setMenyra(m);
                      }}
                      style={styles.menyraPrekja}
                    >
                      <SiperfaqjaNotuese
                        style={[
                          styles.menyra,
                          eZgjedhur && { backgroundColor: ngjyrat.ari },
                        ]}
                      >
                        <Ikona emri={ikona} madhesia={18} ngjyra={ngjyra} />
                        {r.data ? (
                          <View>
                            <Text style={[styles.menyraKoha, { color: ngjyra }]}>
                              {formatoKohezgjatjen(
                                Math.max(
                                  1,
                                  Math.round(r.data.kohezgjatja_s / 60),
                                ),
                              )}
                            </Text>
                            <Text
                              style={[styles.menyraDistanca, { color: ngjyra }]}
                            >
                              {formatoDistancen(r.data.distanca_m)}
                            </Text>
                          </View>
                        ) : r.isError ? (
                          <Text style={[styles.menyraKoha, { color: ngjyra }]}>
                            —
                          </Text>
                        ) : (
                          <ActivityIndicator size="small" color={ngjyra} />
                        )}
                      </SiperfaqjaNotuese>
                    </Pressable>
                  );
                })}
              </View>
              {ePerafert ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void saktesoje()}
                >
                  <SiperfaqjaNotuese style={styles.ePerafert}>
                    <Text style={styles.ePerafertTeksti}>
                      {t("harta.ePerafert")}
                    </Text>
                  </SiperfaqjaNotuese>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={[styles.anash, { top: insets.top + 84 }]}>
            <ButoniIHartes
              ikona={ikonat.shtresat}
              etiketa={t("harta.llojiIHartes")}
              aktiv={satelit}
              onPress={() => {
                prekja.zgjedhje();
                setSatelit((s) => !s);
              }}
            />
            <ButoniIHartes
              ikona={ikonat.vendi}
              etiketa={t("harta.vendndodhjaIme")}
              onPress={() => void qendrozo()}
            />
          </View>

          {rrugaNeHarte ? (
            <Text
              style={[styles.atribuimi, { bottom: insets.bottom + 6 }]}
              pointerEvents="none"
            >
              {t("harta.atribuimiRruges")}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}

// Ekrani nuk fiket gjatë navigimit.
function MbajeEkraninNdezur() {
  useKeepAwake();
  return null;
}

function ButoniIHartes({
  ikona,
  etiketa,
  onPress,
  aktiv = false,
  theksuar = false,
}: {
  ikona: EmriIkones;
  etiketa: string;
  onPress: () => void;
  aktiv?: boolean;
  theksuar?: boolean;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiketa}
      accessibilityState={{ selected: aktiv }}
      onPress={onPress}
    >
      <SiperfaqjaNotuese
        style={[
          styles.butoniIRrumbullaket,
          theksuar && { backgroundColor: ngjyrat.ari },
        ]}
      >
        <Ikona
          emri={ikona}
          madhesia={18}
          ngjyra={
            theksuar ? ngjyrat.mbiAri : aktiv ? ngjyrat.ari : ngjyrat.teksti
          }
        />
      </SiperfaqjaNotuese>
    </Pressable>
  );
}

function oraEMberritjes(nisja: number, sekonda: number): string {
  const d = new Date(nisja + sekonda * 1000);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const DREJTIMET: Record<string, string> = {
  left: "uMajtas",
  right: "uDjathtas",
  "slight left": "uLehteMajtas",
  "slight right": "uLehteDjathtas",
  "sharp left": "uFortMajtas",
  "sharp right": "uFortDjathtas",
  straight: "uDrejt",
  uturn: "uKthehuPrapa",
};

const RRETHRROTULLIMET = [
  "roundabout",
  "rotary",
  "exit roundabout",
  "exit rotary",
];

function eshteRrethrrotullim(lloji: string): boolean {
  return RRETHRROTULLIMET.includes(lloji);
}

function tekstiIHapit(h: HapiIRruges, t: Perkthyesi): string {
  if (h.lloji === "arrive") return t("harta.uArrin");
  let baza: string;
  if (h.lloji === "depart") baza = t("harta.uNisu");
  else if (eshteRrethrrotullim(h.lloji))
    baza = h.dalja
      ? t("harta.uRrethrrotullim", { dalja: h.dalja })
      : t("harta.uRrethrrotullimPaDalje");
  else baza = t(`harta.${DREJTIMET[h.drejtimi ?? "straight"] ?? "uDrejt"}`);
  return h.rruga
    ? t("harta.uNeRruge", { udhezimi: baza, rruga: h.rruga })
    : baza;
}

function ikonaEHapit(h: HapiIRruges): EmriIkones {
  if (h.lloji === "arrive") return ikonat.flamuri;
  if (h.lloji === "depart") return ikonat.nisja;
  if (eshteRrethrrotullim(h.lloji)) return ikonat.rrethrrotullim;
  switch (h.drejtimi) {
    case "left":
    case "sharp left":
      return ikonat.kthesaMajtas;
    case "slight left":
      return ikonat.lehteMajtas;
    case "right":
    case "sharp right":
      return ikonat.kthesaDjathtas;
    case "slight right":
      return ikonat.lehteDjathtas;
    case "uturn":
      return ikonat.kthesaU;
    default:
      return ikonat.drejt;
  }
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
    shenjuesi: {
      alignItems: "center",
    },
    gjilpera: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 3,
      borderColor: "#FFFFFF",
      backgroundColor: ngjyrat.ari,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000",
      shadowOpacity: 0.3,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
      elevation: 4,
    },
    maja: {
      width: 0,
      height: 0,
      marginTop: -2,
      borderLeftWidth: 7,
      borderRightWidth: 7,
      borderTopWidth: 10,
      borderLeftColor: "transparent",
      borderRightColor: "transparent",
      borderTopColor: "#FFFFFF",
    },
    siper: {
      position: "absolute",
      left: hapesira.lg,
      right: hapesira.lg,
    },
    fusha: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      minHeight: 60,
      borderRadius: 30,
      paddingLeft: hapesira.sm,
      paddingRight: 8,
      paddingVertical: 8,
    },
    kthehu: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    fushaTeksti: {
      flex: 1,
      gap: 1,
    },
    emri: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    menyrat: {
      position: "absolute",
      left: hapesira.lg,
      // Vend për butonat e rrumbullakët djathtas.
      right: hapesira.lg + 46 + hapesira.sm,
      gap: hapesira.sm,
      alignItems: "flex-start",
    },
    menyratRreshti: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    menyraPrekja: {
      flexShrink: 1,
    },
    menyra: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      minHeight: 48,
      minWidth: 84,
      paddingHorizontal: hapesira.md,
      paddingVertical: 6,
      borderRadius: 24,
    },
    menyraKoha: {
      ...shkronjat.etiketeBold,
      fontSize: 15,
    },
    menyraDistanca: {
      fontSize: 12,
      fontWeight: "600",
    },
    ePerafert: {
      paddingHorizontal: hapesira.md,
      paddingVertical: 10,
      borderRadius: 18,
    },
    ePerafertTeksti: {
      color: ngjyrat.teksti,
      fontSize: 13,
      fontWeight: "600",
    },
    nentitulli: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      fontWeight: "600",
    },
    nis: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      height: 44,
      paddingHorizontal: hapesira.lg,
      borderRadius: 22,
      backgroundColor: ngjyrat.ari,
    },
    nisTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.mbiAri,
      fontSize: 15,
    },
    anash: {
      position: "absolute",
      right: hapesira.lg,
      gap: hapesira.sm,
    },
    butoniIRrumbullaket: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: "center",
      justifyContent: "center",
    },
    atribuimi: {
      position: "absolute",
      right: hapesira.md,
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "600",
      // Sfond i errët, që shkrimi të mos përzihet me emrat e vendeve në hartë.
      backgroundColor: "rgba(0,0,0,0.65)",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 9,
      overflow: "hidden",
    },
    baneri: {
      position: "absolute",
      left: hapesira.md,
      right: hapesira.md,
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.ari,
      overflow: "hidden",
      shadowColor: "#000",
      shadowOpacity: 0.25,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 8,
    },
    baneriKryesor: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      padding: hapesira.lg,
    },
    baneriIkona: {
      width: 48,
      alignItems: "center",
    },
    baneriTeksti: {
      flex: 1,
      gap: 2,
    },
    baneriDistanca: {
      ...shkronjat.titull,
      color: ngjyrat.mbiAri,
      fontSize: 28,
      fontWeight: "800",
      letterSpacing: -0.5,
    },
    baneriUdhezimi: {
      ...shkronjat.titullBold,
      flexShrink: 1,
      color: ngjyrat.mbiAri,
      fontSize: 18,
      lineHeight: 23,
    },
    baneriNen: {
      color: ngjyrat.mbiAri,
      fontSize: 15,
      opacity: 0.85,
    },
    baneriPastaj: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      paddingHorizontal: hapesira.lg,
      paddingVertical: hapesira.sm,
      backgroundColor: "rgba(0,0,0,0.16)",
    },
    baneriPastajTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.mbiAri,
      fontSize: 14,
    },
    navigimiPoshte: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingTop: hapesira.lg,
      paddingHorizontal: hapesira.xl,
      backgroundColor: ngjyrat.siperfaqja,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderCurve: "continuous",
      shadowColor: "#000",
      shadowOpacity: 0.14,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: -4 },
      elevation: 10,
    },
    navigimiRreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    navigimiKoha: {
      flex: 1,
    },
    perfundo: {
      minWidth: 130,
    },
    koha: {
      ...shkronjat.titull,
      color: ngjyrat.ari,
      fontSize: 28,
      letterSpacing: -0.4,
    },
    zbehte: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
    ngarkimi: {
      alignSelf: "flex-start",
    },
  });
