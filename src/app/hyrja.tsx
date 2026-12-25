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
import { emailIVlefshem, mesazhiIGabimit } from "../lib/gabimetEAuth";
import { ruajHyrjenSiStaf } from "../lib/hyrjaSiStaf";
import { supabase } from "../lib/supabase";
import { type Ngjyrat } from "../theme";

// Hyrja me email + fjalëkalim, ose me Google. Numri i telefonit shtohet më vonë te "Të dhënat e mia".
export default function Hyrja() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  // "staf": berberi, nga "Punon te Studio Burimi?".
  const siStaf = useLocalSearchParams<{ roli?: string }>().roli === "staf";
  const [email, setEmail] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [provuar, setProvuar] = useState(false);
  const [ngarkohet, setNgarkohet] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const gabimet = {
    email: emailIVlefshem(email) ? null : t("auth.gabimEmail"),
    fjalekalimi: fjalekalimi.length > 0 ? null : t("auth.gabimFjalekalimiBosh"),
  };

  async function hyr() {
    setProvuar(true);
    setGabimi(null);
    if (gabimet.email || gabimet.fjalekalimi) return;

    setNgarkohet(true);
    // Ruhet para hyrjes: sapo hapet sesioni, _layout.tsx i dërgon pronarit kërkesën e berberit.
    ruajHyrjenSiStaf(siStaf);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: fjalekalimi,
    });
    setNgarkohet(false);
    if (error) {
      ruajHyrjenSiStaf(false);
      // Llogari me email e krijuar por e pakonfirmuar: dërgohet kod i ri dhe hapet verifikimi.
      if (error.code === "email_not_confirmed") {
        router.push({
          pathname: "/verifiko",
          params: { email: email.trim(), dergo: "1" },
        });
        return;
      }
      setGabimi(mesazhiIGabimit(error, t));
    }
    // Pas hyrjes, navigimi kalon vetë te Studio, ose te "Llogaria po kontrollohet" (shih _layout.tsx).
  }

  return (
    <KornizaAuth
      titulli={t(siStaf ? "auth.stafiHyrjaTitulli" : "auth.hyrjaTitulli")}
      nentitulli={t(siStaf ? "auth.stafiNentitulli" : "auth.hyrjaNentitulli")}
      onKthehu={siStaf ? () => router.setParams({ roli: undefined }) : undefined}
      fundi={
        <>
          <Text style={styles.tekstiFundit}>{t("auth.skeLlogari")}</Text>
          <Link href={{ pathname: "/regjistrimi", params: siStaf ? { roli: "staf" } : {} }} replace style={styles.lidhja}>
            {t("auth.regjistrohu")}
          </Link>
        </>
      }
    >
      <GabimiIFormes mesazhi={gabimi} />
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
      <FushaTekstit
        etiketa={t("auth.fjalekalimi")}
        ikona={ikonat.dryni}
        value={fjalekalimi}
        onChangeText={setFjalekalimi}
        placeholder="••••••••"
        fjalekalim
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={hyr}
        gabimi={provuar ? gabimet.fjalekalimi : null}
      />
      <Link
        href={{ pathname: "/rivendos-me-kod", params: { email: email.trim() } }}
        style={styles.harrove}
      >
        {t("auth.harrove")}
      </Link>
      <Butoni
        titulli={t("auth.hyr")}
        onPress={hyr}
        ngarkohet={ngarkohet}
        style={styles.butoni}
      />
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
    harrove: {
      alignSelf: "flex-end",
      color: ngjyrat.teksti,
      fontSize: 14,
      textDecorationLine: "underline",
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
