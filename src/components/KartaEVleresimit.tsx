import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mesazhiIAsistentit, useSugjeroPergjigje } from "../api/asistenti";
import {
  usePergjigjuVleresimit,
  type VleresimiNgaGoogle,
} from "../api/vleresimet";
import { useEshteOnline } from "../lib/lidhja";
import { STUDIO_ID } from "../lib/studio";
import { useStilet, useTema } from "../context/TemaContext";
import { dataISO, formatoDaten, ngaISO } from "../lib/datat";
import type { Vleresimi } from "../lib/tipet";
import { hapesira, rrezja, type Ngjyrat } from "../theme";
import Avatar from "./Avatar";
import Butoni from "./Butoni";
import FushaTekstit from "./FushaTekstit";
import Ikona, { ikonat } from "./Ikona";
import { GabimiIFormes } from "./KornizaAuth";
import Yjet from "./Yjet";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";

type Props = {
  vleresimi: Vleresimi;
  // Vetëm pronari i lokalit sheh butonin "Përgjigju".
  mundTePergjigjet?: boolean;
};

export default function KartaEVleresimit({
  vleresimi,
  mundTePergjigjet = false,
}: Props) {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const online = useEshteOnline();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const pergjigju = usePergjigjuVleresimit();
  const sugjero = useSugjeroPergjigje();
  const [duke, setDuke] = useState(false);
  const [teksti, setTeksti] = useState(vleresimi.pergjigjja ?? "");

  function ruaj() {
    pergjigju.mutate(
      { vleresimiId: vleresimi.id, pergjigjja: teksti },
      { onSuccess: () => setDuke(false) },
    );
  }

  return (
    <View style={styles.karta}>
      <View style={styles.koka}>
        <Avatar emri={vleresimi.klienti_emri} madhesia={36} />
        <View style={styles.kokaTeksti}>
          <Text style={styles.emri}>{vleresimi.klienti_emri}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatoDaten(dataISO(new Date(vleresimi.krijuar_me)), t)} ·{" "}
            {emriNeGjuhe(vleresimi.sherbimi_emri)}
          </Text>
        </View>
        <Yjet vlera={vleresimi.yjet} madhesia={13} />
      </View>

      {vleresimi.komenti ? (
        <Text style={styles.komenti}>{vleresimi.komenti}</Text>
      ) : null}

      {vleresimi.pergjigjja && !duke ? (
        <View style={styles.pergjigjja}>
          <View style={styles.pergjigjjaKoka}>
            <Ikona emri={ikonat.pergjigju} madhesia={13} ngjyra={ngjyrat.ari} />
            <Text style={styles.pergjigjjaTitulli}>
              {t("vleresimet.pergjigjjaELokalit")}
            </Text>
          </View>
          <Text style={styles.pergjigjjaTeksti}>{vleresimi.pergjigjja}</Text>
        </View>
      ) : null}

      {mundTePergjigjet &&
        (duke ? (
          <View style={styles.forma}>
            <FushaTekstit
              etiketa={t("vleresimet.pergjigju")}
              placeholder={t("vleresimet.pergjigjjaShembull")}
              value={teksti}
              onChangeText={setTeksti}
              maxLength={1000}
              shumeRreshta
              autoFocus
            />
            {/* AI shkruan një përgjigje të sjellshme; pronari e lexon, e ndryshon dhe e ruan vetë. */}
            <Butoni
              titulli={t("asistenti.sugjeroPergjigje")}
              ikona={ikonat.asistenti}
              varianti="dytesor"
              ngarkohet={sugjero.isPending}
              onPress={() =>
                sugjero.mutate(
                  {
                    lokaliId: STUDIO_ID,
                    yjet: vleresimi.yjet,
                    komenti: vleresimi.komenti,
                    sherbimi: vleresimi.sherbimi_emri,
                  },
                  { onSuccess: setTeksti },
                )
              }
            />
            <GabimiIFormes
              mesazhi={
                pergjigju.isError
                  ? t("pergjithshme.gabimPapritur")
                  : sugjero.isError
                    ? mesazhiIAsistentit(sugjero.error, t, online)
                    : null
              }
            />
            <View style={styles.butonat}>
              <View style={styles.butoni}>
                <Butoni
                  titulli={t("pergjithshme.anulo")}
                  varianti="dytesor"
                  onPress={() => setDuke(false)}
                />
              </View>
              <View style={styles.butoni}>
                <Butoni
                  titulli={t("vleresimet.ruajPergjigjen")}
                  ngarkohet={pergjigju.isPending}
                  onPress={ruaj}
                />
              </View>
            </View>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setDuke(true)}
            hitSlop={8}
            style={styles.lidhja}
          >
            <Ikona emri={ikonat.pergjigju} madhesia={14} ngjyra={ngjyrat.ari} />
            <Text style={styles.lidhjaTeksti}>
              {vleresimi.pergjigjja
                ? t("vleresimet.ndryshoPergjigjen")
                : t("vleresimet.pergjigju")}
            </Text>
          </Pressable>
        ))}
    </View>
  );
}

