import { Link, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";
import Butoni from "../components/Butoni";
import ButoniGoogle from "../components/ButoniGoogle";
import FushaTekstit from "../components/FushaTekstit";
import { ikonat } from "../components/Ikona";
import KornizaAuth, { GabimiIFormes } from "../components/KornizaAuth";
import LidhjaEStafit from "../components/LidhjaEStafit";
import { useStilet } from "../context/TemaContext";
import { gjuhaAktuale } from "../i18n";
import { emailIVlefshem, mesazhiIGabimit } from "../lib/gabimetEAuth";
import { ruajHyrjenSiStaf } from "../lib/hyrjaSiStaf";
import { supabase } from "../lib/supabase";
import { dergoMireseardhjen } from "../api/konfirmimet";
import { type Ngjyrat } from "../theme";

const GJATESIA_MIN_FJALEKALIMIT = 8;

// Regjistrimi me emër, email dhe fjalëkalim (dy herë). Numri i telefonit shtohet më vonë te "Të dhënat
// e mia". Llogaria e re është aktive menjëherë: hapet vetë Studio (shih _layout.tsx) dhe niset
// email-i i mirëseardhjes.
export default function Regjistrimi() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  // "staf": berberi, nga "Punon te Studio Burimi?".
  const siStaf = useLocalSearchParams<{ roli?: string }>().roli === "staf";
  const [emri, setEmri] = useState("");
  const [email, setEmail] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [perseritja, setPerseritja] = useState("");
  const [provuar, setProvuar] = useState(false);
  const [ngarkohet, setNgarkohet] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const gabimet = {
    emri: emri.trim().length >= 2 ? null : t("auth.gabimEmri"),
    email: emailIVlefshem(email) ? null : t("auth.gabimEmail"),
    fjalekalimi: fjalekalimi.length >= GJATESIA_MIN_FJALEKALIMIT ? null : t("auth.gabimFjalekalimi"),
    perseritja: perseritja === fjalekalimi ? null : t("auth.gabimNukPerputhen"),
  };

  async function regjistrohu() {
    setProvuar(true);
    setGabimi(null);
    if (gabimet.emri || gabimet.email || gabimet.fjalekalimi || gabimet.perseritja) return;

    setNgarkohet(true);
    // Ruhet para regjistrimit: sapo hapet sesioni, _layout.tsx i dërgon pronarit kërkesën e berberit.
    ruajHyrjenSiStaf(siStaf);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password: fjalekalimi,
      // Trigger-i krijo_profilin_e_ri e merr emrin nga këtu. Çdo llogari e re është klient; stafi
      // bashkohet kur pronari ia pranon kërkesën.
      options: { data: { emri: emri.trim(), gjuha: gjuhaAktuale() } },
    });

    if (error) {
      setNgarkohet(false);
      ruajHyrjenSiStaf(false);
      setGabimi(
        error.code === "user_already_exists" || error.code === "email_exists"
          ? t("auth.gabimEkziston")
          : mesazhiIGabimit(error, t),
      );
      return;
    }
    // Email-i ekziston: Supabase nuk kthen gabim, por përdoruesi i kthyer s'ka asnjë identitet.
    if (data.user && data.user.identities?.length === 0) {
      setNgarkohet(false);
      ruajHyrjenSiStaf(false);
      setGabimi(t("auth.gabimEkziston"));
      return;
    }
    // Pa sesion: "Confirm email" është i ndezur në Supabase (duhet të jetë i fikur).
    if (!data.session) {
      setNgarkohet(false);
      ruajHyrjenSiStaf(false);
      setGabimi(t("auth.gabimKonfirmimi"));
      return;
    }
    dergoMireseardhjen();
    setNgarkohet(false);
  }

  return (
    <KornizaAuth
      titulli={t(siStaf ? "auth.stafiRegjistrimiTitulli" : "auth.regjistrimiTitulli")}
      nentitulli={t(siStaf ? "auth.stafiNentitulli" : "auth.regjistrimiNentitulli")}
      onKthehu={() => router.replace({ pathname: "/hyrja", params: siStaf ? { roli: "staf" } : {} })}
      fundi={
        <>
          <Text style={styles.tekstiFundit}>{t("auth.keLlogari")}</Text>
          <Link href={{ pathname: "/hyrja", params: siStaf ? { roli: "staf" } : {} }} replace style={styles.lidhja}>
            {t("auth.hyr")}
          </Link>
        </>
      }
    >
      <GabimiIFormes mesazhi={gabimi} />
      <FushaTekstit
        etiketa={t("auth.emri")}
        ikona={ikonat.personi}
        value={emri}
        onChangeText={setEmri}
        placeholder="Arben Krasniqi"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        gabimi={provuar ? gabimet.emri : null}
      />
      <FushaTekstit
        etiketa={t("auth.email")}
        ikona={ikonat.email}
        value={email}
        onChangeText={setEmail}
        placeholder={t("pergjithshme.emailShembull")}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        gabimi={provuar ? gabimet.email : null}
      />
      <Text style={styles.shenimi}>{t("rivendosja.emailShenim")}</Text>
      <FushaTekstit
        etiketa={t("auth.fjalekalimi")}
        ikona={ikonat.dryni}
        value={fjalekalimi}
        onChangeText={setFjalekalimi}
        placeholder="••••••••"
        fjalekalim
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        gabimi={provuar ? gabimet.fjalekalimi : null}
      />
      <FushaTekstit
        etiketa={t("auth.perserit")}
        ikona={ikonat.dryni}
        value={perseritja}
        onChangeText={setPerseritja}
        placeholder="••••••••"
        fjalekalim
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={regjistrohu}
        gabimi={provuar ? gabimet.perseritja : null}
      />
      <Butoni titulli={t("auth.krijo")} onPress={regjistrohu} ngarkohet={ngarkohet} style={styles.butoni} />
      <ButoniGoogle siStaf={siStaf} onGabimi={setGabimi} />
      <LidhjaEStafit siStaf={siStaf} />
    </KornizaAuth>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    butoni: {
      marginTop: 8,
    },
    shenimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
      marginTop: -6,
      marginBottom: 16,
    },
    tekstiFundit: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
    },
    lidhja: {
      color: ngjyrat.ari,
      fontSize: 15,
      fontWeight: "700",
    },
  });
