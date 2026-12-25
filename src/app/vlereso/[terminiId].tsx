import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  mesazhiIGabimitTeRezervimit,
  useTerminetEMia,
} from "../../api/terminet";
import { useVleresoTerminin } from "../../api/vleresimet";
import Butoni from "../../components/Butoni";
import EkraniINgarkimit from "../../components/EkraniINgarkimit";
import FushaTekstit from "../../components/FushaTekstit";
import Ikona, { ikonat } from "../../components/Ikona";
import { GabimiIFormes } from "../../components/KornizaAuth";
import Yjet from "../../components/Yjet";
import { useStilet, useTema } from "../../context/TemaContext";
import { formatoDaten } from "../../lib/datat";
import type { TerminiIKlientit } from "../../lib/tipet";
import { gjejViziten, yjetFillestare } from "../../lib/vizitat";
import { hapesira, shkronjat, type Ngjyrat } from "../../theme";
import HyrjaMeRadhe from "../../components/HyrjaMeRadhe";
import { useEmratNeGjuhe } from "../../hooks/useEmratNeGjuhe";

export default function Vlereso() {
  const { terminiId, yjet } = useLocalSearchParams<{
    terminiId: string;
    yjet?: string;
  }>();
  const terminet = useTerminetEMia();
  const termini = gjejViziten(terminet.data, terminiId);

  if (!termini) {
    return (
      <EkraniINgarkimit pyetjet={[terminet]} mungon={terminet.isSuccess} />
    );
  }
  return <Forma termini={termini} yjetEPrekur={yjet} />;
}

function Forma({
  termini,
  yjetEPrekur,
}: {
  termini: TerminiIKlientit;
  yjetEPrekur?: string;
}) {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const vlereso = useVleresoTerminin();
  // Yjet e prekur te karta "Si ishte qethja?" vijnë të zgjedhur.
  const [yjet, setYjet] = useState(() =>
    yjetFillestare(yjetEPrekur, termini.vleresimi_yjet),
  );
  const [komenti, setKomenti] = useState("");

  if (vlereso.isSuccess) {
    return (
      <View style={[styles.container, styles.qendra]}>
        <View style={styles.suksesIkona}>
          <Ikona emri={ikonat.yll} madhesia={34} ngjyra={ngjyrat.ari} />
        </View>
        <Text style={styles.titulli}>{t("vleresimet.faleminderit")}</Text>
        <Yjet vlera={yjet} madhesia={22} />
        <View style={styles.suksesButoni}>
          <Butoni
            titulli={t("termini.kthehu")}
            ikona={ikonat.kthe}
            onPress={() => router.back()}
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={[
          styles.permbajtja,
          { paddingBottom: insets.bottom + hapesira.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <HyrjaMeRadhe>
          <Text style={styles.titulli}>{t("vleresimet.vleresoTitulli")}</Text>
          <Text style={styles.nentitulli}>
            {t("vleresimet.vleresoTeksti", {
              sherbimi: emriNeGjuhe(termini.sherbimi_emri),
              lokali: termini.lokali_emri,
            })}
            {" · "}
            {formatoDaten(termini.data_lokale, t)}
          </Text>

          <View style={styles.yjet}>
            <Yjet vlera={yjet} madhesia={40} onChange={setYjet} />
            <Text style={styles.etiketa}>
              {yjet > 0
                ? t(`vleresimet.yjet${yjet as 1 | 2 | 3 | 4 | 5}`)
                : " "}
            </Text>
          </View>

          <FushaTekstit
            etiketa={t("vleresimet.komenti")}
            placeholder={t("vleresimet.komentiShembull")}
            value={komenti}
            onChangeText={setKomenti}
            maxLength={1000}
            shumeRreshta
          />

          <GabimiIFormes
            mesazhi={
              vlereso.isError
                ? mesazhiIGabimitTeRezervimit(vlereso.error, t)
                : null
            }
          />

          <Butoni
            titulli={t("vleresimet.dergo")}
            ikona={ikonat.yll}
            joAktiv={yjet === 0}
            ngarkohet={vlereso.isPending}
            onPress={() =>
              vlereso.mutate({ terminiId: termini.id, yjet, komenti })
            }
          />
        </HyrjaMeRadhe>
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
    qendra: {
      alignItems: "center",
      justifyContent: "center",
      gap: hapesira.md,
      padding: hapesira.xxl,
    },
    permbajtja: {
      padding: hapesira.xl,
      gap: hapesira.lg,
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 26,
      letterSpacing: -0.4,
      textAlign: "center",
    },
    nentitulli: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      textAlign: "center",
      marginTop: -hapesira.sm,
    },
    yjet: {
      alignItems: "center",
      gap: hapesira.sm,
      paddingVertical: hapesira.lg,
    },
    etiketa: {
      color: ngjyrat.ari,
      fontSize: 16,
      fontWeight: "700",
    },
    suksesIkona: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    suksesButoni: {
      alignSelf: "stretch",
      marginTop: hapesira.lg,
    },
  });
