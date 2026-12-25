import { ndizNjoftimetTeCilesimet } from "../lib/lejaENjoftimeve";
import { regjistroNjoftimetPush } from "../lib/njoftimetPush";
import { useHapesiraETabeve } from "../hooks/useHapesiraETabeve";
import { supabase } from "../lib/supabase";
import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokaliIm } from "../api/lokalet";
import { useAuth } from "../context/AuthContext";
import { useStilet, useTema } from "../context/TemaContext";
import { gjuhaAktuale, gjuhet, ndryshoGjuhen, type Gjuha } from "../i18n";
import {
  gjendjaENjoftimeve,
  kerkoLejenENjoftimeve,
  type GjendjaELejes,
} from "../lib/kujtesat";
import { prekja } from "../lib/prekja";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";
import { GabimiIFormes } from "./KornizaAuth";
import DialogKonfirmimi from "./DialogKonfirmimi";
import Ikona, { ikonat, type EmriIkones } from "./Ikona";
import LogoStudio from "./LogoStudio";
import { mesazhiIFshirjes } from "../lib/fshirja";

// Cilësimet, njësoj për klientin dhe stafin: logoja, emri, gjuha, tema, porositë, fjalëkalimi,
// njoftimet, fshirja e llogarisë dhe dalja. Stafi sheh rolin e vet dhe porositë e Studios. Studio nuk fshihet kurrë me një llogari: serveri ia kalon terminet
// një pronari tjetër dhe nuk e lejon pronarin e fundit aktiv të largohet (TT012).
export default function EkraniCilesimeve() {
  const { t } = useTranslation();
  const { ngjyrat, zgjedhja, ndryshoZgjedhjen } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const hapesiraETabeve = useHapesiraETabeve();
  const { emriIShfaqur, dil, fshijLlogarine } = useAuth();
  const roli = useLokaliIm().data?.roli ?? null;
  const eshteStaf = roli !== null;
  const [gjuha, setGjuha] = useState<Gjuha>(gjuhaAktuale);
  const [njoftimet, setNjoftimet] = useState<GjendjaELejes | null>(null);
  const [dukeFshire, setDukeFshire] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [pyetja, setPyetja] = useState<"dalja" | "fshirja" | null>(null);

  // Leja e njoftimeve lexohet sa herë hapet ekrani ose kthehet nga Cilësimet e telefonit.
  useFocusEffect(
    useCallback(() => {
      let aktiv = true;
      const lexo = () =>
        gjendjaENjoftimeve()
          .then((g) => aktiv && setNjoftimet(g))
          .catch(() => {});
      lexo();
      const abonimi = AppState.addEventListener(
        "change",
        (g) => g === "active" && lexo(),
      );
      return () => {
        aktiv = false;
        abonimi.remove();
      };
    }, []),
  );

  function zgjidhGjuhen(kodi: Gjuha) {
    if (kodi === gjuha) return;
    prekja.zgjedhje();
    setGjuha(kodi);
    setTimeout(() => ndryshoGjuhen(kodi), 0);
    // Njoftimet push nga serveri ndjekin gjuhën e profilit; email-et janë gjithmonë shqip.
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user)
        void supabase
          .from("profilet")
          .update({ gjuha: kodi })
          .eq("id", data.user.id);
    });
  }

  async function ndryshoNjoftimet() {
    if (njoftimet === "pa_pyetur") {
      setNjoftimet(
        await kerkoLejenENjoftimeve().catch(() => "refuzuar" as const),
      );
      // Pa leje nuk bën asgjë.
      void regjistroNjoftimetPush().catch(() => {});
      return;
    }
    // Pasi është vendosur një herë, leja ndryshohet vetëm te Cilësimet e telefonit.
    ndizNjoftimetTeCilesimet();
  }

  async function fshi() {
    setDukeFshire(true);
    setGabimi(null);
    try {
      await fshijLlogarine();
    } catch (e) {
      setGabimi(t(mesazhiIFshirjes(e)));
      setDukeFshire(false);
    }
  }

  return (
    <ScrollView
      bounces={false}
      overScrollMode="never"
      style={styles.container}
      contentContainerStyle={[
        styles.permbajtja,
        {
          paddingTop: insets.top + hapesira.lg,
          paddingBottom: hapesiraETabeve,
        },
      ]}
    >
      <View style={styles.logo}>
        <LogoStudio madhesia={72} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${emriIShfaqur}. ${t("profili.teDhenat")}`}
        onPress={() => router.push("/profili-im")}
        style={({ pressed }) => [styles.emri, pressed && styles.shtypur]}
      >
        <View style={styles.emriIkona}>
          <Ikona emri={ikonat.personi} madhesia={16} ngjyra={ngjyrat.ari} />
        </View>
        <Text style={styles.emriTeksti} numberOfLines={1}>
          {emriIShfaqur || t("profili.perdorues")}
        </Text>
        <Ikona emri={ikonat.laps} madhesia={16} ngjyra={ngjyrat.tekstiDyte} />
      </Pressable>
      {roli ? (
        <Text style={styles.roli}>
          {t(roli === "pronar" ? "stafi.pronar" : "stafi.berber")} ·{" "}
          {t("cilesimetKlient.studio")}
        </Text>
      ) : null}

      <GabimiIFormes mesazhi={gabimi} />

      <Karta
        ikona={ikonat.gjuha}
        titulli={t("cilesimet.gjuha")}
        pershkrimi={t("cilesimetKlient.gjuhaTeksti")}
      >
        <View style={styles.zgjedhjet}>
          {gjuhet.map((g) => (
            <Zgjedhja
              key={g.kodi}
              titulli={g.emri}
              aktive={gjuha === g.kodi}
              onPress={() => zgjidhGjuhen(g.kodi)}
            />
          ))}
        </View>
      </Karta>

      <Karta
        ikona={ikonat.paleta}
        titulli={t("cilesimetKlient.tema")}
        pershkrimi={t("cilesimetKlient.temaTeksti")}
      >
        <View style={styles.zgjedhjet}>
          <Zgjedhja
            titulli={t("cilesimetKlient.light")}
            ikona={ikonat.dielli}
            aktive={zgjedhja === "celet"}
            onPress={() => ndryshoZgjedhjen("celet")}
          />
          <Zgjedhja
            titulli={t("cilesimetKlient.dark")}
            ikona={ikonat.hena}
            aktive={zgjedhja === "erret"}
            onPress={() => ndryshoZgjedhjen("erret")}
          />
        </View>
      </Karta>

      <Karta
        ikona={ikonat.fatura}
        titulli={eshteStaf ? t("dyqani.porosite") : t("dyqani.porositeEMia")}
        pershkrimi={
          eshteStaf
            ? t("cilesimetKlient.porositeStafi")
            : t("cilesimetKlient.porositeTeksti")
        }
        onPress={() =>
          router.push(eshteStaf ? "/menaxho/porosite" : "/porosite")
        }
      />

      <Karta
        ikona={ikonat.dryni}
        titulli={t("cilesimetKlient.fjalekalimi")}
        pershkrimi={t("cilesimetKlient.fjalekalimiTeksti")}
        onPress={() => router.push("/ndrysho-fjalekalimin")}
      />

      <Karta
        ikona={ikonat.zile}
        titulli={t("cilesimetKlient.njoftimet")}
        pershkrimi={
          njoftimet === "lejuar"
            ? t("cilesimetKlient.aktive")
            : njoftimet
              ? t("cilesimetKlient.joaktive")
              : " "
        }
        onPress={() => void ndryshoNjoftimet()}
      >
        <Text style={styles.shenim}>
          {t("cilesimetKlient.njoftimetTeksti")}
        </Text>
      </Karta>

      <Karta
        ikona={ikonat.fshi}
        titulli={
          dukeFshire
            ? t("cilesimet.fshirjaNeVazhdim")
            : t("cilesimet.fshiLlogarine")
        }
        pershkrimi={t("cilesimetKlient.fshiTeksti")}
        rrezik
      >
        <ButoniIKartes
          titulli={t("cilesimet.fshiLlogarine")}
          joAktiv={dukeFshire}
          onPress={() => setPyetja("fshirja")}
        />
      </Karta>

      <Karta ikona={ikonat.dil} titulli={t("profili.dil")}>
        <ButoniIKartes titulli={t("profili.dil")} onPress={() => setPyetja("dalja")} />
      </Karta>

      <Pressable
        accessibilityRole="link"
        onPress={() => router.push("/privatesia")}
        hitSlop={8}
        style={styles.privatesia}
      >
        <Text style={styles.privatesiaTeksti}>{t("privatesia.titulli")}</Text>
      </Pressable>
      <Text style={styles.versioni}>
        {t("cilesimet.versioni", {
          versioni: Constants.expoConfig?.version ?? "1.0.0",
        })}
      </Text>

      <DialogKonfirmimi
        iDukshem={pyetja === "dalja"}
        titulli={t("cilesimetKlient.dilTitulli")}
        mesazhi={t("cilesimetKlient.dilMesazhi")}
        tekstiKonfirmimit={t("cilesimetKlient.poDil")}
        rrezik
        onAnulo={() => setPyetja(null)}
        onKonfirmo={() => {
          setPyetja(null);
          void dil();
        }}
      />
      <DialogKonfirmimi
        iDukshem={pyetja === "fshirja"}
        titulli={t("cilesimet.fshirjaTitulli")}
        mesazhi={t("cilesimet.fshirjaMesazhi")}
        tekstiKonfirmimit={t("cilesimet.fshirjaKonfirmo")}
        rrezik
        onAnulo={() => setPyetja(null)}
        onKonfirmo={() => {
          setPyetja(null);
          void fshi();
        }}
      />
    </ScrollView>
  );
}

type KartaProps = {
  ikona: EmriIkones;
  titulli: string;
  pershkrimi?: string;
  rrezik?: boolean;
  onPress?: () => void;
  children?: ReactNode;
};

function Karta({
  ikona,
  titulli,
  pershkrimi,
  rrezik = false,
  onPress,
  children,
}: KartaProps) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const koka = (
    <View style={styles.kartaKoka}>
      <View style={styles.kartaIkona}>
        <Ikona
          emri={ikona}
          madhesia={20}
          ngjyra={rrezik ? ngjyrat.rrezik : ngjyrat.ari}
        />
      </View>
      <View style={styles.kartaTeksti}>
        <Text
          style={[styles.kartaTitulli, rrezik && { color: ngjyrat.rrezik }]}
        >
          {titulli}
        </Text>
        {pershkrimi ? (
          <Text style={styles.kartaPershkrimi}>{pershkrimi}</Text>
        ) : null}
      </View>
      {onPress ? (
        <Ikona
          emri={ikonat.djathtas}
          madhesia={16}
          ngjyra={ngjyrat.tekstiDyte}
        />
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
      >
        {koka}
        {children}
      </Pressable>
    );
  }
  return (
    <View style={styles.karta}>
      {koka}
      {children}
    </View>
  );
}

function Zgjedhja({
  titulli,
  ikona,
  aktive,
  onPress,
}: {
  titulli: string;
  ikona?: EmriIkones;
  aktive: boolean;
  onPress: () => void;
}) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: aktive }}
      onPress={onPress}
      style={[styles.zgjedhja, aktive && styles.zgjedhjaAktive]}
    >
      {ikona ? (
        <View
          style={[styles.zgjedhjaIkona, aktive && styles.zgjedhjaIkonaAktive]}
        >
          <Ikona
            emri={ikona}
            madhesia={16}
            ngjyra={aktive ? ngjyrat.mbiAri : ngjyrat.teksti}
          />
        </View>
      ) : null}
      <Text
        style={[styles.zgjedhjaTeksti, aktive && styles.zgjedhjaTekstiAktiv]}
        numberOfLines={1}
      >
        {titulli}
      </Text>
    </Pressable>
  );
}

function ButoniIKartes({
  titulli,
  joAktiv = false,
  onPress,
}: {
  titulli: string;
  joAktiv?: boolean;
  onPress: () => void;
}) {
  const styles = useStilet(krijoStilet);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={joAktiv}
      onPress={onPress}
      style={({ pressed }) => [
        styles.butoni,
        (pressed || joAktiv) && styles.shtypur,
      ]}
    >
      <Text style={styles.butoniTeksti}>{titulli}</Text>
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
    logo: {
      alignItems: "center",
    },
    emri: {
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
      paddingVertical: 8,
      paddingLeft: 8,
      paddingRight: hapesira.lg,
      borderRadius: 30,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja,
      maxWidth: "90%",
    },
    emriIkona: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    roli: {
      ...shkronjat.etiketeBold,
      alignSelf: "center",
      color: ngjyrat.ari,
      fontSize: 14,
      marginTop: -hapesira.sm,
    },
    emriTeksti: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
      flexShrink: 1,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: 28,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      gap: hapesira.lg,
    },
    kartaKoka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    kartaIkona: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
      alignItems: "center",
      justifyContent: "center",
    },
    kartaTeksti: {
      flex: 1,
      gap: 3,
    },
    kartaTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 19,
    },
    kartaPershkrimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 19,
    },
    shenim: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 21,
    },
    zgjedhjet: {
      flexDirection: "row",
      gap: hapesira.md,
    },
    zgjedhja: {
      flex: 1,
      height: 52,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: hapesira.sm,
      paddingHorizontal: hapesira.sm,
    },
    zgjedhjaAktive: {
      backgroundColor: ngjyrat.ari,
      borderColor: ngjyrat.ari,
    },
    zgjedhjaIkona: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: ngjyrat.siperfaqja2,
      alignItems: "center",
      justifyContent: "center",
    },
    zgjedhjaIkonaAktive: {
      backgroundColor: "rgba(255,255,255,0.22)",
    },
    zgjedhjaTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    zgjedhjaTekstiAktiv: {
      color: ngjyrat.mbiAri,
    },
    butoni: {
      height: 52,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.sfondi,
      alignItems: "center",
      justifyContent: "center",
    },
    butoniTeksti: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    shtypur: {
      opacity: 0.7,
    },
    privatesia: {
      alignSelf: "center",
      marginTop: hapesira.sm,
    },
    privatesiaTeksti: {
      color: ngjyrat.ari,
      fontSize: 15,
      fontWeight: "700",
      textDecorationLine: "underline",
    },
    versioni: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      textAlign: "center",
    },
  });
