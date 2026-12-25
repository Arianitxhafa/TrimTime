import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { hyrMeGoogle, useGoogleINdezur } from "../api/hyrjaMeGoogle";
import { useStilet, useTema } from "../context/TemaContext";
import { ruajFtesenNePritje } from "../lib/ftesaNePritje";
import { eshteOnline } from "../lib/lidhja";
import { prekja } from "../lib/prekja";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import { kodiIFtesesIVlefshem } from "./FushaEFteses";

type Props = {
  kodiFteses: string;
  onGabimi: (mesazhi: string | null) => void;
};

// "Vazhdo me Google" te hyrja dhe regjistrimi, nën butonin kryesor. Nuk shfaqet derisa Google të jetë
// ndezur te Supabase. Kodi i ftesës vlen njësoj si te hyrja me email.
export default function ButoniGoogle({ kodiFteses, onGabimi }: Props) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const { data: iNdezur } = useGoogleINdezur();
  const [ngarkohet, setNgarkohet] = useState(false);

  if (!iNdezur) return null;

  async function vazhdo() {
    prekja.lehte();
    onGabimi(null);
    if (!kodiIFtesesIVlefshem(kodiFteses)) {
      onGabimi(t("auth.gabimKodiFteses"));
      return;
    }
    if (!eshteOnline()) {
      onGabimi(t("offline.duhetInterneti"));
      return;
    }
    setNgarkohet(true);
    // Ruhet para hyrjes: sapo hapet sesioni, _layout.tsx hap "Bashkohu me stafin" me këtë kod.
    ruajFtesenNePritje(kodiFteses);
    try {
      if ((await hyrMeGoogle()) === "anuluar") ruajFtesenNePritje("");
    } catch {
      ruajFtesenNePritje("");
      onGabimi(t("auth.gabimGoogle"));
    } finally {
      setNgarkohet(false);
    }
  }

  return (
    <View style={styles.zona}>
      <View style={styles.ndarja}>
        <View style={styles.vija} />
        <Text style={styles.ose}>{t("auth.ose")}</Text>
        <View style={styles.vija} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("auth.vazhdoMeGoogle")}
        accessibilityState={{ disabled: ngarkohet, busy: ngarkohet }}
        disabled={ngarkohet}
        onPress={() => void vazhdo()}
        style={({ pressed }) => [styles.butoni, pressed && styles.shtypur]}
      >
        {ngarkohet ? <ActivityIndicator color={ngjyrat.teksti} /> : <ShenjaEGoogle />}
        <Text style={styles.teksti} numberOfLines={1}>
          {t("auth.vazhdoMeGoogle")}
        </Text>
      </Pressable>
    </View>
  );
}

// Shenja zyrtare "G" me katër ngjyrat e Google; rregullat e tyre nuk lejojnë t'i ndryshohen ngjyrat.
function ShenjaEGoogle() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    zona: {
      marginTop: hapesira.lg,
      gap: hapesira.lg,
    },
    ndarja: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    vija: {
      flex: 1,
      height: StyleSheet.hairlineWidth,
      backgroundColor: ngjyrat.kufiri,
    },
    ose: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    butoni: {
      minHeight: 54,
      paddingHorizontal: 22,
      borderRadius: rrezja.md,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja2,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },
    shtypur: {
      opacity: 0.7,
    },
    teksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 17,
      letterSpacing: -0.2,
    },
  });
