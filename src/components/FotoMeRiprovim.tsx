import { Image, type ImageProps } from "expo-image";
import { useEffect, useRef, useState } from "react";

const PROVAT_MAX = 4;
const PRITJA_MS = 1200;

// Një foto që nuk u shkarkua (rrjet i dobët) mbetej kuti bosh derisa mbyllej aplikacioni. Këtu
// provohet sërish vetë, çdo herë pas pak më shumë kohe.
export default function FotoMeRiprovim(props: Omit<ImageProps, "onError">) {
  const [prova, setProva] = useState(0);
  const pritja = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pritja.current) clearTimeout(pritja.current);
    },
    [],
  );

  function riprovo() {
    if (prova >= PROVAT_MAX) return;
    if (pritja.current) clearTimeout(pritja.current);
    pritja.current = setTimeout(
      () => setProva(prova + 1),
      PRITJA_MS * (prova + 1),
    );
  }

  // Çelësi i ri e ngarkon foton nga fillimi.
  return <Image key={prova} {...props} onError={riprovo} />;
}
