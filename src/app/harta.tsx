import { useKeepAwake } from "expo-keep-awake";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import * as WebBrowser from "expo-web-browser";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, {
  Marker,
  Polyline,
  type HartaBaze,
} from "../components/HartaBaze";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokali } from "../api/lokalet";
import { useTerminetEMia } from "../api/terminet";
import {
  useRruga,
  type MenyraEUdhetimit,
  type Rruga,
} from "../api/udhezimet";
import Butoni from "../components/Butoni";
import Ikona, { ikonat, type EmriIkones } from "../components/Ikona";
import PaneliIHartes from "../components/PaneliIHartes";
import SiperfaqjaNotuese from "../components/SiperfaqjaNotuese";
import { useStilet, useTema } from "../context/TemaContext";
import { useVendndodhjaIme } from "../hooks/useVendndodhjaIme";
import { oraEDates } from "../lib/datat";
import { formatoDistancen, formatoKohezgjatjen } from "../lib/formatimi";
import {
  distanca,
  drejtimiMes,
  duhetNisjeERe,
  kaDaleNgaRruga,
  pergatitRrugen,
  progresi,
  rrumbullakoPerNavigim,
  type PikaGPS,
} from "../lib/navigimi";
import {
  ikonaEHapit,
  tekstiIHapit,
  type Perkthyesi,
} from "../lib/hapatERruges";
import { nisjaPerTermin } from "../lib/nisjaPerTermin";
import { prekja } from "../lib/prekja";
import { STUDIO_ID } from "../lib/studio";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";

const ZMADHIMI = { latitudeDelta: 0.006, longitudeDelta: 0.006 };
// Rruga rillogaritet më shpesh se kaq vetëm nëse klienti del sërish nga rruga.
const PUSHIMI_I_RILLOGARITJES_MS = 10_000;
// Rruga është e kaltër, si te hartat që njohin të gjithë; e kuqja e markës mbetet për Studion.
const VIJA = {
  zgjedhur: "#4285F4",
  ana: "#0B57D0",
  tjeter: "#9DB2CE",
  anaTjeter: "#6F86A6",
  // Pjesa pa rrugë në hartë: nga klienti te rruga dhe nga rruga te dera e Studios.
  lidhja: "#7A8794",
};
const RAPORTO_GABIM = "https://www.openstreetmap.org/fixthemap";

