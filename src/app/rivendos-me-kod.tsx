import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { kerkoKodin, rivendosMeKod } from "../api/rivendosja";
import Butoni from "../components/Butoni";
import FushaTekstit from "../components/FushaTekstit";
import { ikonat } from "../components/Ikona";
import KornizaAuth, { GabimiIFormes } from "../components/KornizaAuth";
import { gjuhaAktuale } from "../i18n";
import { emailIVlefshem, mesazhiIGabimit } from "../lib/gabimetEAuth";
import { supabase } from "../lib/supabase";
import { hapesira } from "../theme";

const GJATESIA_MIN_FJALEKALIMIT = 8;

// Fjalëkalimi i harruar: (1) email-i i llogarisë → kodi 6-shifror vjen me email; (2) kodi +
// fjalëkalimi i ri → klienti hyn menjëherë.
export default function RivendosMeKod() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [hapi, setHapi] = useState<"email" | "kodi">("email");
  const [kodi, setKodi] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [konfirmimi, setKonfirmimi] = useState("");
  const [provuar, setProvuar] = useState(false);
  const [ngarkohet, setNgarkohet] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const identiteti = emailIVlefshem(email) ? email.trim().toLowerCase() : null;
  const gabimet = {
    identiteti: identiteti ? null : t("auth.gabimEmail"),
    kodi: /^\d{6}$/.test(kodi.trim()) ? null : t("rivendosja.gabimKodi"),
    fjalekalimi:
      fjalekalimi.length >= GJATESIA_MIN_FJALEKALIMIT
        ? null
        : t("auth.gabimFjalekalimi"),
    konfirmimi:
      konfirmimi === fjalekalimi ? null : t("rivendosja.nukPerputhen"),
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
    if (
      gabimet.kodi ||
      gabimet.fjalekalimi ||
      gabimet.konfirmimi ||
      !identiteti
    )
      return;
    setNgarkohet(true);
    try {
      const pergjigja = await rivendosMeKod(
        identiteti,
        kodi.trim(),
        fjalekalimi,
      );
      if (pergjigja !== "ok") {
        setGabimi(
          pergjigja === "fjalekalimi_i_shkurter"
            ? t("auth.gabimFjalekalimi")
            : t("rivendosja.kodiNukVlen"),
        );
        return;
      }
      // Hyn menjëherë me fjalëkalimin e ri; navigimi kalon vetë te Studio (shih _layout.tsx).
      const { error } = await supabase.auth.signInWithPassword({
        email: identiteti,
        password: fjalekalimi,
      });
      if (error) setGabimi(mesazhiIGabimit(error, t));
    } catch {
      setGabimi(t("pergjithshme.gabimPapritur"));
    } finally {
      setNgarkohet(false);
    }
  }

  if (hapi === "email") {
    return (
      <KornizaAuth
        titulli={t("rivendosja.titulli")}
        nentitulli={t("rivendosja.nentitulliEmail")}
        onKthehu={() => (router.canGoBack() ? router.back() : router.replace("/hyrja"))}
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
          returnKeyType="send"
          onSubmitEditing={() => void dergoKodin()}
          gabimi={provuar ? gabimet.identiteti : null}
        />
        <Butoni
          titulli={t("rivendosja.dergoKodin")}
          ikona={ikonat.email}
          onPress={() => void dergoKodin()}
          ngarkohet={ngarkohet}
        />
      </KornizaAuth>
    );
  }

  return (
    <KornizaAuth
      titulli={t("rivendosja.titulli")}
      nentitulli={t("rivendosja.nentitulliKodiEmail")}
      onKthehu={() => {
        // Kthehet te email-i, jo jashtë faqes.
        setGabimi(null);
        setProvuar(false);
        setKodi("");
        setHapi("email");
      }}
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
      <Butoni
        titulli={t("rivendosja.ruaj")}
        onPress={() => void ruaj()}
        ngarkohet={ngarkohet}
      />
      <Butoni
        titulli={t("rivendosja.dergoSerish")}
        varianti="dytesor"
        style={{ marginTop: hapesira.sm }}
        onPress={() => {
          setHapi("email");
          setKodi("");
          setGabimi(null);
        }}
      />
    </KornizaAuth>
  );
}
