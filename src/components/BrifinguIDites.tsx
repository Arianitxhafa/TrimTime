import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { mesazhiIAsistentit, useBrifingu } from "../api/asistenti";
import { useStafi } from "../api/stafi";
import { useStilet } from "../context/TemaContext";
import { formatoCmimin } from "../lib/formatimi";
import { eshteOnline } from "../lib/lidhja";
import type { TerminiILokalit } from "../lib/tipet";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";
import Butoni from "./Butoni";
import KartaEAI from "./KartaEAI";
import { ikonat } from "./Ikona";
import { GabimiIFormes } from "./KornizaAuth";

type Props = { lokaliId: string; data: string; terminet: TerminiILokalit[] };

// "Brifingu i ditës": AI lexon terminet e ditës (pa emra klientësh) dhe i thotë stafit sa e
// mbushur është dita, çka duhet kujdes dhe çka mund të bëjnë për orët e lira.
export default function BrifinguIDites({ lokaliId, data, terminet }: Props) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const stafi = useStafi(lokaliId);
  const brifingu = useBrifingu();

  function krijo() {
    brifingu.mutate({
      lokaliId,
      data,
      berberet: (stafi.data ?? []).filter((b) => b.aktiv).map((b) => b.emri.split(" ")[0] ?? b.emri),
      terminet: terminet.map((x) => ({
        ora: x.ora_lokale,
        sherbimi: x.sherbimi_emri,
        minuta: x.kohezgjatja_min,
        berberi: x.berberi_emri.split(" ")[0] ?? x.berberi_emri,
        statusi: x.statusi,
        cmimi: formatoCmimin(x.cmimi_centa),
        klienti: x.klienti_id ? "me llogari" : "nga telefoni / pa termin",
      })),
    });
  }

  const r = brifingu.data;

  return (
    <KartaEAI titulli={t("asistenti.brifinguTitulli")} pershkrimi={t("asistenti.brifinguTeksti")}>
      {r ? (
        <View style={styles.rezultati}>
          <Text style={styles.permbledhja}>{r.permbledhja}</Text>
          {r.kujdes.length > 0 ? (
            <View style={styles.grupi}>
              <Text style={styles.etiketa}>{t("asistenti.kujdes")}</Text>
              {r.kujdes.slice(0, 3).map((k) => (
                <Text key={k} style={styles.pika}>
                  • {k}
                </Text>
              ))}
            </View>
          ) : null}
          {r.sugjerimet.length > 0 ? (
            <View style={styles.grupi}>
              <Text style={styles.etiketa}>{t("asistenti.sugjerimet")}</Text>
              {r.sugjerimet.slice(0, 3).map((k) => (
                <Text key={k} style={styles.pika}>
                  • {k}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {brifingu.isError ? <GabimiIFormes mesazhi={mesazhiIAsistentit(brifingu.error, t, eshteOnline())} /> : null}
      <Butoni
        titulli={r ? t("asistenti.rifresko") : t("asistenti.krijoBrifingun")}
        ikona={ikonat.asistenti}
        varianti="dytesor"
        ngarkohet={brifingu.isPending}
        onPress={krijo}
      />
    </KartaEAI>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    rezultati: {
      gap: hapesira.md,
    },
    permbledhja: {
      color: ngjyrat.teksti,
      fontSize: 15,
      lineHeight: 21,
    },
    grupi: {
      gap: 4,
    },
    etiketa: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 13,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    pika: {
      color: ngjyrat.teksti,
      fontSize: 14,
      lineHeight: 20,
    },
  });
