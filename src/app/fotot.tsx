import { Image } from "expo-image";
import {
  addListener,
  Asset,
  AssetField,
  MediaType,
  presentPermissionsPicker,
  Query,
} from "expo-media-library";
import { router, useNavigation } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Butoni from "../components/Butoni";
import { ikonat } from "../components/Ikona";
import { useStilet, useTema } from "../context/TemaContext";
import { ktheFoton } from "../lib/fototELejuara";
import { prekja } from "../lib/prekja";
import { hapesira, type Ngjyrat } from "../theme";

const KOLONAT = 3;
const SHUMICA = 500;
// Modali mbyllet plotësisht para se ekrani poshtë të përdorë foton.
const MBYLLJA_MS = 450;

// Vetëm fotot që klienti i ka lejuar ("Zgjidh fotot"), jo e gjithë galeria. Hapet nga
// merrNgaGaleria (src/lib/galeria.ts).
export default function Fotot() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const navigimi = useNavigation();
  // null derisa të lexohen.
  const [fotot, setFotot] = useState<string[] | null>(null);
  const [gabimi, setGabimi] = useState(false);
  const [dukeMarre, setDukeMarre] = useState<string | null>(null);
  const eZgjedhur = useRef(false);

  const lexo = useCallback(
    () =>
      new Query()
        .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
        .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
        .limit(SHUMICA)
        .exe()
        .then((lista) => {
          setFotot(lista.map((a) => a.id));
          setGabimi(false);
        })
        .catch(() => setGabimi(true)),
    [],
  );

  // Lista rifreskohet kur klienti shton foto të tjera ose kthehet nga Cilësimet.
  useEffect(() => {
    void lexo();
    const ndryshimet = addListener(() => void lexo());
    const kthimi = AppState.addEventListener("change", (s) => {
      if (s === "active") void lexo();
    });
    return () => {
      ndryshimet.remove();
      kthimi.remove();
    };
  }, [lexo]);

  // Mbyllja pa zgjedhur (butoni ose tërheqja poshtë) është anulim.
  useEffect(
    () => () => {
      if (!eZgjedhur.current) ktheFoton(null);
    },
    [],
  );

  async function zgjidh(id: string) {
    if (dukeMarre) return;
    prekja.zgjedhje();
    setDukeMarre(id);
    setGabimi(false);
    try {
      // Në iPhone fotoja lexohet drejt nga galeria me id-në e saj (ph://), edhe kur është në iCloud.
      const uri = Platform.OS === "ios" ? id : await new Asset(id).getUri();
      // Klienti mund ta ketë mbyllur ekranin ndërkohë.
      if (!navigimi.isFocused()) return;
      eZgjedhur.current = true;
      router.back();
      setTimeout(() => ktheFoton(uri), MBYLLJA_MS);
    } catch {
      setGabimi(true);
      setDukeMarre(null);
    }
  }

  async function shtoTeTjera() {
    prekja.lehte();
    await presentPermissionsPicker(["photo"]).catch(() => {});
    void lexo();
  }

  return (
    <FlatList
      bounces={false}
      overScrollMode="never"
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + hapesira.xl }}
      data={fotot ?? []}
      keyExtractor={(id) => id}
      numColumns={KOLONAT}
      ListHeaderComponent={
        <View style={styles.koka}>
          <Text style={styles.teksti}>{t("fototELejuara.teksti")}</Text>
          <Butoni
            titulli={t("fototELejuara.teTjera")}
            varianti="dytesor"
            ikona={ikonat.foto}
            onPress={() => void shtoTeTjera()}
          />
          {gabimi ? (
            <Text style={styles.gabimi} accessibilityRole="alert">
              {t("fototELejuara.gabimi")}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        gabimi ? undefined : fotot === null ? (
          <ActivityIndicator color={ngjyrat.ari} style={styles.bosh} />
        ) : (
          <Text style={[styles.teksti, styles.bosh]}>
            {t("fototELejuara.bosh")}
          </Text>
        )
      }
      renderItem={({ item, index }) => (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={t("fototELejuara.foto", { numri: index + 1 })}
          accessibilityState={{ busy: dukeMarre === item }}
          onPress={() => void zgjidh(item)}
          style={({ pressed }) => [styles.foto, pressed && styles.shtypur]}
        >
          <Image
            source={{ uri: item }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            recyclingKey={item}
          />
          {dukeMarre === item ? (
            <View style={styles.dukeMarre}>
              <ActivityIndicator color="#FFFFFF" />
            </View>
          ) : null}
        </Pressable>
      )}
    />
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    koka: {
      gap: hapesira.md,
      padding: hapesira.lg,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
    gabimi: {
      color: ngjyrat.rrezik,
      fontSize: 14,
      fontWeight: "600",
    },
    bosh: {
      marginTop: hapesira.xl,
      paddingHorizontal: hapesira.lg,
      textAlign: "center",
    },
    foto: {
      width: `${100 / KOLONAT}%`,
      aspectRatio: 1,
      borderWidth: 1,
      borderColor: ngjyrat.sfondi,
      overflow: "hidden",
    },
    shtypur: {
      opacity: 0.7,
    },
    dukeMarre: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(0,0,0,0.45)",
    },
  });