// Harta e Studios, e gjitha brenda aplikacionit dhe pa panel poshtë:
//  * pamja: harta e plotë me gjilpërën e Studios dhe rrugën nga klienti; sipër shiriti me emrin dhe
//    butoni "Nis", poshtë tij koha dhe distanca me makinë, në këmbë dhe me biçikletë, dhe rrugët e
//    tjera kur ka; gjilpëra dhe "i" hapin panelin me të dhënat e Studios dhe hapat;
//  * navigimi: harta ndjek klientin, baneri me kthesën e radhës, zëri, rillogaritja kur del nga rruga
//    dhe mbërritja te Studio.
export default function Harta() {
  const { t, i18n } = useTranslation();
  const perkthe = t as unknown as Perkthyesi;
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const harta = useRef<HartaBaze>(null);
  const studio = useLokali(STUDIO_ID).data ?? null;

  const [neNavigim, setNeNavigim] = useState(false);
  const {
    pika,
    kursi,
    shpejtesia,
    kaLeje,
    problemi,
    ePerafert,
    gpsIDobet,
    kerkoLeje,
    saktesoje,
  } = useVendndodhjaIme(neNavigim);
  const [menyra, setMenyra] = useState<MenyraEUdhetimit>("makine");
  // Cila nga rrugët e gjetura është zgjedhur; e para është më e shkurtra.
  const [zgjedhja, setZgjedhja] = useState(0);
  // Harta e çelët ose e errët ndjek temën; butoni i shtresave kalon te sateliti.
  const [satelit, setSatelit] = useState(false);
  const [paneliHapur, setPaneliHapur] = useState(false);
  // Si e ka kthyer klienti hartën me gishta: busulla del vetëm kur veriu s'është lart.
  const [pamja, setPamja] = useState({ drejtimi: 0, pjerresia: 0 });
  // Ora për "mbërrin në" dhe "nisu deri në", e rifreskuar çdo 30 sekonda.
  const [oraENavigimit, setOraENavigimit] = useState(() => Date.now());

  // Rruga niset nga kjo pikë, jo nga çdo lëvizje. Para navigimit ndjek GPS-in kur ai saktësohet ose
  // kur klienti largohet; gjatë navigimit ndryshon vetëm te rillogaritja.
  const [nisja, setNisja] = useState<PikaGPS | null>(null);
  if (!neNavigim && kaLeje && duhetNisjeERe(nisja, pika)) {
    setNisja(pika);
    setZgjedhja(0);
  }
  const kohaERillogaritjes = useRef(0);
  const [ndiq, setNdiq] = useState(true);
  const [zeri, setZeri] = useState(true);
  const [kaZe, setKaZe] = useState(false);

  const deri = studio ? { lat: studio.lat, lng: studio.lng } : null;
  const origjina = neNavigim || kaLeje ? nisja : null;
  // Makina dhe këmba llogariten bashkë, që klienti t'i krahasojë; gjatë navigimit vetëm ajo e zgjedhura.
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
  // Biçikleta kërkohet vetëm kur zgjidhet, që serveri falas të mos ngarkohet pa nevojë.
  const rrugaBiciklete = useRruga(
    menyra === "biciklete" ? origjina : null,
    deri,
    "biciklete",
  );
  const rruga =
    menyra === "makine"
      ? rrugaMakine
      : menyra === "kembe"
        ? rrugaKembe
        : rrugaBiciklete;
  const rruget = rruga.data ?? [];
  const nrIZgjedhur = Math.min(zgjedhja, Math.max(0, rruget.length - 1));
  const eZgjedhura: Rruga | undefined = rruget[nrIZgjedhur];
  const rrugaNeHarte = origjina ? eZgjedhura : undefined;

  // Progresi i navigimit: hapi i radhës, sa mbetet, a ka dalë nga rruga, a ka arritur.
  const ePergatitur = useMemo(
    () =>
      neNavigim && eZgjedhura
        ? pergatitRrugen(
            eZgjedhura.koordinatat,
            eZgjedhura.hapat.map((h) => h.vendi),
          )
        : null,
    [neNavigim, eZgjedhura],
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
    prog && eZgjedhura ? eZgjedhura.hapat[prog.hapi] : undefined;
  const hapiPastaj =
    prog && eZgjedhura ? eZgjedhura.hapat[prog.hapi + 1] : undefined;
  const iArritur = prog?.iArritur ?? false;
  const jashteRruges =
    neNavigim &&
    !iArritur &&
    prog !== null &&
    nisja !== null &&
    kaDaleNgaRruga(prog.devijimi_m, nisja, pika);
  const poRillogaritet = jashteRruges || (neNavigim && rruga.isPlaceholderData);
  // Shigjeta dhe kamera: drejtimi i lëvizjes, ose i rrugës derisa klienti të niset.
  const fillimi = eZgjedhura?.koordinatat;
  const drejtimi =
    kursi ??
    (fillimi && fillimi.length > 1 ? drejtimiMes(fillimi[0], fillimi[1]) : 0);

  // Rillogaritja: kur klienti del nga rruga, rruga e re niset nga aty ku është.
  useEffect(() => {
    if (!jashteRruges || rruga.isFetching) return;
    // Pritja mbaron vetë, edhe kur klienti ka ndaluar dhe GPS-i s'jep më lëvizje.
    const pritja =
      kohaERillogaritjes.current + PUSHIMI_I_RILLOGARITJES_MS - Date.now();
    const k = setTimeout(
      () => {
        kohaERillogaritjes.current = Date.now();
        setNisja(pika);
        setZgjedhja(0);
      },
      Math.max(0, pritja),
    );
    return () => clearTimeout(k);
  }, [jashteRruges, rruga.isFetching, pika]);

  useEffect(() => {
    const k = setInterval(() => setOraENavigimit(Date.now()), 30_000);
    return () => clearInterval(k);
  }, []);

  const terminet = useTerminetEMia().data;
  const nisu =
    rrugaNeHarte && terminet
      ? nisjaPerTermin(terminet, rrugaNeHarte.kohezgjatja_s, oraENavigimit)
      : null;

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
  useEffect(() => {
    if (!studio) return;
    if (neNavigim) {
      if (!ndiq) return;
      kamera.current = "navigim";
      harta.current?.animateCamera(
        {
          center: { latitude: pika.lat, longitude: pika.lng },
          heading: drejtimi,
          pitch: 55,
          zoom: 17.5,
        },
        { duration: 700 },
      );
      return;
    }
    const celesi = rrugaNeHarte ? `rruga-${menyra}-${nrIZgjedhur}` : "studio";
    if (kamera.current === celesi) return;
    const k = setTimeout(() => {
      // Shënohet vetëm kur lëvizja bëhet vërtet: një lexim i GPS-it në mes e anulon këtë pritje.
      kamera.current = celesi;
      if (rrugaNeHarte) {
        harta.current?.fitToCoordinates(
          [
            ...rrugaNeHarte.koordinatat,
            { latitude: studio.lat, longitude: studio.lng },
          ],
          {
            edgePadding: {
              top: insets.top + 265,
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
    drejtimi,
    rrugaNeHarte,
    studio,
    menyra,
    nrIZgjedhur,
    insets.top,
    insets.bottom,
  ]);

  // Vija me pika aty ku harta s'ka rrugë: nga klienti te fillimi i rrugës dhe nga fundi te Studio.
  const lidhjet = useMemo(() => {
    const k = rrugaNeHarte?.koordinatat;
    if (!k?.length || !studio) return [];
    const dera = { latitude: studio.lat, longitude: studio.lng };
    const skajet = [[k[k.length - 1], dera]];
    if (nisja)
      skajet.push([{ latitude: nisja.lat, longitude: nisja.lng }, k[0]]);
    return skajet.filter(([x, y]) => distanca(x, y) > 8);
  }, [rrugaNeHarte, studio, nisja]);

  function zgjidhRrugen(i: number) {
    prekja.zgjedhje();
    setZgjedhja(i);
  }

  // Emri i rrugës për klientin: më e shkurtra, më e shpejta ose vetëm numri.
  const meEShpejta = rruget.reduce(
    (m, r, i) => (r.kohezgjatja_s < rruget[m].kohezgjatja_s ? i : m),
    0,
  );
  const emriIRruges = (i: number) =>
    i === 0
      ? t("harta.rrugaShkurter")
      : i === meEShpejta
        ? t("harta.rrugaShpejte")
        : t("harta.rrugaTjeter", { nr: i + 1 });

  function shfaqGjitheRrugen() {
    if (!eZgjedhura || !studio) return;
    prekja.lehte();
    setNdiq(false);
    harta.current?.fitToCoordinates(
      [
        ...eZgjedhura.koordinatat,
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
    // Me rrugën tashmë në hartë, navigimi niset pikërisht nga ajo që zgjodhi klienti.
    if (!origjina) setNisja(ku);
    setNdiq(true);
    setOraENavigimit(Date.now());
    setNeNavigim(true);
  }

  function hapPanelin() {
    prekja.lehte();
    setPaneliHapur(true);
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
    prog && eZgjedhura && eZgjedhura.distanca_m > 0
      ? (prog.mbetur_m * eZgjedhura.kohezgjatja_s) / eZgjedhura.distanca_m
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
        une={
          kaLeje
            ? { ...pikaIme, drejtimi: neNavigim ? drejtimi : null }
            : null
        }
        mapPadding={{
          // Gjatë navigimit klienti qëndron poshtë mesit, që të shihet rruga përpara.
          top: insets.top + (neNavigim ? 260 : 64),
          right: 0,
          bottom: neNavigim ? 120 : insets.bottom,
          left: 0,
        }}
        onRegionChangeComplete={(_, detajet) => {
          if (neNavigim) {
            if (detajet.isGesture) setNdiq(false);
            return;
          }
          const drejtimiIRi = Math.round(detajet.drejtimi);
          const pjerresia = Math.round(detajet.pjerresia);
          setPamja((p) =>
            p.drejtimi === drejtimiIRi && p.pjerresia === pjerresia
              ? p
              : { drejtimi: drejtimiIRi, pjerresia },
          );
        }}
      >
        {!neNavigim && rrugaNeHarte
          ? rruget.map((r, i) =>
              i === nrIZgjedhur ? null : (
                <Fragment key={`${menyra}-${i}`}>
                  <Polyline
                    coordinates={r.koordinatat}
                    strokeColor={VIJA.anaTjeter}
                    strokeWidth={9}
                  />
                  <Polyline
                    coordinates={r.koordinatat}
                    strokeColor={VIJA.tjeter}
                    strokeWidth={6}
                    rendi={1}
                    onPress={() => zgjidhRrugen(i)}
                  />
                </Fragment>
              ),
            )
          : null}
        {rrugaNeHarte ? (
          <>
            {/* Me makinë vijë e plotë me kontur; në këmbë pika të kaltra mbi të bardhë. */}
            <Polyline
              coordinates={rrugaNeHarte.koordinatat}
              strokeColor={menyra === "kembe" ? "#FFFFFF" : VIJA.ana}
              strokeWidth={neNavigim ? 14 : 10}
              rendi={2}
            />
            <Polyline
              coordinates={rrugaNeHarte.koordinatat}
              strokeColor={VIJA.zgjedhur}
              strokeWidth={neNavigim ? 9 : 6}
              lineDashPattern={menyra === "kembe" ? [1, 10] : undefined}
              rendi={3}
            />
            {lidhjet.map((l, i) => (
              <Polyline
                key={i}
                coordinates={l}
                strokeColor={VIJA.lidhja}
                strokeWidth={5}
                lineDashPattern={[1, 10]}
                rendi={4}
              />
            ))}
          </>
        ) : null}
        <Marker
          coordinate={{ latitude: studio.lat, longitude: studio.lng }}
          onPress={neNavigim ? undefined : hapPanelin}
        />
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
            ) : rruga.isError ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void rruga.refetch()}
                style={styles.baneriKryesor}
              >
                <View style={styles.baneriTeksti}>
                  <Text style={styles.baneriUdhezimi}>
                    {t("harta.gabimRruga")}
                  </Text>
                  <Text style={styles.baneriNen}>
                    {t("harta.provoPerseri")}
                  </Text>
                </View>
              </Pressable>
            ) : poRillogaritet || !hapiIRadhes || !prog ? (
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
            {mbeturS != null && !iArritur ? (
              <ButoniIHartes
                ikona={ikonat.ndaj}
                etiketa={t("harta.ndajMberritjen")}
                onPress={() => {
                  prekja.lehte();
                  void Share.share({
                    message: t("harta.poVij", {
                      emri: studio.emri,
                      ora: oraEMberritjes(Date.now(), mbeturS),
                    }),
                  }).catch(() => {});
                }}
              />
            ) : null}
            {!ndiq ? (
              <ButoniIHartes
                ikona={ikonat.nisja}
                etiketa={t("harta.ndiqMua")}
                onPress={() => void qendrozo()}
                theksuar
              />
            ) : null}
          </View>

          {menyra !== "kembe" && shpejtesia != null && !iArritur ? (
            <View
              style={[styles.shpejtesia, { top: insets.top + 170 }]}
              pointerEvents="none"
            >
              <SiperfaqjaNotuese style={styles.shpejtesiaRrethi}>
                <Text style={styles.shpejtesiaNumri}>
                  {Math.round(shpejtesia * 3.6)}
                </Text>
                <Text style={styles.shpejtesiaNjesia}>{t("harta.kmNeOre")}</Text>
              </SiperfaqjaNotuese>
            </View>
          ) : null}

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
                  {gpsIDobet ? (
                    <Text style={styles.zbehte}>{t("harta.gpsIDobet")}</Text>
                  ) : null}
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
                      {problemi === "gps"
                        ? t("harta.gpsIFikur")
                        : problemi === "sinjali"
                          ? t("harta.paSinjal")
                          : t("harta.lejoVendndodhjen")}
                    </Text>
                  </Pressable>
                ) : rruga.isError ? (
                  <Text style={styles.nentitulli} numberOfLines={1}>
                    {t("harta.gabimRruga")}
                  </Text>
                ) : eZgjedhura ? (
                  <Text style={styles.nentitulli} numberOfLines={1}>
                    {nrIZgjedhur === 0
                      ? t("harta.meEShkurtra")
                      : emriIRruges(nrIZgjedhur)}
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
                    ["biciklete", rrugaBiciklete, ikonat.bicikleta],
                  ] as const
                ).map(([m, r, ikona]) => {
                  const eZgjedhur = menyra === m;
                  const e = eZgjedhur ? eZgjedhura : r.data?.[0];
                  const ngjyra = eZgjedhur ? ngjyrat.mbiAri : ngjyrat.teksti;
                  return (
                    <Pressable
                      key={m}
                      accessibilityRole="button"
                      accessibilityLabel={`${t(`harta.${m}`)}${e ? `, ${formatoKohezgjatjen(Math.max(1, Math.round(e.kohezgjatja_s / 60)))}, ${formatoDistancen(e.distanca_m)}` : ""}`}
                      accessibilityState={{ selected: eZgjedhur }}
                      onPress={() => {
                        prekja.zgjedhje();
                        setMenyra(m);
                        if (!eZgjedhur) setZgjedhja(0);
                      }}
                      style={styles.menyraPrekja}
                    >
                      <SiperfaqjaNotuese
                        style={[
                          styles.menyra,
                          !e && m === "biciklete" && styles.menyraVetemIkona,
                          eZgjedhur && { backgroundColor: ngjyrat.ari },
                        ]}
                      >
                        <Ikona emri={ikona} madhesia={18} ngjyra={ngjyra} />
                        {e ? (
                          <View>
                            <Text style={[styles.menyraKoha, { color: ngjyra }]}>
                              {formatoKohezgjatjen(
                                Math.max(
                                  1,
                                  Math.round(e.kohezgjatja_s / 60),
                                ),
                              )}
                            </Text>
                            <Text
                              style={[styles.menyraDistanca, { color: ngjyra }]}
                            >
                              {formatoDistancen(e.distanca_m)}
                            </Text>
                          </View>
                        ) : r.isError ? (
                          <Text style={[styles.menyraKoha, { color: ngjyra }]}>
                            —
                          </Text>
                        ) : m === "biciklete" && !eZgjedhur ? null : (
                          <ActivityIndicator size="small" color={ngjyra} />
                        )}
                      </SiperfaqjaNotuese>
                    </Pressable>
                  );
                })}
              </View>
              {rruget.length > 1 ? (
                <View style={styles.rruget}>
                  {rruget.map((x, i) => (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      accessibilityState={{ selected: i === nrIZgjedhur }}
                      onPress={() => zgjidhRrugen(i)}
                      hitSlop={4}
                    >
                      <SiperfaqjaNotuese
                        style={[
                          styles.rrugaTjeter,
                          i === nrIZgjedhur && { borderColor: VIJA.zgjedhur },
                        ]}
                      >
                        <Text style={styles.ePerafertTeksti}>
                          {emriIRruges(i)}
                        </Text>
                        <Text style={styles.rrugaTjeterKoha}>
                          {formatoKohezgjatjen(
                            Math.max(1, Math.round(x.kohezgjatja_s / 60)),
                          )}
                          , {formatoDistancen(x.distanca_m)}
                        </Text>
                      </SiperfaqjaNotuese>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {nisu ? (
                <SiperfaqjaNotuese style={styles.ePerafert}>
                  <Text style={styles.ePerafertTeksti}>
                    {nisu.vone
                      ? t("harta.nisuTani", { termini: nisu.ora })
                      : t("harta.nisuPara", {
                          ora: oraEDates(nisu.nisja),
                          termini: nisu.ora,
                        })}
                  </Text>
                </SiperfaqjaNotuese>
              ) : null}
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

          {/* Nën rreshtin e mënyrave, që të tria të kenë vend. */}
          <View style={[styles.anash, { top: insets.top + 144 }]}>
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
            <ButoniIHartes
              ikona={ikonat.info}
              etiketa={t("harta.detajet")}
              onPress={hapPanelin}
            />
            {pamja.drejtimi !== 0 ? (
              <ButoniIHartes
                ikona={ikonat.busulla}
                etiketa={t("harta.veriu")}
                onPress={() => {
                  prekja.lehte();
                  harta.current?.rrotullo({ heading: 0 });
                }}
              />
            ) : null}
          </View>

          {rrugaNeHarte ? (
            <Pressable
              accessibilityRole="link"
              hitSlop={10}
              onPress={() => void WebBrowser.openBrowserAsync(RAPORTO_GABIM)}
              style={[styles.atribuimi, { bottom: insets.bottom + 6 }]}
            >
              <Text style={styles.atribuimiTeksti}>
                {t("harta.atribuimiRruges")}
              </Text>
            </Pressable>
          ) : null}
          <PaneliIHartes
            iDukshem={paneliHapur}
            onMbyll={() => setPaneliHapur(false)}
            studio={studio}
            rruga={rrugaNeHarte}
            menyra={menyra}
            satelit={satelit}
            onSatelit={setSatelit}
            treD={pamja.pjerresia > 0}
            onTreD={(po) => harta.current?.rrotullo({ pitch: po ? 55 : 0 })}
          />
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
      right: hapesira.lg,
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
    menyraVetemIkona: {
      minWidth: 48,
      justifyContent: "center",
    },
    menyraKoha: {
      ...shkronjat.etiketeBold,
      fontSize: 15,
    },
    menyraDistanca: {
      fontSize: 12,
      fontWeight: "600",
    },
    rruget: {
      flexDirection: "row",
      flexWrap: "wrap",
      // Vend për butonat e rrumbullakët djathtas.
      marginRight: 46 + hapesira.sm,
      gap: hapesira.sm,
    },
    rrugaTjeter: {
      paddingHorizontal: hapesira.md,
      paddingVertical: 7,
      borderRadius: 16,
      borderWidth: 2,
    },
    rrugaTjeterKoha: {
      color: ngjyrat.tekstiDyte,
      fontSize: 12,
      fontWeight: "600",
    },
    ePerafert: {
      marginRight: 46 + hapesira.sm,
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
    shpejtesia: {
      position: "absolute",
      left: hapesira.lg,
    },
    shpejtesiaRrethi: {
      width: 60,
      height: 60,
      borderRadius: 30,
      alignItems: "center",
      justifyContent: "center",
    },
    shpejtesiaNumri: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
      lineHeight: 24,
    },
    shpejtesiaNjesia: {
      color: ngjyrat.tekstiDyte,
      fontSize: 11,
      fontWeight: "600",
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
      // Sfond i errët, që shkrimi të mos përzihet me emrat e vendeve në hartë.
      backgroundColor: "rgba(0,0,0,0.65)",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 9,
    },
    atribuimiTeksti: {
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "600",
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
