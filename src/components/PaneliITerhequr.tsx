import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useStilet } from "../context/TemaContext";
import { hapesira, type Ngjyrat } from "../theme";

type Props = {
  // Lartësitë e dukshme ku paneli ndalet, nga më e ulëta te më e larta (p.sh. vetëm emri, gjysma, plot).
  lartesite: number[];
  // Ku hapet paneli (indeksi te `lartesite`).
  fillimi?: number;
  // Pjesa sipër që tërhiqet me gisht (doreza dhe titulli).
  koka: ReactNode;
  children: ReactNode;
  // Lartësia e dukshme pas çdo ndalimi, që harta të lërë vend mbi panel.
  onLartesia?: (lartesia: number) => void;
  paddingPoshte?: number;
};

const KOHA_MS = 240;

// Paneli poshtë hartës, si te Google Maps: tërhiqet me gisht poshtë ose lart dhe ndalet te lartësia
// më e afërt; prekja e dorezës kalon te lartësia tjetër. Qëndron aty ku e lë klienti.
export default function PaneliITerhequr({
  lartesite,
  fillimi = 1,
  koka,
  children,
  onLartesia,
  paddingPoshte = 0,
}: Props) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const lartesiaEPlote = Math.max(...lartesite);
  // translateY për çdo ndalim: 0 = paneli i hapur plotësisht.
  const pozitat = useMemo(
    () => lartesite.map((l) => lartesiaEPlote - l),
    [lartesite, lartesiaEPlote],
  );
  const [indeksi, setIndeksi] = useState(
    Math.min(fillimi, lartesite.length - 1),
  );
  const [y] = useState(() => new Animated.Value(pozitat[indeksi]));
  const ePerjashtme = useRef(
    lartesiaEPlote - lartesite[Math.min(fillimi, lartesite.length - 1)],
  );
  const fillimiITerheqjes = useRef(0);

  function shko(i: number) {
    const k = Math.max(0, Math.min(lartesite.length - 1, i));
    setIndeksi(k);
    ePerjashtme.current = pozitat[k];
    onLartesia?.(lartesite[k]);
    Animated.timing(y, {
      toValue: pozitat[k],
      duration: KOHA_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  // Dorezat e gishtit lexojnë gjithmonë versionin e fundit të `shko` dhe të ndalimeve.
  const shkoRef = useRef(shko);
  const pozitatRef = useRef(pozitat);
  useEffect(() => {
    shkoRef.current = shko;
    pozitatRef.current = pozitat;
  });

  // Kur ndryshojnë lartësitë (p.sh. hapen udhëzimet), paneli mbetet te i njëjti ndalim.
  const celesi = lartesite.join(",");
  useEffect(() => {
    shkoRef.current(indeksi);
    // Vetëm kur ndryshojnë lartësitë.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celesi]);

  // Krijohet një herë; refs lexohen vetëm brenda dorezave të gishtit, jo gjatë render-it.
  // eslint-disable-next-line react-hooks/refs
  const [terheqja] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      // Edhe kur gishti nis mbi dorezë ose mbi yjet, tërheqja vertikale i takon panelit.
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => {
        y.stopAnimation();
        fillimiITerheqjes.current = ePerjashtme.current;
      },
      onPanResponderMove: (_, g) => {
        const v = Math.max(
          0,
          Math.min(
            Math.max(...pozitatRef.current),
            fillimiITerheqjes.current + g.dy,
          ),
        );
        ePerjashtme.current = v;
        y.setValue(v);
      },
      onPanResponderRelease: (_, g) => {
        // Shpejtësia e gishtit e shtyn panelin drejt ndalimit në atë drejtim.
        const synimi = ePerjashtme.current + g.vy * 140;
        const pozitat = pozitatRef.current;
        let meIAfert = 0;
        pozitat.forEach((p, i) => {
          if (Math.abs(p - synimi) < Math.abs(pozitat[meIAfert] - synimi))
            meIAfert = i;
        });
        shkoRef.current(meIAfert);
      },
      onPanResponderTerminate: () => {
        const pozitat = pozitatRef.current;
        let meIAfert = 0;
        pozitat.forEach((p, i) => {
          if (
            Math.abs(p - ePerjashtme.current) <
            Math.abs(pozitat[meIAfert] - ePerjashtme.current)
          )
            meIAfert = i;
        });
        shkoRef.current(meIAfert);
      },
    }),
  );

  // Pjesa e panelit që mbetet nën ekran, që përmbajtja e fundit të mund të shihet me lëvizje.
  const fshehur = lartesiaEPlote - lartesite[indeksi];

  return (
    <Animated.View
      style={[
        styles.paneli,
        { height: lartesiaEPlote, transform: [{ translateY: y }] },
      ]}
    >
      <View {...terheqja.panHandlers}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("harta.madhesiaEPanelit")}
          hitSlop={{ top: 10, bottom: 10, left: 40, right: 40 }}
          onPress={() =>
            shko(indeksi === lartesite.length - 1 ? 0 : indeksi + 1)
          }
          style={styles.dorezaZona}
        >
          <View style={styles.doreza} />
        </Pressable>
        {koka}
      </View>
      <ScrollView
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        scrollEnabled={indeksi > 0}
        contentContainerStyle={{ paddingBottom: fshehur + paddingPoshte }}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    paneli: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: ngjyrat.siperfaqja,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderCurve: "continuous",
      shadowColor: "#000",
      shadowOpacity: 0.14,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: -4 },
      elevation: 10,
    },
    dorezaZona: {
      alignItems: "center",
      paddingTop: hapesira.sm,
      paddingBottom: hapesira.md,
    },
    doreza: {
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: ngjyrat.kufiri,
    },
  });
