import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokali } from "../api/lokalet";
import { useOrari } from "../api/orari";
import {
  lidhjaEGoogleMaps,
  useHapHartatEJashtme,
  useRruga,
  type HapiIRruges,
  type MenyraEUdhetimit,
} from "../api/udhezimet";
import { useVleresimetNgaGoogle } from "../api/vleresimet";
import Butoni from "../components/Butoni";
import Ikona, { ikonat, type EmriIkones } from "../components/Ikona";
import { celesiIDites, RENDI_I_DITEVE } from "../components/RedaktoriIOrarit";
import Xham from "../components/Xham";
import Yjet from "../components/Yjet";
import { useStilet, useTema } from "../context/TemaContext";
import { useVendndodhjaIme } from "../hooks/useVendndodhjaIme";
import { formatoDistancen, formatoKohezgjatjen, shkurtoOren } from "../lib/formatimi";
import { prekja } from "../lib/prekja";
import { FOTO_E_LOKALIT, KODI_PLUS, STUDIO_ID } from "../lib/studio";
import type { IntervaliIOrarit } from "../lib/tipet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";

const ZMADHIMI = { latitudeDelta: 0.006, longitudeDelta: 0.006 };
const MBUSHJA_E_RRUGES = { top: 120, right: 50, bottom: 60, left: 50 };

// Përkthyesi i thjeshtuar për funksionet ndihmëse jashtë komponentit.
type Perkthyesi = (celesi: string, opsionet?: Record<string, string | number>) => string;

