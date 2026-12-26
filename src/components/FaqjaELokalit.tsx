import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as LidhjetExpo from "expo-linking";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSot } from "../hooks/useSot";
import { useLokali } from "../api/lokalet";
import { useOrari } from "../api/orari";
import { useSherbimet } from "../api/sherbimet";
import { useBesnikeria } from "../api/besnikeria";
import { usePortofoli } from "../api/portofoli";
import { usePromocionet } from "../api/promocionet";
import { useStafi } from "../api/stafi";
import {
  permbledhjaEVleresimeve,
  useVleresimetELokalit,
  useVleresimetNgaGoogle,
} from "../api/vleresimet";
import Avatar from "./Avatar";
import Butoni from "./Butoni";
import { ButoniKthehu } from "./ButoniKthehu";
import EkraniINgarkimit from "./EkraniINgarkimit";
import { OraMbiFoto } from "./ZonaEOres";
import Ikona, { ikonat, type EmriIkones } from "./Ikona";
import FotoMeRiprovim from "./FotoMeRiprovim";
import GaleriaEPlote from "./GaleriaEPlote";
import KartaEBesnikerise from "./KartaEBesnikerise";
import KartaEVleresimit, { VleresimetNgaGoogle } from "./KartaEVleresimit";
import KopertinaELokalit from "./KopertinaELokalit";
import KopertinaEStudios from "./KopertinaEStudios";
import { celesiIDites, RENDI_I_DITEVE } from "./RedaktoriIOrarit";
import { useAuth } from "../context/AuthContext";
import { useStilet, useTema } from "../context/TemaContext";
import { useModiAktiv } from "../hooks/useModiAktiv";
import { SKEMA } from "../lib/qr";
import { afatiIAnulimit, formatoAfatin } from "../lib/afatiIAnulimit";
import { ngaISO } from "../lib/datat";
import {
  formatoCmimin,
  formatoCmiminESherbimit,
  formatoKohezgjatjen,
} from "../lib/formatimi";
import { pershkrimiIPromocionit, vlenSot } from "../lib/promocionet";
import type { Lokali, Sherbimi } from "../lib/tipet";
import { useHapUdhezimet } from "../api/udhezimet";
import {
  FOTO_E_LOKALIT,
  FOTOT_E_STUDIOS,
  INSTAGRAMI,
  STUDIO_ID,
} from "../lib/studio";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";

type Props = {
  id: string;
  // Brenda një tab-i: përmbajtja lë vend për shiritin e tab-eve poshtë.
  neTab?: boolean;
};

