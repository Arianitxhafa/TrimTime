import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import type { Produkti } from "../api/dyqani";
import { useTema } from "../context/TemaContext";
import { shishjaEProduktit } from "../lib/fotoEProduktit";
import FotoMeRiprovim from "./FotoMeRiprovim";
import Ikona, { ikonat, type EmriIkones } from "./Ikona";

type Props = {
  produkti: Pick<Produkti, "emri" | "foto_url"> | null | undefined;
  // Fotoja e sapozgjedhur nga pronari, para se të ruhet.
  uri?: string | null;
  madhesiaEIkones: number;
  ikona?: EmriIkones;
};

// Fotoja e një produkti, e vendosur brenda kutisë së ekranit: ajo e ngarkuar nga pronari, përndryshe
// shishja Gabri me sfond të bardhë, përndryshe një ikonë.
export default function FotoEProduktit({
  produkti,
  uri,
  madhesiaEIkones,
  ikona = ikonat.dhurate,
}: Props) {
  const { ngjyrat } = useTema();
  const eNgarkuar = uri ?? produkti?.foto_url;
  const shishja = produkti ? shishjaEProduktit(produkti.emri) : null;

  if (eNgarkuar) {
    return (
      <Image
        source={{ uri: eNgarkuar }}
        style={styles.foto}
        contentFit="contain"
        transition={200}
      />
    );
  }
  if (shishja) {
    return (
      <View style={styles.sfondiIBardhe}>
        <FotoMeRiprovim source={shishja} style={styles.shishja} contentFit="contain" />
      </View>
    );
  }
  return (
    <Ikona
      emri={ikona}
      madhesia={madhesiaEIkones}
      ngjyra={ngjyrat.tekstiZbehte}
    />
  );
}

const styles = StyleSheet.create({
  foto: {
    width: "86%",
    height: "86%",
  },
  sfondiIBardhe: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  shishja: {
    width: "100%",
    height: "100%",
  },
});