// Harta e Studios, si faqja e një vendi te Google Maps: harta sipër me gjilpërën e Studios, poshtë
// paneli me emrin, yjet, orarin, butonat (Udhëzimet, Nis, Rezervo, Thirr, Ndaj), foton dhe
// informacionin. "Udhëzimet" vizaton rrugën me makinë ose në këmbë, me kohën, mbërritjen dhe hapat.
export default function Harta() {
  const { t } = useTranslation();
  const perkthe = t as unknown as Perkthyesi;
  const { ngjyrat, eshteErret } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const harta = useRef<MapView>(null);
  const studio = useLokali(STUDIO_ID).data ?? null;
  const orari = useOrari(STUDIO_ID).data ?? [];
  const ngaGoogle = useVleresimetNgaGoogle(STUDIO_ID).data ?? [];
  const { pika, kaLeje, kerkoLeje } = useVendndodhjaIme();
  const hapHartatEJashtme = useHapHartatEJashtme();

  const [meRruge, setMeRruge] = useState(false);
  const [menyra, setMenyra] = useState<MenyraEUdhetimit>("makine");
  const [satelit, setSatelit] = useState(false);
  const [shfaqHapat, setShfaqHapat] = useState(false);
  const [shfaqOrarin, setShfaqOrarin] = useState(false);
  const [tani] = useState(() => new Date());

  const nga = kaLeje ? pika : null;
  const deri = studio ? { lat: studio.lat, lng: studio.lng } : null;
  // Koha me makinë del që në fillim (si te Google); rruga në këmbë kërkohet vetëm te "Udhëzimet",
  // pasi të ketë ardhur ajo me makinë, që serveri falas të mos marrë dy kërkesa njëherësh.
  const rrugaMakine = useRruga(nga, deri, "makine");
  const rrugaKembe = useRruga(nga, deri, "kembe", meRruge && !rrugaMakine.isFetching);
  const rruga = menyra === "makine" ? rrugaMakine : rrugaKembe;
  const rrugaNeHarte = meRruge ? rruga.data : undefined;

  const lartesiaEPanelit = Math.round(height * (meRruge ? 0.58 : 0.5));

  // Kamera: Studio në fillim; e gjithë rruga kur hapen udhëzimet ose ndryshon mënyra.
  const kamera = useRef<string | null>(null);
  useEffect(() => {
    if (!studio) return;
    const celesi = rrugaNeHarte ? `rruga-${menyra}` : "studio";
    if (kamera.current === celesi) return;
    kamera.current = celesi;
    // Paneli ndryshon lartësinë bashkë me udhëzimet: harta lëviz pasi të ketë marrë madhësinë e re.
    const k = setTimeout(() => {
      if (rrugaNeHarte) {
        harta.current?.fitToCoordinates(
          [...rrugaNeHarte.koordinatat, { latitude: studio.lat, longitude: studio.lng }],
          { edgePadding: { ...MBUSHJA_E_RRUGES, top: insets.top + MBUSHJA_E_RRUGES.top }, animated: true },
        );
      } else {
        harta.current?.animateToRegion({ latitude: studio.lat, longitude: studio.lng, ...ZMADHIMI }, 400);
      }
    }, 80);
    return () => clearTimeout(k);
  }, [rrugaNeHarte, studio, menyra, insets.top]);

  function qendrozo() {
    prekja.lehte();
    kamera.current = null;
    if (rrugaNeHarte && studio) {
      harta.current?.fitToCoordinates(
        [...rrugaNeHarte.koordinatat, { latitude: studio.lat, longitude: studio.lng }],
        { edgePadding: { ...MBUSHJA_E_RRUGES, top: insets.top + MBUSHJA_E_RRUGES.top }, animated: true },
      );
    } else if (studio) {
      harta.current?.animateToRegion({ latitude: studio.lat, longitude: studio.lng, ...ZMADHIMI }, 400);
    }
  }

  function hapUdhezimet() {
    prekja.lehte();
    if (kaLeje === false) void kerkoLeje();
    setMeRruge((m) => !m);
  }

  if (!studio) {
    return (
      <View style={[styles.container, styles.qendra]}>
        <ActivityIndicator color={ngjyrat.ari} />
      </View>
    );
  }

  // Yjet: vlerësimet në aplikacion kur ka, përndryshe ato nga Google.
  const kaVleresimeNeApp = studio.nr_vleresimeve > 0 && studio.vleresimi_mesatar != null;
  const nota = kaVleresimeNeApp
    ? Number(studio.vleresimi_mesatar)
    : ngaGoogle.length > 0
      ? ngaGoogle.reduce((s, v) => s + v.yjet, 0) / ngaGoogle.length
      : null;
  const numriIVleresimeve = kaVleresimeNeApp ? studio.nr_vleresimeve : ngaGoogle.length;

  const gjendja = gjendjaEOrarit(orari, tani, studio.i_hapur_tani, perkthe);
  const minutatMeMakine = rrugaMakine.data ? Math.max(1, Math.round(rrugaMakine.data.kohezgjatja_s / 60)) : null;

  return (
    <View style={styles.container}>
      <View style={styles.zonaEHartes}>
        <MapView
          ref={harta}
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: studio.lat, longitude: studio.lng, ...ZMADHIMI }}
          mapType={satelit ? "hybrid" : "standard"}
          userInterfaceStyle={eshteErret ? "dark" : "light"}
          showsUserLocation={kaLeje === true}
          showsMyLocationButton={false}
          showsCompass={false}
          showsBuildings
          tintColor={ngjyrat.ari}
          mapPadding={{ top: insets.top + 64, right: 0, bottom: 28, left: 0 }}
        >
          {rrugaNeHarte ? (
            <>
              {/* Kontur i bardhë poshtë vijës së artë, si rruga te Google Maps. */}
              <Polyline
                coordinates={rrugaNeHarte.koordinatat}
                strokeColor="#FFFFFF"
                strokeWidth={10}
                lineCap="round"
                lineJoin="round"
              />
              <Polyline
                coordinates={rrugaNeHarte.koordinatat}
                strokeColor={ngjyrat.ari}
                strokeWidth={6}
                lineCap="round"
                lineJoin="round"
                lineDashPattern={menyra === "kembe" ? [2, 10] : undefined}
              />
              {/* Rruga mbaron te rruga më e afërt; pikat e çojnë deri te dera. */}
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

        {/* Sipër: kthehu + emri, si fusha e kërkimit te Google Maps. */}
        <View style={[styles.siper, { top: insets.top + hapesira.sm }]} pointerEvents="box-none">
          <Xham style={styles.fusha}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("harta.kthehu")}
              hitSlop={10}
              onPress={() => (router.canGoBack() ? router.back() : router.navigate("/ballina"))}
              style={styles.kthehu}
            >
              <Ikona emri={ikonat.majtas} madhesia={18} ngjyra={ngjyrat.teksti} />
            </Pressable>
            <Text style={styles.fushaTeksti} numberOfLines={1}>
              {studio.emri}
            </Text>
          </Xham>
        </View>

        <View style={[styles.anash, { top: insets.top + 72 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("harta.llojiIHartes")}
            accessibilityState={{ selected: satelit }}
            onPress={() => {
              prekja.zgjedhje();
              setSatelit((s) => !s);
            }}
          >
            <Xham style={styles.butoniIRrumbullaket} iPrekshem>
              <Ikona emri={ikonat.shtresat} madhesia={18} ngjyra={satelit ? ngjyrat.ari : ngjyrat.teksti} />
            </Xham>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t("harta.vendndodhjaIme")} onPress={qendrozo}>
            <Xham style={styles.butoniIRrumbullaket} iPrekshem>
              <Ikona emri={ikonat.vendi} madhesia={18} ngjyra={ngjyrat.ari} />
            </Xham>
          </Pressable>
        </View>
      </View>

      {/* Paneli poshtë, si te faqja e vendit në Google Maps. */}
      <View style={[styles.paneli, { height: lartesiaEPanelit }]}>
        <ScrollView
          bounces={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + hapesira.xl }}
        >
          <View style={styles.doreza} />

          <View style={styles.koka}>
            <Text style={styles.emri}>{studio.emri}</Text>
            {nota != null && numriIVleresimeve > 0 ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push({ pathname: "/vleresimet/[lokaliId]", params: { lokaliId: STUDIO_ID } })}
                style={styles.rreshti}
                hitSlop={6}
              >
                <Text style={styles.nota}>{nota.toFixed(1).replace(".", ",")}</Text>
                <Yjet vlera={nota} madhesia={14} />
                <Text style={styles.zbehte}>({numriIVleresimeve})</Text>
              </Pressable>
            ) : null}
            <View style={styles.rreshti}>
              <Text style={styles.zbehte}>{t("harta.kategoria")}</Text>
              {minutatMeMakine != null ? (
                <>
                  <Text style={styles.zbehte}>·</Text>
                  <Ikona emri={ikonat.makina} madhesia={13} ngjyra={ngjyrat.tekstiDyte} />
                  <Text style={styles.zbehte}>{formatoKohezgjatjen(minutatMeMakine)}</Text>
                </>
              ) : null}
            </View>
            {gjendja ? (
              <Text style={styles.zbehte}>
                <Text style={{ color: studio.i_hapur_tani ? ngjyrat.jeshile : ngjyrat.rrezik, fontWeight: "700" }}>
                  {studio.i_hapur_tani ? t("harta.hapur") : t("harta.mbyllur")}
                </Text>
                {gjendja.teksti ? ` · ${gjendja.teksti}` : ""}
              </Text>
            ) : null}
          </View>

          {/* Butonat e veprimeve, si rreshti "Directions · Start · Call · Share" te Google Maps. */}
          <ScrollView
            horizontal
            bounces={false}
            overScrollMode="never"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.veprimet}
          >
            <Veprimi ikona={ikonat.harta} teksti={t("profiliLokalit.udhezimet")} kryesor aktiv={meRruge} onPress={hapUdhezimet} />
            <Veprimi ikona={ikonat.nisja} teksti={t("harta.nis")} onPress={() => hapHartatEJashtme(studio)} />
            <Veprimi ikona={ikonat.kalendar} teksti={t("profiliLokalit.rezervo")} onPress={() => router.push("/rezervo/berberet")} />
            {studio.telefoni ? (
              <Veprimi
                ikona={ikonat.telefoni}
                teksti={t("harta.thirr")}
                onPress={() => void Linking.openURL(`tel:${studio.telefoni?.replace(/\s/g, "")}`)}
              />
            ) : null}
            <Veprimi
              ikona={ikonat.ndaj}
              teksti={t("harta.ndaj")}
              onPress={() =>
                void Share.share({
                  message: t("harta.ndajTeksti", {
                    emri: studio.emri,
                    adresa: `${studio.adresa}, ${studio.qyteti}`,
                    lidhja: lidhjaEGoogleMaps(studio),
                  }),
                })
              }
            />
          </ScrollView>

          {meRruge ? (
            <View style={styles.seksioni}>
              <View style={styles.menyrat}>
                {(["makine", "kembe"] as const).map((m) => {
                  const r = m === "makine" ? rrugaMakine : rrugaKembe;
                  const zgjedhur = menyra === m;
                  return (
                    <Pressable
                      key={m}
                      accessibilityRole="button"
                      accessibilityState={{ selected: zgjedhur }}
                      onPress={() => {
                        prekja.zgjedhje();
                        setMenyra(m);
                      }}
                      style={[styles.menyra, zgjedhur && styles.menyraAktive]}
                    >
                      <Ikona
                        emri={m === "makine" ? ikonat.makina : ikonat.kembesor}
                        madhesia={16}
                        ngjyra={zgjedhur ? ngjyrat.mbiAri : ngjyrat.teksti}
                      />
                      <Text style={[styles.menyraTeksti, zgjedhur && styles.menyraTekstiAktiv]}>
                        {r.data ? formatoKohezgjatjen(Math.max(1, Math.round(r.data.kohezgjatja_s / 60))) : t(`harta.${m}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {kaLeje === false ? (
                <View style={styles.paLeje}>
                  <Text style={styles.zbehte}>{t("harta.paLejeRruga")}</Text>
                  <Butoni titulli={t("harta.lejoVendndodhjen")} ikona={ikonat.vendi} varianti="dytesor" onPress={() => void kerkoLeje()} />
                </View>
              ) : rruga.isError ? (
                <Text style={styles.zbehte}>{t("harta.gabimRruga")}</Text>
              ) : rruga.data ? (
                <>
                  <View>
                    <Text style={styles.koha} accessibilityLiveRegion="polite">
                      {formatoKohezgjatjen(Math.max(1, Math.round(rruga.data.kohezgjatja_s / 60)))}
                      <Text style={styles.distanca}> ({formatoDistancen(rruga.data.distanca_m)})</Text>
                    </Text>
                    <Text style={styles.zbehte}>
                      {t("harta.arrinNe", { ora: oraEMberritjes(rruga.dataUpdatedAt, rruga.data.kohezgjatja_s) })}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: shfaqHapat }}
                    onPress={() => setShfaqHapat((s) => !s)}
                    style={styles.rreshtiIHapjes}
                  >
                    <Ikona emri={ikonat.lista} madhesia={18} ngjyra={ngjyrat.ari} />
                    <Text style={styles.rreshtiIHapjesTeksti}>
                      {shfaqHapat ? t("harta.fshihHapat") : `${t("harta.hapat")} (${rruga.data.hapat.length})`}
                    </Text>
                    <Ikona emri={shfaqHapat ? ikonat.poshte : ikonat.djathtas} madhesia={14} ngjyra={ngjyrat.tekstiZbehte} />
                  </Pressable>
                  {shfaqHapat ? (
                    <View style={styles.hapat}>
                      {rruga.data.hapat.map((h, i) => (
                        <View key={i} style={styles.hapi}>
                          <View style={styles.hapiIkona}>
                            <Ikona emri={ikonaEHapit(h)} madhesia={16} ngjyra={ngjyrat.ari} />
                          </View>
                          <View style={styles.hapiTeksti}>
                            <Text style={styles.hapiUdhezimi}>{tekstiIHapit(h, perkthe)}</Text>
                            {h.lloji !== "arrive" && h.distanca_m > 0 ? (
                              <Text style={styles.zbehteVogel}>{formatoDistancen(h.distanca_m)}</Text>
                            ) : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  <Butoni titulli={t("harta.niseRrugen")} ikona={ikonat.nisja} onPress={() => hapHartatEJashtme(studio)} />
                  <Text style={styles.atribuimi}>{t("harta.atribuimiRruges")}</Text>
                </>
              ) : (
                <ActivityIndicator color={ngjyrat.ari} style={styles.ngarkimi} />
              )}
            </View>
          ) : null}

          <Image source={FOTO_E_LOKALIT} style={styles.foto} contentFit="cover" />

          <View style={styles.info}>
            <RreshtiIInfos ikona={ikonat.vendi}>
              <Text style={styles.infoTeksti}>
                {studio.adresa}, {studio.qyteti}
              </Text>
            </RreshtiIInfos>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: shfaqOrarin }} onPress={() => setShfaqOrarin((s) => !s)}>
              <RreshtiIInfos ikona={ikonat.ora}>
                <View style={styles.orariKoka}>
                  <Text style={styles.infoTeksti}>
                    {gjendja ? (
                      <Text style={{ color: studio.i_hapur_tani ? ngjyrat.jeshile : ngjyrat.rrezik }}>
                        {studio.i_hapur_tani ? t("harta.hapur") : t("harta.mbyllur")}
                      </Text>
                    ) : (
                      t("harta.orariIJaves")
                    )}
                    {gjendja?.teksti ? ` · ${gjendja.teksti}` : ""}
                  </Text>
                  <Ikona emri={shfaqOrarin ? ikonat.poshte : ikonat.djathtas} madhesia={14} ngjyra={ngjyrat.tekstiZbehte} />
                </View>
                {shfaqOrarin ? (
                  <View style={styles.java}>
                    {RENDI_I_DITEVE.map((d) => {
                      const intervalet = orari.filter((o) => o.dita === d).sort((a, b) => a.hapet.localeCompare(b.hapet));
                      const sot = d === tani.getDay();
                      return (
                        <View key={d} style={styles.dita}>
                          <Text style={[styles.ditaEmri, sot && styles.ditaSot]}>{t(celesiIDites(d))}</Text>
                          <Text style={[styles.ditaOret, sot && styles.ditaSot]}>
                            {intervalet.length
                              ? intervalet.map((o) => `${shkurtoOren(o.hapet)}–${shkurtoOren(o.mbyllet)}`).join(", ")
                              : t("harta.mbyllur")}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ) : null}
              </RreshtiIInfos>
            </Pressable>
            {studio.telefoni ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openURL(`tel:${studio.telefoni?.replace(/\s/g, "")}`)}
              >
                <RreshtiIInfos ikona={ikonat.telefoni}>
                  <Text style={styles.infoTeksti}>{studio.telefoni}</Text>
                </RreshtiIInfos>
              </Pressable>
            ) : null}
            <RreshtiIInfos ikona={ikonat.qr} iFundit>
              <Text style={styles.infoTeksti}>{KODI_PLUS}</Text>
            </RreshtiIInfos>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function Veprimi({
  ikona,
  teksti,
  onPress,
  kryesor = false,
  aktiv = false,
}: {
  ikona: EmriIkones;
  teksti: string;
  onPress: () => void;
  kryesor?: boolean;
  aktiv?: boolean;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const iMbushur = kryesor && !aktiv;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={kryesor ? { selected: aktiv } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.veprimi, iMbushur && styles.veprimiKryesor, aktiv && styles.veprimiAktiv, pressed && { opacity: 0.75 }]}
    >
      <Ikona emri={ikona} madhesia={16} ngjyra={iMbushur ? ngjyrat.mbiAri : ngjyrat.ari} />
      <Text style={[styles.veprimiTeksti, iMbushur && { color: ngjyrat.mbiAri }]}>{teksti}</Text>
    </Pressable>
  );
}

function RreshtiIInfos({ ikona, children, iFundit = false }: { ikona: EmriIkones; children: ReactNode; iFundit?: boolean }) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <View style={[styles.infoRreshti, !iFundit && styles.infoKufiri]}>
      <Ikona emri={ikona} madhesia={18} ngjyra={ngjyrat.ari} style={styles.infoIkona} />
      <View style={styles.infoPermbajtja}>{children}</View>
    </View>
  );
}

// "Mbyllet në 19:30" kur është hapur, "Hapet në 09:00" kur hapet më vonë sot; null kur s'ka orar.
function gjendjaEOrarit(
  orari: IntervaliIOrarit[],
  tani: Date,
  iHapur: boolean,
  t: Perkthyesi,
): { teksti: string } | null {
  if (orari.length === 0) return null;
  const ora = `${String(tani.getHours()).padStart(2, "0")}:${String(tani.getMinutes()).padStart(2, "0")}`;
  const sot = orari
    .filter((o) => o.dita === tani.getDay())
    .map((o) => ({ hapet: shkurtoOren(o.hapet), mbyllet: shkurtoOren(o.mbyllet) }))
    .sort((a, b) => a.hapet.localeCompare(b.hapet));
  if (iHapur) {
    const aktual = sot.find((o) => o.hapet <= ora && ora < o.mbyllet);
    return { teksti: aktual ? t("harta.mbylletNe", { ora: aktual.mbyllet }) : "" };
  }
  const tjetri = sot.find((o) => o.hapet > ora);
  return { teksti: tjetri ? t("harta.hapetNe", { ora: tjetri.hapet }) : sot.length === 0 ? t("harta.mbyllurSot") : "" };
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

function tekstiIHapit(h: HapiIRruges, t: Perkthyesi): string {
  if (h.lloji === "arrive") return t("harta.uArrin");
  let baza: string;
  if (h.lloji === "depart") baza = t("harta.uNisu");
  else if (eshteRrethrrotullim(h.lloji))
    baza = h.dalja ? t("harta.uRrethrrotullim", { dalja: h.dalja }) : t("harta.uRrethrrotullimPaDalje");
  else baza = t(`harta.${DREJTIMET[h.drejtimi ?? "straight"] ?? "uDrejt"}`);
  return h.rruga ? t("harta.uNeRruge", { udhezimi: baza, rruga: h.rruga }) : baza;
}

const RRETHRROTULLIMET = ["roundabout", "rotary", "exit roundabout", "exit rotary"];

function eshteRrethrrotullim(lloji: string): boolean {
  return RRETHRROTULLIMET.includes(lloji);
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
    zonaEHartes: {
      flex: 1,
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
      height: 52,
      borderRadius: 26,
      paddingHorizontal: hapesira.sm,
    },
    kthehu: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    fushaTeksti: {
      ...shkronjat.titullBold,
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    anash: {
      position: "absolute",
      right: hapesira.lg,
      gap: hapesira.sm,
    },
    butoniIRrumbullaket: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
    },
    paneli: {
      marginTop: -24,
      backgroundColor: ngjyrat.siperfaqja,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderCurve: "continuous",
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -4 },
      elevation: 8,
      overflow: "hidden",
    },
    doreza: {
      alignSelf: "center",
      width: 36,
      height: 5,
      borderRadius: 3,
      backgroundColor: ngjyrat.kufiri,
      marginTop: hapesira.sm,
      marginBottom: hapesira.md,
    },
    koka: {
      paddingHorizontal: hapesira.xl,
      gap: 4,
    },
    emri: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 26,
      letterSpacing: -0.5,
      fontWeight: "800",
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    nota: {
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "700",
    },
    zbehte: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
    zbehteVogel: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
    },
    veprimet: {
      gap: hapesira.sm,
      paddingHorizontal: hapesira.xl,
      paddingVertical: hapesira.lg,
    },
    veprimi: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      height: 40,
      paddingHorizontal: hapesira.lg,
      borderRadius: rrezja.plote,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja,
    },
    veprimiKryesor: {
      backgroundColor: ngjyrat.ari,
      borderColor: ngjyrat.ari,
    },
    veprimiAktiv: {
      backgroundColor: ngjyrat.ariIErret,
      borderColor: ngjyrat.ari,
    },
    veprimiTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 14,
    },
    seksioni: {
      marginHorizontal: hapesira.xl,
      marginBottom: hapesira.lg,
      padding: hapesira.lg,
      gap: hapesira.md,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.sfondi,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
    },
    menyrat: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    menyra: {
      flex: 1,
      flexDirection: "row",
      gap: 6,
      height: 38,
      borderRadius: rrezja.plote,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja,
    },
    menyraAktive: {
      backgroundColor: ngjyrat.ari,
      borderColor: ngjyrat.ari,
    },
    menyraTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 14,
    },
    menyraTekstiAktiv: {
      color: ngjyrat.mbiAri,
    },
    paLeje: {
      gap: hapesira.md,
    },
    koha: {
      ...shkronjat.titull,
      color: ngjyrat.ari,
      fontSize: 28,
      letterSpacing: -0.4,
    },
    distanca: {
      ...shkronjat.etikete,
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
    },
    rreshtiIHapjes: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      paddingVertical: 4,
    },
    rreshtiIHapjesTeksti: {
      ...shkronjat.etiketeBold,
      flex: 1,
      color: ngjyrat.teksti,
      fontSize: 15,
    },
    hapat: {
      gap: hapesira.md,
    },
    hapi: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: hapesira.md,
    },
    hapiIkona: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    hapiTeksti: {
      flex: 1,
      gap: 2,
      paddingTop: 5,
    },
    hapiUdhezimi: {
      color: ngjyrat.teksti,
      fontSize: 15,
      lineHeight: 20,
    },
    atribuimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 10,
      fontWeight: "600",
    },
    ngarkimi: {
      alignSelf: "flex-start",
      paddingVertical: 6,
    },
    foto: {
      height: 170,
      marginHorizontal: hapesira.xl,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
    },
    info: {
      marginTop: hapesira.md,
      paddingHorizontal: hapesira.xl,
    },
    infoRreshti: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: hapesira.lg,
      paddingVertical: hapesira.md,
    },
    infoKufiri: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ngjyrat.kufiri,
    },
    infoIkona: {
      marginTop: 2,
    },
    infoPermbajtja: {
      flex: 1,
      gap: hapesira.sm,
    },
    infoTeksti: {
      color: ngjyrat.teksti,
      fontSize: 15,
      lineHeight: 21,
    },
    orariKoka: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: hapesira.sm,
    },
    java: {
      gap: 6,
    },
    dita: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    ditaEmri: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    ditaOret: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    ditaSot: {
      color: ngjyrat.teksti,
      fontWeight: "700",
    },
  });
