import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useKerkesatPerStaf, useStafiPaLlogari, useVendosKerkesen, type KerkesaPerStaf } from "../api/stafi";
import { useStilet } from "../context/TemaContext";
import { dataISO, formatoDaten } from "../lib/datat";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Avatar from "./Avatar";
import Butoni from "./Butoni";
import DialogKonfirmimi from "./DialogKonfirmimi";
import { GabimiIFormes } from "./KornizaAuth";

type Vendimi = "berber" | "pronar" | "refuzo";

const IRI = "i-ri";
const thjesht = (emri: string) => emri.trim().toLowerCase().split(/\s+/).join(" ");

// Te Stafi, vetëm për pronarin: kush kërkon të hyjë në staf. Çdo vendim konfirmohet, sepse stafi i
// sheh klientët dhe telefonat e tyre. Kur në staf ka berberë pa llogari (Burimi, Behari), pronari tregon
// nëse kërkesa është e njërit prej tyre, që ai të mos dalë dy herë.
export default function KerkesatEStafit() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const kerkesat = useKerkesatPerStaf(true);
  const vendos = useVendosKerkesen();
  const [hapur, setHapur] = useState<{ kerkesa: KerkesaPerStaf; vendimi: Vendimi } | null>(null);
  const paLlogari = useStafiPaLlogari(true).data ?? [];
  const [zgjedhjet, setZgjedhjet] = useState<Record<string, string>>({});
  const lista = kerkesat.data ?? [];

  // Pa zgjedhje, propozohet ai që ka të njëjtin emër e mbiemër.
  const kushEshte = (k: KerkesaPerStaf) => {
    const zgjedhja = zgjedhjet[k.profili_id];
    if (zgjedhja === IRI) return undefined;
    return paLlogari.find((p) => (zgjedhja ? p.profili_id === zgjedhja : thjesht(p.emri) === thjesht(k.emri)));
  };
  const iVjetri = hapur && hapur.vendimi !== "refuzo" ? kushEshte(hapur.kerkesa) : undefined;

  return (
    <View style={styles.zona}>
      <GabimiIFormes mesazhi={vendos.isError ? t("pergjithshme.gabimPapritur") : null} />
      {lista.map((k) => {
        const duke = vendos.isPending && vendos.variables.profiliId === k.profili_id;
        return (
          <View key={k.profili_id} style={styles.karta}>
            <View style={styles.koka}>
              <Avatar emri={k.emri || "?"} madhesia={44} />
              <View style={styles.teksti}>
                <Text style={styles.emri}>{k.emri || "—"}</Text>
                <Text style={styles.data}>
                  {t("stafi.kerkoiMe", { data: formatoDaten(dataISO(new Date(k.krijuar_me)), t).toLowerCase() })}
                </Text>
              </View>
            </View>
            {paLlogari.length > 0 ? (
              <View style={styles.kush}>
                <Text style={styles.kushTitulli}>{t("stafi.kushEshte")}</Text>
                <View style={styles.zgjedhjet} accessibilityRole="radiogroup">
                  {[{ profili_id: IRI, emri: t("stafi.berberIRi") }, ...paLlogari].map((p) => {
                    const zgjedhur = p.profili_id === (kushEshte(k)?.profili_id ?? IRI);
                    return (
                      <Pressable
                        key={p.profili_id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: zgjedhur, disabled: duke }}
                        disabled={duke}
                        onPress={() => setZgjedhjet((z) => ({ ...z, [k.profili_id]: p.profili_id }))}
                        style={[styles.zgjedhja, zgjedhur && styles.zgjedhjaAktive]}
                      >
                        <Text style={[styles.zgjedhjaTeksti, zgjedhur && styles.zgjedhjaTekstiAktiv]}>{p.emri}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
            <Butoni
              titulli={t("stafi.pranoBerber")}
              ngarkohet={duke}
              onPress={() => setHapur({ kerkesa: k, vendimi: "berber" })}
            />
            <Butoni
              titulli={t("stafi.pranoPronar")}
              varianti="dytesor"
              joAktiv={duke}
              onPress={() => setHapur({ kerkesa: k, vendimi: "pronar" })}
            />
            <Butoni
              titulli={t("stafi.refuzo")}
              varianti="rrezik"
              joAktiv={duke}
              onPress={() => setHapur({ kerkesa: k, vendimi: "refuzo" })}
            />
          </View>
        );
      })}
      <Text style={styles.shenimi}>{t("stafi.siShtohet")}</Text>

      <DialogKonfirmimi
        iDukshem={hapur !== null}
        titulli={hapur?.kerkesa.emri || "—"}
        mesazhi={
          (iVjetri ? `${t("stafi.merrVendin", { emri: iVjetri.emri })} ` : "") +
          t(
            hapur?.vendimi === "refuzo"
              ? "stafi.refuzoPyetja"
              : hapur?.vendimi === "pronar"
                ? "stafi.pronarPyetja"
                : "stafi.berberPyetja",
          )
        }
        tekstiKonfirmimit={t(hapur?.vendimi === "refuzo" ? "stafi.refuzo" : "stafi.prano")}
        rrezik={hapur?.vendimi === "refuzo"}
        onAnulo={() => setHapur(null)}
        onKonfirmo={() => {
          if (hapur)
            vendos.mutate({
              profiliId: hapur.kerkesa.profili_id,
              vendimi: hapur.vendimi,
              iVjetri: iVjetri?.profili_id,
            });
          setHapur(null);
        }}
      />
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    zona: {
      gap: hapesira.lg,
    },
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
      marginBottom: hapesira.xs,
    },
    teksti: {
      flex: 1,
      gap: 2,
    },
    emri: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    data: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    kush: {
      gap: hapesira.sm,
      marginBottom: hapesira.xs,
    },
    kushTitulli: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
    },
    zgjedhjet: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.sm,
    },
    zgjedhja: {
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: hapesira.lg,
      borderRadius: rrezja.md,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    zgjedhjaAktive: {
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ariIErret,
    },
    zgjedhjaTeksti: {
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "600",
    },
    zgjedhjaTekstiAktiv: {
      color: ngjyrat.ari,
    },
    shenimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
    },
  });
