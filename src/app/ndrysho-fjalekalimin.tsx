import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from "react-native";
import Butoni from "../components/Butoni";
import FushaTekstit from "../components/FushaTekstit";
import { ikonat } from "../components/Ikona";
import { GabimiIFormes } from "../components/KornizaAuth";
import { useStilet } from "../context/TemaContext";
import { mesazhiIGabimit } from "../lib/gabimetEAuth";
import { eshteOnline } from "../lib/lidhja";
import { prekja } from "../lib/prekja";
import { supabase } from "../lib/supabase";
import { hapesira, type Ngjyrat } from "../theme";

const GJATESIA_MIN_FJALEKALIMIT = 8;

// Fjalëkalim i ri për llogarinë që ka hyrë (edhe ato me telefon).
export default function NdryshoFjalekalimin() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [perseritja, setPerseritja] = useState("");
  const [provuar, setProvuar] = useState(false);
  const [ngarkohet, setNgarkohet] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const gabimet = {
    fjalekalimi: fjalekalimi.length >= GJATESIA_MIN_FJALEKALIMIT ? null : t("auth.gabimFjalekalimi"),
    perseritja: perseritja === fjalekalimi ? null : t("auth.gabimNukPerputhen"),
  };

  async function ruaj() {
    setProvuar(true);
    setGabimi(null);
    if (gabimet.fjalekalimi || gabimet.perseritja) return;
    if (!eshteOnline()) {
      setGabimi(t("offline.duhetInterneti"));
      return;
    }
    setNgarkohet(true);
    const { error } = await supabase.auth.updateUser({ password: fjalekalimi });
    setNgarkohet(false);
    if (error) {
      setGabimi(mesazhiIGabimit(error, t));
      return;
    }
    prekja.sukses();
    router.back();
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView bounces={false} overScrollMode="never" contentContainerStyle={styles.permbajtja} keyboardShouldPersistTaps="handled">
        <Text style={styles.teksti}>{t("cilesimetKlient.fjalekalimiShenim")}</Text>
        <GabimiIFormes mesazhi={gabimi} />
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
          value={perseritja}
          onChangeText={setPerseritja}
          placeholder="••••••••"
          fjalekalim
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={() => void ruaj()}
          gabimi={provuar ? gabimet.perseritja : null}
        />
        <Butoni titulli={t("cilesimetKlient.fjalekalimiTeksti")} ngarkohet={ngarkohet} onPress={() => void ruaj()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    permbajtja: {
      padding: hapesira.xl,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
      marginBottom: hapesira.lg,
    },
  });