// Faqja e lokalit: kopertina, shërbimet me çmime, ofertat, punimet, berberët, orari, vlerësimet dhe
// shiriti i rezervimit. Te klienti është tab-i Studio; stafi e hap si "Shiko si klient".
export default function FaqjaELokalit({ id, neTab = false }: Props) {
  const { emriNeGjuhe, pershkrimiNeGjuhe, qytetiNeGjuhe, adresaNeGjuhe } = useEmratNeGjuhe();
  const sot = ngaISO(useSot()).getDay();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  // Pasi kalon fotoja, koka merr ngjyrën e faqes, që shigjeta dhe ora të mbeten të lexueshme.
  const [kaloiFoton, setKaloiFoton] = useState(false);
  const lokali = useLokali(id);
  const sherbimet = useSherbimet(id);
  const orari = useOrari(id);
  const stafi = useStafi(id);
  const modi = useModiAktiv();
  const hapUdhezimet = useHapUdhezimet();

  if (!lokali.data && !lokali.isSuccess) {
    return (
      <>
        <EkraniINgarkimit pyetjet={[lokali]} />
        <Koka />
      </>
    );
  }

  if (!lokali.data) {
    return (
      <View style={[styles.container, styles.qendra]}>
        <Koka />
        <Ikona emri={ikonat.anulo} madhesia={32} ngjyra={ngjyrat.tekstiDyte} />
        <Text style={styles.boshTitulli}>{t("profiliLokalit.nukUGjet")}</Text>
        <Text style={styles.boshTeksti}>
          {t("profiliLokalit.nukUGjetTeksti")}
        </Text>
        <Butoni
          titulli={t("profiliLokalit.kthehu")}
          varianti="dytesor"
          ikona={ikonat.kthe}
          onPress={() => router.back()}
        />
      </View>
    );
  }

  const l = lokali.data;
  const lartesiaEFotos = l.id === STUDIO_ID ? 440 : 320;
  const sherbimetAktive = (sherbimet.data ?? []).filter((s) => s.aktiv);
  // Pranë "Rezervo" tregohet çmimi i qethjes (shërbimi kryesor), jo shërbimi më i lirë si larja.
  const qethja =
    sherbimetAktive.find((s) => /^qethj/i.test(s.emri.trim())) ??
    [...sherbimetAktive].sort((a, b) => a.renditja - b.renditja)[0];
  const berberet = (stafi.data ?? []).filter((a) => a.aktiv);
  // Lokal nga OpenStreetMap ose Numrat.com: pa pronar, pa shërbime dhe pa rezervim online.
  const ngaOsm = l.burimi !== "trimtime";
  // Pa orar në aplikacion (shumica e lokaleve nga OpenStreetMap) nuk themi "Mbyllur": orari nuk dihet.
  const kaOrar = (orari.data ?? []).length > 0;
  // Vetëm klientët rezervojnë; pronari e sheh profilin si parapamje.
  const mundTeRezervoje =
    !ngaOsm && modi === "klient" && sherbimetAktive.length > 0;
  // Lokalet pa rezervim online: shiriti poshtë thërret lokalin ose hap udhëzimet.
  const meTelefon = !mundTeRezervoje && modi === "klient";
  const thirr = () => Linking.openURL(`tel:${l.telefoni?.replace(/\s/g, "")}`);
  const udhezimet = () => hapUdhezimet(l);
  // Shiriti i tab-eve të iOS/Android noton mbi përmbajtjen poshtë.
  const mbiTabet = neTab ? 64 : 0;

  function hapRezervimin(sherbimiId?: string) {
    // Rezervimi fillon te zgjedhja e berberit, mbi këtë faqe; shërbimet zgjidhen te profili i tij.
    void sherbimiId;
    router.push("/rezervo/berberet");
  }

  return (
    <View style={styles.container}>
      <OraMbiFoto aktive={!kaloiFoton} />
      <ScrollView
        scrollEventThrottle={16}
        onScroll={(e) => setKaloiFoton(e.nativeEvent.contentOffset.y > lartesiaEFotos - 100)}
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={{
          paddingBottom: hapesira.xxl + insets.bottom + mbiTabet,
        }}
      >
        {l.id === STUDIO_ID ? (
          <KopertinaEStudios lartesia={lartesiaEFotos + insets.top}>
            <Text style={[styles.rubrika, styles.mbiFoto]}>
              {qytetiNeGjuhe(l.qyteti)} · {t("studio.etiketa")}
            </Text>
            <Text style={[styles.emri, styles.mbiFoto, styles.emriIMadh]}>
              {l.emri}
            </Text>
            <Statusi lokali={l} kaOrar={kaOrar} mbiFoto />
          </KopertinaEStudios>
        ) : (
          /* Fotoja e lokalit, ose tabela e gjeneruar e berberisë kur fotoja mungon. */
          <View style={[styles.kopertina, { height: lartesiaEFotos + insets.top }]}>
            <KopertinaELokalit
              emri={l.emri}
              fotoUrl={l.kopertina_url}
              meHije
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={["rgba(10,22,16,0.55)", "rgba(10,22,16,0)"]}
              style={styles.hijaLart}
            />
            <View style={styles.koka}>
              <Text style={[styles.rubrika, styles.mbiFoto]}>{qytetiNeGjuhe(l.qyteti)}</Text>
              <Text style={[styles.emri, styles.mbiFoto]}>{l.emri}</Text>
              <Statusi lokali={l} kaOrar={kaOrar} mbiFoto />
            </View>
          </View>
        )}

        <View style={styles.permbajtja}>
          <View style={styles.adresaRreshti}>
            <Ikona
              emri={ikonat.harta}
              madhesia={16}
              ngjyra={ngjyrat.tekstiDyte}
            />
            <Text style={styles.adresa}>
              {adresaNeGjuhe(l.adresa, l.qyteti)}
            </Text>
          </View>

          <View style={styles.veprimet}>
            {l.telefoni ? (
              <Veprimi
                ikona={ikonat.telefoni}
                teksti={t("profiliLokalit.thirr")}
                onPress={thirr}
              />
            ) : null}
            <Veprimi
              ikona={ikonat.harta}
              teksti={t("profiliLokalit.udhezimet")}
              onPress={udhezimet}
            />
            {l.id === STUDIO_ID ? (
              <Veprimi
                ikona={ikonat.kamera}
                teksti="Instagram"
                onPress={() => void Linking.openURL(INSTAGRAMI)}
              />
            ) : null}
            <Veprimi
              ikona={ikonat.ndaj}
              teksti={t("profiliLokalit.ndaj")}
              onPress={() =>
                Share.share({
                  message: `${l.emri} · ${adresaNeGjuhe(l.adresa, l.qyteti)}\n${LidhjetExpo.createURL(`/lokali/${l.id}`, { scheme: SKEMA })}`,
                })
              }
            />
          </View>

          {/* Rezervimi: kartë e palëvizshme nën butonat, jo shirit që noton mbi shërbimet. */}
          {mundTeRezervoje && (
            <View style={[styles.fundi, styles.fundiKolone]}>
              <View style={styles.fundiRreshti}>
                {l.id === STUDIO_ID ? (
                  <Image
                    source={FOTO_E_LOKALIT}
                    style={styles.fundiFoto}
                    contentFit="cover"
                  />
                ) : null}
                <View style={styles.fundiTeksti}>
                  {qethja ? (
                    <Text style={styles.fundiCmimi} numberOfLines={1}>
                      {t("lokali.cmimiISherbimit", {
                        sherbimi: emriNeGjuhe(qethja.emri, qethja.emri_en),
                        cmimi: formatoCmimin(qethja.cmimi_centa),
                      })}
                    </Text>
                  ) : l.cmimi_min !== null ? (
                    <Text style={styles.fundiCmimi}>
                      {t("lokali.ngaCmimi", {
                        cmimi: formatoCmimin(l.cmimi_min),
                      })}
                    </Text>
                  ) : null}
                </View>
                <Butoni
                  titulli={t("profiliLokalit.rezervo")}
                  ikona={ikonat.kalendar}
                  onPress={() => hapRezervimin()}
                  style={styles.rezervo}
                />
              </View>
              <Text style={[styles.fundiShenim, styles.fundiShenimPoshte]}>
                {afatiIAnulimit(l) > 0
                  ? t("rezervimi.anulimiInfo", {
                      afati: formatoAfatin(afatiIAnulimit(l), t),
                    })
                  : t("rezervimi.anulimiKurdo")}
              </Text>
            </View>
          )}

          {meTelefon && (
            <View style={styles.fundi}>
              <View style={styles.fundiTeksti}>
                <Text style={styles.fundiCmimi}>
                  {l.telefoni ? t("lokali.meTelefon") : t("lokali.paTermin")}
                </Text>
                <Text style={styles.fundiShenim}>
                  {t("rezervimi.gabimLokali")}
                </Text>
              </View>
              {l.telefoni ? (
                <Butoni
                  titulli={t("profiliLokalit.thirr")}
                  ikona={ikonat.telefoni}
                  onPress={thirr}
                  style={styles.rezervo}
                />
              ) : (
                <Butoni
                  titulli={t("profiliLokalit.udhezimet")}
                  ikona={ikonat.harta}
                  onPress={udhezimet}
                  style={styles.rezervo}
                />
              )}
            </View>
          )}

          {!ngaOsm && (
            <Text style={styles.seksioni}>{t("profiliLokalit.sherbimet")}</Text>
          )}
          {ngaOsm ? null : !sherbimet.data ? (
            <EkraniINgarkimit pyetjet={[sherbimet]} />
          ) : sherbimetAktive.length === 0 ? (
            <Text style={styles.paTeDhena}>
              {t("profiliLokalit.paSherbime")}
            </Text>
          ) : (
            <View style={styles.grupi}>
              {sherbimetAktive.map((s, i) => (
                <Pressable
                  key={s.id}
                  accessibilityRole={mundTeRezervoje ? "button" : undefined}
                  disabled={!mundTeRezervoje}
                  onPress={() => hapRezervimin(s.id)}
                  style={({ pressed }) => [
                    styles.sherbimi,
                    i > 0 && styles.meKufi,
                    pressed && styles.shtypur,
                  ]}
                >
                  <View style={styles.sherbimiTeksti}>
                    <Text style={styles.sherbimiEmri}>
                      {emriNeGjuhe(s.emri, s.emri_en)}
                    </Text>
                    {s.pershkrimi ? (
                      <Text style={styles.sherbimiPershkrimi}>
                        {pershkrimiNeGjuhe(s.pershkrimi, s.pershkrimi_en)}
                      </Text>
                    ) : null}
                    <Text style={styles.sherbimiKoha}>
                      {formatoKohezgjatjen(s.kohezgjatja_min)}
                    </Text>
                  </View>
                  <Text style={styles.sherbimiCmimi}>
                    {formatoCmiminESherbimit(s)}
                  </Text>
                  {mundTeRezervoje && (
                    <Ikona
                      emri={ikonat.djathtas}
                      madhesia={16}
                      ngjyra={ngjyrat.tekstiZbehte}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          {!ngaOsm && (
            <Ofertat
              lokali={l}
              sherbimet={sherbimetAktive}
              kaKarte={modi === "klient"}
            />
          )}

          {!ngaOsm && <Punimet lokaliId={l.id} />}

          {berberet.length > 0 && (
            <>
              <Text style={styles.seksioni}>
                {t("profiliLokalit.berberet")}
              </Text>
              <ScrollView
                bounces={false}
                overScrollMode="never"
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.berberetScroll}
                contentContainerStyle={styles.berberet}
              >
                {berberet.map((b) => (
                  <View key={b.profili_id} style={styles.berberi}>
                    <Avatar emri={b.emri || "?"} madhesia={60} />
                    <Text style={styles.berberiEmri} numberOfLines={1}>
                      {b.emri.split(" ")[0] || "—"}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </>
          )}

          <Text style={styles.seksioni}>{t("profiliLokalit.orari")}</Text>
          {!kaOrar && orari.isSuccess ? (
            <Text style={styles.paTeDhena}>
              {t("profiliLokalit.orariINjohur")}
            </Text>
          ) : (
            <View style={styles.grupi}>
              {RENDI_I_DITEVE.map((dita, i) => {
                const intervalet = (orari.data ?? []).filter(
                  (o) => o.dita === dita,
                );
                const eSotme = dita === sot;
                return (
                  <View
                    key={dita}
                    style={[styles.orariRreshti, i > 0 && styles.meKufi]}
                  >
                    <Text style={[styles.orariDita, eSotme && styles.eSotme]}>
                      {t(celesiIDites(dita))}
                      {eSotme ? ` · ${t("profiliLokalit.sot")}` : ""}
                    </Text>
                    <Text style={[styles.orariOret, eSotme && styles.eSotme]}>
                      {intervalet.length === 0
                        ? t("orari.mbyllur")
                        : intervalet
                            .map((o) => `${o.hapet}–${o.mbyllet}`)
                            .join(", ")}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {!ngaOsm && (
            <VleresimetEFundit lokaliId={l.id} numri={l.nr_vleresimeve} />
          )}

          {l.pershkrimi ? (
            <>
              <Text style={styles.seksioni}>{t("profiliLokalit.rreth")}</Text>
              <Text style={styles.pershkrimi}>{pershkrimiNeGjuhe(l.pershkrimi, l.pershkrimi_en)}</Text>
            </>
          ) : null}

          {ngaOsm && (
            <Text style={styles.atribuimi}>
              {l.burimi === "numrat"
                ? t("pergjithshme.atribuimiNumrat")
                : t("pergjithshme.atribuimiOsm")}
            </Text>
          )}
        </View>
      </ScrollView>
      <Koka mbiFoto={!kaloiFoton} />
    </View>
  );
}

// "Hapur · ★ 4.9 (23)" me mono; vlerësimi hap të gjitha vlerësimet. Pa orar, statusi nuk shfaqet.
function Statusi({
  lokali: l,
  kaOrar,
  mbiFoto = false,
}: {
  lokali: Lokali;
  kaOrar: boolean;
  mbiFoto?: boolean;
}) {
  const permbledhja = permbledhjaEVleresimeve(
    l,
    useVleresimetNgaGoogle(l.id).data ?? [],
  );
  const { t } = useTranslation();
  const { ngjyrat, statusetMeta } = useTema();
  const styles = useStilet(krijoStilet);
  const ngjyra = l.i_hapur_tani
    ? mbiFoto
      ? "#9FD3A9"
      : statusetMeta.konfirmuar.ngjyra
    : mbiFoto
      ? "rgba(255,255,255,0.75)"
      : ngjyrat.tekstiDyte;

  return (
    <View style={styles.statusiRreshti}>
      {kaOrar && (
        <>
          <View style={[styles.pika, { backgroundColor: ngjyra }]} />
          <Text style={[styles.statusi, { color: ngjyra }]}>
            {l.i_hapur_tani ? t("lokali.hapur") : t("lokali.mbyllur")}
          </Text>
        </>
      )}
      {permbledhja && (
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            router.push({
              pathname: "/vleresimet/[lokaliId]",
              params: { lokaliId: l.id },
            })
          }
          hitSlop={8}
        >
          <Text
            style={[
              styles.statusi,
              { color: mbiFoto ? "#FFFFFF" : ngjyrat.teksti },
            ]}
          >
            ★ {permbledhja.mesatarja.toFixed(1)} ({permbledhja.numri}) →
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// Promocionet që vlejnë sot dhe karta e besnikërisë (me progresin e klientit kur ka hyrë).
function Ofertat({
  lokali,
  sherbimet,
  kaKarte,
}: {
  lokali: Lokali;
  sherbimet: Sherbimi[];
  kaKarte: boolean;
}) {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const { sesioni } = useAuth();
  const promocionet = usePromocionet(lokali.id);
  const sot = useSot();
  const teVlefshme = (promocionet.data ?? []).filter((p) => vlenSot(p, sot));
  const besnikeria = useBesnikeria(
    lokali.id,
    sesioni ? `id:${sesioni.user.id}` : undefined,
    lokali.besnikeria_aktive && kaKarte,
  );

  if (teVlefshme.length === 0 && !lokali.besnikeria_aktive) return null;

  return (
    <>
      <Text style={styles.seksioni}>{t("promocionet.oferta")}</Text>
      <View style={styles.ofertat}>
        {teVlefshme.map((p) => (
          <View key={p.id} style={styles.oferta}>
            <View style={styles.ofertaPerqindja}>
              <Text style={styles.ofertaPerqindjaTeksti}>
                {t("promocionet.etiketa", { perqindja: p.perqindja })}
              </Text>
            </View>
            <View style={styles.ofertaTeksti}>
              <Text style={styles.ofertaTitulli}>{emriNeGjuhe(p.titulli, p.titulli_en)}</Text>
              <Text style={styles.ofertaPershkrimi}>
                {pershkrimiIPromocionit(p, t, sherbimet)}
              </Text>
            </View>
          </View>
        ))}

        {lokali.besnikeria_aktive && lokali.besnikeria_shperblimi ? (
          <KartaEBesnikerise
            besnikeria={
              besnikeria.data ?? {
                vizita: 0,
                te_disponueshme: 0,
                progresi: 0,
                nevojiten: lokali.besnikeria_vizita,
                shperblimi: emriNeGjuhe(lokali.besnikeria_shperblimi, lokali.besnikeria_shperblimi_en),
              }
            }
            shenimi={t("besnikeria.tregoNeLokal")}
          />
        ) : null}
      </View>
      {teVlefshme.length > 0 && (
        <View style={styles.ofertaShenim}>
          <Ikona
            emri={ikonat.etiketa}
            madhesia={13}
            ngjyra={ngjyrat.tekstiZbehte}
          />
          <Text style={styles.ofertaShenimTeksti}>
            {t("rezervimi.paguanNeLokal")}
          </Text>
        </View>
      )}
    </>
  );
}

// Shigjeta e kthimit: mbi foto pa asnjë sfond, pastaj me sfondin e faqes.
function Koka({ mbiFoto = false }: { mbiFoto?: boolean }) {
  const { ngjyrat } = useTema();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        paddingTop: insets.top + 2,
        paddingBottom: 2,
        paddingHorizontal: hapesira.md,
        backgroundColor: mbiFoto ? "transparent" : ngjyrat.sfondi,
      }}
    >
      <ButoniKthehu mbiFoto={mbiFoto} />
    </View>
  );
}

// Fotot e portofolit: rresht horizontal, prekja i hap në ekran të plotë.
function Punimet({ lokaliId }: { lokaliId: string }) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const portofoli = usePortofoli(lokaliId);
  const [hapur, setHapur] = useState<number | null>(null);
  const fotot = portofoli.data ?? [];

  if (fotot.length === 0) {
    if (lokaliId !== STUDIO_ID) return null;
    return (
      <>
        <Text style={styles.seksioni}>{t("portofoli.punimet")}</Text>
        <ScrollView
          bounces={false}
          overScrollMode="never"
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={196}
          decelerationRate="fast"
          style={styles.punimetScroll}
          contentContainerStyle={styles.punimet}
        >
          {FOTOT_E_STUDIOS.slice(1).map((burimi, i) => (
            <FotoMeRiprovim
              key={i}
              source={burimi}
              style={styles.punimiIMadh}
              contentFit="cover"
            />
          ))}
        </ScrollView>
      </>
    );
  }

  return (
    <>
      <Text style={styles.seksioni}>{t("portofoli.punimet")}</Text>
      <ScrollView
        bounces={false}
        overScrollMode="never"
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.punimetScroll}
        contentContainerStyle={styles.punimet}
      >
        {fotot.slice(0, 12).map((f, i) => (
          <Pressable
            key={f.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={f.pershkrimi ?? t("portofoli.titulli")}
            onPress={() => setHapur(i)}
          >
            <FotoMeRiprovim
              source={{ uri: f.foto_url }}
              style={styles.punimi}
              contentFit="cover"
              transition={200}
            />
          </Pressable>
        ))}
      </ScrollView>
      <GaleriaEPlote
        key={hapur ?? -1}
        fotot={fotot}
        indeksi={hapur}
        onMbyll={() => setHapur(null)}
      />
    </>
  );
}

// Dy vlerësimet më të fundit dhe lidhja për të gjitha.
function VleresimetEFundit({
  lokaliId,
  numri,
}: {
  lokaliId: string;
  numri: number;
}) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const vleresimet = useVleresimetELokalit(lokaliId);
  const ngaGoogle = useVleresimetNgaGoogle(lokaliId).data ?? [];
  const teFundit = vleresimet.data?.pages[0]?.slice(0, 2) ?? [];

  return (
    <>
      <View style={styles.seksioniRreshti}>
        <Text style={[styles.seksioni, styles.seksioniNeRresht]}>
          {t("vleresimet.titulli")}
        </Text>
        {(numri > 2 || ngaGoogle.length > 0) && (
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              router.push({
                pathname: "/vleresimet/[lokaliId]",
                params: { lokaliId },
              })
            }
            hitSlop={8}
          >
            <Text style={styles.lidhja}>{t("vleresimet.shikoTeGjitha")}</Text>
          </Pressable>
        )}
      </View>
      {teFundit.length === 0 ? (
        ngaGoogle.length === 0 ? (
          <Text style={styles.paTeDhena}>
            {vleresimet.isPending ? " " : t("vleresimet.paVleresime")}
          </Text>
        ) : null
      ) : (
        <View style={styles.vleresimet}>
          {teFundit.map((v) => (
            <KartaEVleresimit key={v.id} vleresimi={v} />
          ))}
        </View>
      )}
      {ngaGoogle.length > 0 ? (
        <View
          style={[
            styles.vleresimet,
            teFundit.length > 0 && styles.vleresimetNgaGoogle,
          ]}
        >
          <VleresimetNgaGoogle vleresimet={ngaGoogle} />
        </View>
      ) : null}
    </>
  );
}

function Veprimi({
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
      onPress={onPress}
      style={({ pressed }) => [styles.veprimi, pressed && styles.shtypur]}
    >
      <Ikona emri={ikona} madhesia={18} ngjyra={ngjyrat.ari} />
      <Text style={styles.veprimiTeksti}>{teksti}</Text>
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
      gap: hapesira.sm,
      padding: hapesira.xxl,
    },
    boshTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
    },
    boshTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      textAlign: "center",
      marginBottom: hapesira.md,
    },
    kopertina: {
      backgroundColor: ngjyrat.siperfaqja2,
      justifyContent: "flex-end",
    },
    kopertinaBosh: {
      alignItems: "center",
      justifyContent: "center",
    },
    hijaLart: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 120,
    },
    hijaPoshte: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: "65%",
    },
    permbajtja: {
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.lg,
    },
    koka: {
      gap: 6,
      paddingHorizontal: hapesira.xl,
      paddingBottom: hapesira.xl,
    },
    rubrika: {
      ...shkronjat.etiketeBold,
      color: "#E6C25A",
      fontSize: 12,
      letterSpacing: 0.6,
      textTransform: "uppercase",
    },
    mbiFoto: {
      color: "#FFFFFF",
    },
    emri: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 38,
      lineHeight: 44,
      letterSpacing: -0.6,
    },
    emriIMadh: {
      fontSize: 46,
      lineHeight: 50,
      letterSpacing: -1.4,
      fontWeight: "800",
    },
    statusiRreshti: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: hapesira.sm,
      marginTop: 4,
    },
    pika: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    statusi: {
      ...shkronjat.etiketeBold,
      fontSize: 12,
      letterSpacing: 0.6,
      textTransform: "uppercase",
    },
    adresaRreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      marginBottom: hapesira.lg,
    },
    adresa: {
      flex: 1,
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    veprimet: {
      flexDirection: "row",
      gap: hapesira.sm,
      marginBottom: hapesira.xl,
    },
    veprimi: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      height: 72,
      borderRadius: rrezja.lg,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
    },
    veprimiTeksti: {
      ...shkronjat.etikete,
      color: ngjyrat.teksti,
      fontSize: 13,
    },
    shtypur: {
      opacity: 0.8,
    },
    seksioni: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 22,
      marginTop: hapesira.xl,
      marginBottom: hapesira.md,
    },
    paTeDhena: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 14,
    },
    ofertat: {
      gap: hapesira.md,
    },
    punimetScroll: {
      marginHorizontal: -hapesira.xl,
    },
    punimet: {
      paddingHorizontal: hapesira.xl,
      gap: hapesira.sm,
    },
    punimiIMadh: {
      width: 184,
      height: 236,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.siperfaqja2,
    },
    punimi: {
      width: 132,
      height: 165,
      borderRadius: rrezja.md,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    oferta: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.ari,
      padding: hapesira.lg,
    },
    ofertaPerqindja: {
      minWidth: 58,
      height: 36,
      paddingHorizontal: 8,
      borderRadius: rrezja.plote,
      backgroundColor: ngjyrat.ari,
      alignItems: "center",
      justifyContent: "center",
    },
    ofertaPerqindjaTeksti: {
      color: ngjyrat.mbiAri,
      fontSize: 15,
      fontWeight: "800",
    },
    ofertaTeksti: {
      flex: 1,
      gap: 2,
    },
    ofertaTitulli: {
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "800",
    },
    ofertaPershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
    },
    ofertaShenim: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: hapesira.sm,
    },
    ofertaShenimTeksti: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
    },
    seksioniRreshti: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: hapesira.lg,
      marginBottom: hapesira.md,
    },
    seksioniNeRresht: {
      marginTop: 0,
      marginBottom: 0,
    },
    lidhja: {
      color: ngjyrat.ari,
      fontSize: 14,
      fontWeight: "700",
    },
    // "Nga Google" ndahet qartë nga vlerësimet e aplikacionit sipër.
    vleresimetNgaGoogle: {
      marginTop: hapesira.xxl,
    },
    vleresimet: {
      gap: hapesira.md,
    },
    vleresimi: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginLeft: hapesira.sm,
    },
    vleresimiTeksti: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "700",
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
    sherbimiTeksti: {
      flex: 1,
      gap: 3,
    },
    sherbimiEmri: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "700",
    },
    sherbimiPershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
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
      gap: hapesira.lg,
    },
    berberi: {
      alignItems: "center",
      gap: hapesira.sm,
      width: 72,
    },
    berberiEmri: {
      color: ngjyrat.teksti,
      fontSize: 13,
      fontWeight: "600",
    },
    orariRreshti: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: hapesira.md,
      paddingHorizontal: hapesira.lg,
      paddingVertical: hapesira.md,
    },
    orariDita: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    orariOret: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 14,
      fontVariant: ["tabular-nums"],
      textAlign: "right",
      flexShrink: 1,
    },
    eSotme: {
      color: ngjyrat.ari,
      fontWeight: "800",
    },
    pershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 22,
    },
    atribuimi: {
      ...shkronjat.etikete,
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      letterSpacing: 0.5,
      marginTop: hapesira.xxl,
    },
    fundi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      padding: hapesira.sm,
      paddingRight: hapesira.sm,
      borderRadius: 26,
      borderCurve: "continuous",
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ngjyrat.kufiri,
      marginTop: hapesira.lg,
    },
    // Shënimi i anulimit rri poshtë, në gjithë gjerësinë, jo i ngushtuar pranë butonit.
    fundiKolone: {
      flexDirection: "column",
      alignItems: "stretch",
      gap: hapesira.sm,
    },
    fundiRreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    fundiShenimPoshte: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
      paddingHorizontal: hapesira.sm,
      paddingBottom: hapesira.xs,
    },
    fundiFoto: {
      width: 52,
      height: 52,
      borderRadius: 18,
      borderCurve: "continuous",
    },
    fundiTeksti: {
      flex: 1,
      gap: 2,
    },
    fundiCmimi: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    fundiShenim: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
    },
    rezervo: {
      minWidth: 130,
    },
  });