// Seksioni "Nga Google": nota mesatare e Google dhe vlerësimet, secili me etiketën "Google".
export function VleresimetNgaGoogle({
  vleresimet,
}: {
  vleresimet: VleresimiNgaGoogle[];
}) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  if (vleresimet.length === 0) return null;
  const mesatarja =
    vleresimet.reduce((s, v) => s + v.yjet, 0) / vleresimet.length;
  return (
    <View style={styles.google}>
      <View style={styles.googleKoka}>
        <Text style={styles.googleG}>G</Text>
        <Text style={styles.googleTitulli}>{t("vleresimet.ngaGoogle")}</Text>
        <Yjet vlera={mesatarja} madhesia={13} />
        <Text style={styles.googleNota}>
          {mesatarja.toFixed(1)} ({vleresimet.length})
        </Text>
      </View>
      {vleresimet.map((v) => (
        <KartaEGoogle key={v.id} vleresimi={v} />
      ))}
    </View>
  );
}

function KartaEGoogle({ vleresimi: v }: { vleresimi: VleresimiNgaGoogle }) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const data = ngaISO(v.data);
  return (
    <View style={styles.karta}>
      <View style={styles.koka}>
        <Avatar emri={v.emri} madhesia={36} />
        <View style={styles.kokaTeksti}>
          <Text style={styles.emri}>{v.emri}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            Google · {t(`koha.m${data.getMonth()}` as "koha.m0")}{" "}
            {data.getFullYear()}
          </Text>
        </View>
        <Yjet vlera={v.yjet} madhesia={13} />
      </View>
      {v.teksti ? <Text style={styles.komenti}>{v.teksti}</Text> : null}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      gap: hapesira.md,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    kokaTeksti: {
      flex: 1,
      gap: 2,
    },
    emri: {
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "700",
    },
    meta: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
    },
    komenti: {
      color: ngjyrat.teksti,
      fontSize: 15,
      lineHeight: 22,
    },
    pergjigjja: {
      backgroundColor: ngjyrat.siperfaqja2,
      borderRadius: rrezja.md,
      padding: hapesira.md,
      gap: 6,
    },
    pergjigjjaKoka: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    pergjigjjaTitulli: {
      color: ngjyrat.ari,
      fontSize: 12,
      fontWeight: "700",
    },
    pergjigjjaTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
    },
    forma: {
      gap: hapesira.md,
    },
    butonat: {
      flexDirection: "row",
      gap: hapesira.md,
    },
    butoni: {
      flex: 1,
    },
    lidhja: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
    },
    lidhjaTeksti: {
      color: ngjyrat.ari,
      fontSize: 14,
      fontWeight: "700",
    },
    google: {
      gap: hapesira.md,
    },
    googleKoka: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    googleG: {
      color: "#4285F4",
      fontSize: 16,
      fontWeight: "900",
    },
    googleTitulli: {
      flex: 1,
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      fontWeight: "700",
    },
    googleNota: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "700",
    },
  });
