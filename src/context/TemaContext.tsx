import AsyncStorage from "@react-native-async-storage/async-storage";
import { Appearance, Platform } from "react-native";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ngjyratCelta,
  ngjyratErrta,
  statusetMetaCelta,
  statusetMetaErrta,
  type Ngjyrat,
  type StatusetMeta,
} from "../theme";

export type ZgjedhjaTemes = "celet" | "erret";

const CELESI_RUAJTJES = "trimtime.tema";

type VleraKontekstit = {
  zgjedhja: ZgjedhjaTemes;
  ndryshoZgjedhjen: (zgjedhja: ZgjedhjaTemes) => void;
  eshteErret: boolean;
  ngjyrat: Ngjyrat;
  statusetMeta: StatusetMeta;
};

const TemaContext = createContext<VleraKontekstit | null>(null);

function eshteZgjedhjeEVlefshme(vlera: string | null): vlera is ZgjedhjaTemes {
  return vlera === "celet" || vlera === "erret";
}

export function TemaProvider({ children }: { children: ReactNode }) {
  // Pamja e errët është parazgjedhja; te Cilësimet zgjidhet "E çelët" ose "E errët".
  // Një "sistemi" i ruajtur më parë nuk vlen më, ndaj kthehet në të errëtën.
  const [zgjedhja, setZgjedhja] = useState<ZgjedhjaTemes>("erret");
  const [ngarkuar, setNgarkuar] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CELESI_RUAJTJES)
      .then((vlera) => {
        if (eshteZgjedhjeEVlefshme(vlera)) setZgjedhja(vlera);
      })
      .catch(() => {})
      .finally(() => setNgarkuar(true));
  }, []);

  const eshteErret = zgjedhja === "erret";

  // Pamja e sistemit ndjek temën e aplikacionit: kështu shiriti Liquid Glass, tastiera dhe dritaret e
  // iOS janë të çelëta kur aplikacioni është i çelët, edhe nëse telefoni është në Dark Mode (përndryshe
  // xhami i shiritit del i errët dhe ikonat çokollatë nuk shihen).
  useEffect(() => {
    if (Platform.OS !== "web") Appearance.setColorScheme(eshteErret ? "dark" : "light");
  }, [eshteErret]);

  const vlera = useMemo<VleraKontekstit>(
    () => ({
      zgjedhja,
      ndryshoZgjedhjen: (e) => {
        setZgjedhja(e);
        AsyncStorage.setItem(CELESI_RUAJTJES, e).catch(() => {});
      },
      eshteErret,
      ngjyrat: eshteErret ? ngjyratErrta : ngjyratCelta,
      statusetMeta: eshteErret ? statusetMetaErrta : statusetMetaCelta,
    }),
    [zgjedhja, eshteErret],
  );

  // Pa këtë, ekrani do të shfaqej për një çast me temën e gabuar para se të lexohet zgjedhja.
  if (!ngarkuar) return null;

  return <TemaContext.Provider value={vlera}>{children}</TemaContext.Provider>;
}

export function useTema(): VleraKontekstit {
  const vlera = useContext(TemaContext);
  if (!vlera) {
    throw new Error("useTema duhet përdorur brenda TemaProvider");
  }
  return vlera;
}

// Krijon stilet nga ngjyrat e temës aktive dhe i rindërton vetëm kur ndërrohet tema.
// `krijo` duhet të jetë funksion jashtë komponentit që thërret StyleSheet.create.
export function useStilet<T>(krijo: (ngjyrat: Ngjyrat) => T): T {
  const { ngjyrat } = useTema();
  return useMemo(() => krijo(ngjyrat), [krijo, ngjyrat]);
}
