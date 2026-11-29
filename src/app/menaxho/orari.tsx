import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokaliIm } from "../../api/lokalet";
import { useOrari, useRuajOrarin } from "../../api/orari";
import Butoni from "../../components/Butoni";
import EkraniINgarkimit from "../../components/EkraniINgarkimit";
import { GabimiIFormes } from "../../components/KornizaAuth";
import RedaktoriIOrarit, { orariEshteIVlefshem } from "../../components/RedaktoriIOrarit";
import { useStilet } from "../../context/TemaContext";
import type { IntervaliIOrarit } from "../../lib/tipet";
import { hapesira, type Ngjyrat } from "../../theme";
import HyrjaMeRadhe from "../../components/HyrjaMeRadhe";

export default function MenaxhoOrarin() {
  const lokaliIm = useLokaliIm();
  const lokaliId = lokaliIm.data?.lokali.id;
  const orari = useOrari(lokaliId);

  if (!lokaliId || !orari.data) {
    return <EkraniINgarkimit pyetjet={[lokaliIm, orari]} mungon={lokaliIm.isSuccess && !lokaliId} />;
  }

  // Redaktori merr orarin vetëm pasi të jetë ngarkuar, si gjendje fillestare.
  return <Redaktori lokaliId={lokaliId} fillestar={orari.data} />;
}

function Redaktori({ lokaliId, fillestar }: { lokaliId: string; fillestar: IntervaliIOrarit[] }) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const ruaj = useRuajOrarin(lokaliId);
  const [oraret, setOraret] = useState(fillestar);

  return (
    <View style={styles.container}>
      <ScrollView bounces={false} overScrollMode="never" contentContainerStyle={styles.permbajtja}>
        <HyrjaMeRadhe>
        {ruaj.isError && <GabimiIFormes mesazhi={t("pergjithshme.gabimPapritur")} />}
        <RedaktoriIOrarit oraret={oraret} onNdrysho={setOraret} />
        </HyrjaMeRadhe>
      </ScrollView>
      <View style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.md }]}>
        <Butoni
          titulli={t("orari.ruaj")}
          joAktiv={!orariEshteIVlefshem(oraret)}
          ngarkohet={ruaj.isPending}
          onPress={() => ruaj.mutate(oraret, { onSuccess: () => router.back() })}
        />
      </View>
    </View>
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
    fundi: {
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      borderTopWidth: 1,
      borderTopColor: ngjyrat.kufiri,
    },
  });
