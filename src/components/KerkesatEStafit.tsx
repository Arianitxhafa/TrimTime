import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { useKerkesatPerStaf, useVendosKerkesen, type KerkesaPerStaf } from "../api/stafi";
import { useStilet } from "../context/TemaContext";
import { dataISO, formatoDaten } from "../lib/datat";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Avatar from "./Avatar";
import Butoni from "./Butoni";
import DialogKonfirmimi from "./DialogKonfirmimi";
import { GabimiIFormes } from "./KornizaAuth";

type Vendimi = "berber" | "pronar" | "refuzo";

// Te Stafi, vetëm për pronarin: kush kërkon të hyjë në staf. Çdo vendim konfirmohet, sepse stafi i
// sheh klientët dhe telefonat e tyre.
export default function KerkesatEStafit() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const kerkesat = useKerkesatPerStaf(true);
  const vendos = useVendosKerkesen();
  const [hapur, setHapur] = useState<{ kerkesa: KerkesaPerStaf; vendimi: Vendimi } | null>(null);
  const lista = kerkesat.data ?? [];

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
        mesazhi={t(
          hapur?.vendimi === "refuzo"
            ? "stafi.refuzoPyetja"
            : hapur?.vendimi === "pronar"
              ? "stafi.pronarPyetja"
              : "stafi.berberPyetja",
        )}
        tekstiKonfirmimit={t(hapur?.vendimi === "refuzo" ? "stafi.refuzo" : "stafi.prano")}
        rrezik={hapur?.vendimi === "refuzo"}
        onAnulo={() => setHapur(null)}
        onKonfirmo={() => {
          if (hapur) vendos.mutate({ profiliId: hapur.kerkesa.profili_id, vendimi: hapur.vendimi });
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
    shenimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
    },
  });
