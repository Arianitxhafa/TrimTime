import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text } from "react-native";
import { kerkoKodin, rivendosMeKod } from "../api/rivendosja";
import Butoni from "../components/Butoni";
import FushaETelefonit from "../components/FushaETelefonit";
import FushaTekstit from "../components/FushaTekstit";
import { ikonat } from "../components/Ikona";
import KornizaAuth, { GabimiIFormes } from "../components/KornizaAuth";
import { useStilet } from "../context/TemaContext";
import { gjuhaAktuale } from "../i18n";
import { emailIVlefshem, mesazhiIGabimit } from "../lib/gabimetEAuth";
import { supabase } from "../lib/supabase";
import { emailNgaTelefoni, numriNderkombetar, PREFIKSET, type Prefiksi } from "../lib/telefoni";
import { type Ngjyrat } from "../theme";

const GJATESIA_MIN_FJALEKALIMIT = 8;

// Fjalëkalimi i harruar: (1) email-i i llogarisë (ose numri, te llogaritë e vjetra me telefon) → kodi
// 6-shifror vjen me email; (2) kodi + fjalëkalimi i ri → klienti hyn menjëherë.
export default function RivendosMeKod() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const params = useLocalSearchParams<{ email?: string; menyra?: string }>();
  const [meEmail, setMeEmail] = useState(params.menyra !== "telefon");
  const [email, setEmail] = useState(params.email ?? "");
  const [hapi, setHapi] = useState<"numri" | "kodi">("numri");
  const [prefiksi, setPrefiksi] = useState<Prefiksi>(PREFIKSET[0]);
  const [numri, setNumri] = useState("");
  const [kodi, setKodi] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [konfirmimi, setKonfirmimi] = useState("");
  const [provuar, setProvuar] = useState(false);
  const [ngarkohet, setNgarkohet] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const telefoni = numriNderkombetar(prefiksi.prefiksi, numri);
  // Identiteti që njeh serveri: email-i i llogarisë ose numri ndërkombëtar.
  const identiteti = meEmail ? (emailIVlefshem(email) ? email.trim().toLowerCase() : null) : telefoni;
  const gabimet = {
    identiteti: identiteti ? null : meEmail ? t("auth.gabimEmail") : t("auth.gabimTelefoni"),
    kodi: /^\d{6}$/.test(kodi.trim()) ? null : t("rivendosja.gabimKodi"),
    fjalekalimi: fjalekalimi.length >= GJATESIA_MIN_FJALEKALIMIT ? null : t("auth.gabimFjalekalimi"),
    konfirmimi: konfirmimi === fjalekalimi ? null : t("rivendosja.nukPerputhen"),
  };

  async function dergoKodin() {
    setProvuar(true);
    setGabimi(null);
    if (!identiteti) return;
    setNgarkohet(true);
    try {
      await kerkoKodin(identiteti, gjuhaAktuale());
      setProvuar(false);
      setHapi("kodi");
    } catch {
      setGabimi(t("rivendosja.gabimDergimi"));
    } finally {
      setNgarkohet(false);
    }
  }

  async function ruaj() {
    setProvuar(true);
    setGabimi(null);
    if (gabimet.kodi || gabimet.fjalekalimi || gabimet.konfirmimi || !identiteti) return;
    setNgarkohet(true);
    try {
      const pergjigja = await rivendosMeKod(identiteti, kodi.trim(), fjalekalimi);
      if (pergjigja !== "ok") {
        setGabimi(pergjigja === "fjalekalimi_i_shkurter" ? t("auth.gabimFjalekalimi") : t("rivendosja.kodiNukVlen"));
        return;
      }
      // Hyn menjëherë me fjalëkalimin e ri; navigimi kalon vetë te Studio (shih _layout.tsx).
      const { error } = await supabase.auth.signInWithPassword({
        email: meEmail ? identiteti : emailNgaTelefoni(identiteti),
        password: fjalekalimi,
      });
      if (error) setGabimi(mesazhiIGabimit(error, t));
    } catch {
      setGabimi(t("pergjithshme.gabimPapritur"));
    } finally {
      setNgarkohet(false);
    }
  }

  if (hapi === "numri") {
    return (
      <KornizaAuth
        titulli={t("rivendosja.titulli")}
        nentitulli={meEmail ? t("rivendosja.nentitulliEmail") : t("rivendosja.nentitulliNumri")}
      >
        <GabimiIFormes mesazhi={gabimi} />
        {meEmail ? (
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
            returnKeyType="send"
            onSubmitEditing={() => void dergoKodin()}
            gabimi={provuar ? gabimet.identiteti : null}
          />
        ) : (
          <FushaETelefonit
            prefiksi={prefiksi}
            onPrefiksi={setPrefiksi}
            numri={numri}
            onNumri={setNumri}
            gabimi={provuar ? gabimet.identiteti : null}
            onSubmitEditing={() => void dergoKodin()}
          />
        )}
        <Butoni titulli={t("rivendosja.dergoKodin")} ikona={ikonat.email} onPress={() => void dergoKodin()} ngarkohet={ngarkohet} />
        {!meEmail && <Text style={styles.shenimi}>{t("rivendosja.paEmail")}</Text>}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMeEmail((v) => !v);
            setProvuar(false);
            setGabimi(null);
          }}
          hitSlop={8}
          style={styles.ndryshoMenyren}
        >
          <Text style={styles.ndryshoMenyrenTeksti}>{meEmail ? t("rivendosja.meTelefon") : t("rivendosja.meEmail")}</Text>
        </Pressable>
      </KornizaAuth>
    );
  }

  return (
    <KornizaAuth
      titulli={t("rivendosja.titulli")}
      nentitulli={meEmail ? t("rivendosja.nentitulliKodiEmail") : t("rivendosja.nentitulliKodi")}
    >
      <GabimiIFormes mesazhi={gabimi} />
      <FushaTekstit
        etiketa={t("rivendosja.kodi")}
        ikona={ikonat.email}
        value={kodi}
        onChangeText={(v) => setKodi(v.replace(/\D/g, "").slice(0, 6))}
        placeholder="123456"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        gabimi={provuar ? gabimet.kodi : null}
      />
      <FushaTekstit
        etiketa={t("rivendosja.fjalekalimiIRi")}
        ikona={ikonat.dryni}
        value={fjalekalimi}
        onChangeText={setFjalekalimi}
        placeholder="••••••••"
        fjalekalim
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        gabimi={provuar ? gabimet.fjalekalimi : null}
      />
      <FushaTekstit
        etiketa={t("rivendosja.konfirmo")}
        ikona={ikonat.dryni}
        value={konfirmimi}
        onChangeText={setKonfirmimi}
        placeholder="••••••••"
        fjalekalim
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void ruaj()}
        gabimi={provuar ? gabimet.konfirmimi : null}
      />
      <Butoni titulli={t("rivendosja.ruaj")} onPress={() => void ruaj()} ngarkohet={ngarkohet} />
      <Butoni
        titulli={t("rivendosja.dergoSerish")}
        varianti="dytesor"
        onPress={() => {
          setHapi("numri");
          setKodi("");
          setGabimi(null);
        }}
      />
    </KornizaAuth>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    shenimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      lineHeight: 18,
      marginTop: 16,
      textAlign: "center",
    },
    ndryshoMenyren: {
      alignSelf: "center",
      paddingVertical: 14,
      marginTop: 8,
    },
    ndryshoMenyrenTeksti: {
      color: ngjyrat.ari,
      fontSize: 15,
      fontWeight: "700",
      textDecorationLine: "underline",
    },
  });
