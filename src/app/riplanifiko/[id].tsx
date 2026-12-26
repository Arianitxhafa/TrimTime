import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSot } from "../../hooks/useSot";
import {
  mesazhiIGabimitTeRezervimit,
  useOraretEVizites,
  useRiplanifikoTerminin,
  useTerminetEMia,
} from "../../api/terminet";
import Butoni from "../../components/Butoni";
import EkraniINgarkimit from "../../components/EkraniINgarkimit";
import { GabimiIFormes } from "../../components/KornizaAuth";
import RrjetaEOrareve from "../../components/RrjetaEOrareve";
import ZgjedhesiIDites from "../../components/ZgjedhesiIDites";
import { useStilet } from "../../context/TemaContext";
import { ditetEArdhshme, formatoDaten, ngaISO } from "../../lib/datat";
import { planifikoKujtesat } from "../../lib/kujtesat";
import type { OraELire, TerminiIKlientit } from "../../lib/tipet";
import { hapesira, type Ngjyrat } from "../../theme";
import HyrjaMeRadhe from "../../components/HyrjaMeRadhe";
import { useEmratNeGjuhe } from "../../hooks/useEmratNeGjuhe";
import { gjejViziten } from "../../lib/vizitat";

export default function Riplanifiko() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const terminet = useTerminetEMia();
  const termini = gjejViziten(terminet.data, id);

  if (!termini) {
    return (
      <EkraniINgarkimit pyetjet={[terminet]} mungon={terminet.isSuccess} />
    );
  }
  return <Zgjedhja termini={termini} />;
}

function Zgjedhja({ termini }: { termini: TerminiIKlientit }) {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const riplanifiko = useRiplanifikoTerminin();
  const sot = useSot();
  const ditet = useMemo(() => ditetEArdhshme(30, ngaISO(sot)), [sot]);
  const [data, setData] = useState(
    ditet.includes(termini.data_lokale) ? termini.data_lokale : ditet[0],
  );
  if (data < sot) setData(sot);
  const [ora, setOra] = useState<OraELire | null>(null);

  // I njëjti berber; zhvendoset gjithë vizita (të gjitha shërbimet e rezervuara bashkë).
  const oraret = useOraretEVizites(termini.id, data);

  function ruaj() {
    if (!ora) return;
    riplanifiko.mutate(
      { terminiId: termini.id, fillonMe: ora.fillon_me },
      {
        onSuccess: () => {
          planifikoKujtesat(
            { ...termini, fillon_me: ora.fillon_me, ora_lokale: ora.ora },
            t,
          );
          router.back();
        },
        onError: () => setOra(null),
      },
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={styles.permbajtja}
      >
        <HyrjaMeRadhe>
          <Text style={styles.teksti}>
            {t("terminetEMia.ndryshoTeksti", {
              berberi: termini.berberi_emri.split(" ")[0],
              sherbimi: emriNeGjuhe(termini.sherbimi_emri),
            })}
          </Text>
          <Text style={styles.aktuali}>
            {formatoDaten(termini.data_lokale, t)} · {termini.ora_lokale} →{" "}
            {ora ? `${formatoDaten(data, t)} · ${ora.ora}` : "…"}
          </Text>

          <ZgjedhesiIDites
            ditet={ditet}
            zgjedhur={data}
            onZgjidh={(d) => {
              setData(d);
              setOra(null);
            }}
          />
          <View style={styles.oraret}>
            <RrjetaEOrareve
              pyetja={oraret}
              zgjedhur={ora?.fillon_me ?? null}
              onZgjidh={setOra}
            />
          </View>

          {riplanifiko.isError && (
            <GabimiIFormes
              mesazhi={mesazhiIGabimitTeRezervimit(riplanifiko.error, t)}
            />
          )}
        </HyrjaMeRadhe>
      </ScrollView>

      <View
        style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.md }]}
      >
        <Butoni
          titulli={t("terminetEMia.ruajOren")}
          joAktiv={!ora}
          ngarkohet={riplanifiko.isPending}
          onPress={ruaj}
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
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 22,
    },
    aktuali: {
      color: ngjyrat.ari,
      fontSize: 15,
      fontWeight: "800",
      marginTop: hapesira.sm,
      marginBottom: hapesira.xl,
    },
    oraret: {
      marginTop: hapesira.xl,
      marginBottom: hapesira.lg,
    },
    fundi: {
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      borderTopWidth: 1,
      borderTopColor: ngjyrat.kufiri,
    },
  });
