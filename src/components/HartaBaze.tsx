import * as Location from "expo-location";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { WebView } from "react-native-webview";
import { gjuhaAktuale } from "../i18n";
import { faqjaEHartes } from "../lib/faqjaEHartes";
import { paketaEHartes } from "../lib/paketaEHartes";
import { useTema } from "../context/TemaContext";

// Harta e aplikacionit në iOS dhe Android: MapLibre brenda një WebView (src/lib/faqjaEHartes.ts), pa
// çelës dhe pa pagesë, që pamja të jetë e njëjtë në të dy telefonat dhe të punojë në Expo Go.
type Pika = { latitude: number; longitude: number };
type Zona = Pika & { latitudeDelta: number; longitudeDelta: number };
type Kufijte = { top: number; right: number; bottom: number; left: number };
type Kamera = {
  center: Pika;
  heading?: number;
  pitch?: number;
  zoom?: number;
};

export type HartaBaze = {
  animateCamera: (k: Kamera, o?: { duration?: number }) => void;
  // Ndryshon vetëm drejtimin ose pjerrësinë, pa e lëvizur hartën.
  rrotullo: (k: { heading?: number; pitch?: number }) => void;
  animateToRegion: (z: Zona, kohezgjatja?: number) => void;
  fitToCoordinates: (
    pikat: Pika[],
    o?: { edgePadding?: Kufijte; animated?: boolean },
  ) => void;
};

// `drejtimi` 0 = veriu lart; `pjerresia` 0 = harta e sheshtë.
type DetajetELevizjes = {
  isGesture: boolean;
  drejtimi: number;
  pjerresia: number;
};

type Props = {
  ref?: Ref<HartaBaze>;
  style?: StyleProp<ViewStyle>;
  initialRegion: Zona;
  mapType?: "hybrid" | "standard";
  // Pika e kaltër e ndjekur nga vetë harta. Kur ekrani e ka vendndodhjen, jepet te `une`.
  showsUserLocation?: boolean;
  // Me `drejtimi` (gradë) pika bëhet shigjetë navigimi.
  une?: (Pika & { drejtimi?: number | null }) | null;
  mapPadding?: Kufijte;
  onRegionChangeComplete?: (z: Zona, d: DetajetELevizjes) => void;
  children?: ReactNode;
};

// Pa një adresë (origjinë) të vërtetë, MapLibre s'i nis punëtorët që vizatojnë rrugët dhe harta del
// bosh. Adresa nuk hapet: faqja vjen e gjitha nga aplikacioni.
const ADRESA_BAZE = "https://localhost/";

type Dergo = (funksioni: string, ...argumentet: unknown[]) => void;
type Konteksti = {
  dergo: Dergo;
  // Prekjet mbi vija, sipas çelësit të vijës; kthen funksionin që e heq.
  degjo: (celesi: string, onPress: () => void) => () => void;
};
const KonteksiIHartes = createContext<Konteksti>({
  dergo: () => {},
  degjo: () => () => {},
});

function MapView({
  ref,
  style,
  initialRegion,
  mapType = "standard",
  showsUserLocation = false,
  une,
  mapPadding,
  onRegionChangeComplete,
  children,
}: Props) {
  const { ngjyrat, eshteErret } = useTema();
  // Faqja ndërtohet një herë, me temën e hapjes; ndryshimet e mëvonshme dërgohen me "tema".
  const [html, setHtml] = useState<string | null>(null);
  const ndertoje = useEffectEvent((paketa: string | null) =>
    setHtml(faqjaEHartes(eshteErret, paketa, gjuhaAktuale() === "en")),
  );
  useEffect(() => {
    let aktiv = true;
    paketaEHartes().then((p) => {
      if (aktiv) ndertoje(p);
    });
    return () => {
      aktiv = false;
    };
  }, []);
  const faqja = useRef<WebView<object>>(null);
  const gati = useRef(false);
  const radha = useRef<string[]>([]);
  const zona = useRef(initialRegion);
  const prekjet = useRef(new Map<string, () => void>());
  // Kur sistemi e mbyll faqen (telefoni pa memorie), harta ndërtohet nga fillimi me gjithë përmbajtjen.
  const [brezi, setBrezi] = useState(0);
  // Rrethi i pritjes shihet derisa faqja e hartës të jetë gati.
  const [poHapet, setPoHapet] = useState(true);
  const rindertoje = () => {
    gati.current = false;
    setPoHapet(true);
    radha.current = [];
    setBrezi((b) => b + 1);
  };

  // Komandat para se harta të hapet ruhen dhe dërgohen me radhë.
  const dergo = useCallback<Dergo>((funksioni, ...argumentet) => {
    const kodi = `window.harta.${funksioni}(...${JSON.stringify(argumentet)});true;`;
    if (gati.current) faqja.current?.injectJavaScript(kodi);
    else radha.current.push(kodi);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      animateCamera: (k, o) => dergo("kamera", k, o?.duration ?? 500),
      rrotullo: (k) => dergo("rrotullo", k, 300),
      animateToRegion: (z, koha) => dergo("zona", z, koha ?? 500),
      fitToCoordinates: (pikat, o) =>
        dergo("perfshi", pikat, o?.edgePadding ?? null, o?.animated ?? true),
    }),
    [dergo],
  );

  const konteksti = useMemo<Konteksti>(
    () => ({
      dergo,
      degjo: (celesi, onPress) => {
        prekjet.current.set(celesi, onPress);
        return () => void prekjet.current.delete(celesi);
      },
    }),
    [dergo],
  );

  useEffect(
    () => dergo("tema", eshteErret ? "erret" : "celet"),
    [dergo, eshteErret, brezi],
  );
  useEffect(() => dergo("lloji", mapType), [dergo, mapType, brezi]);
  const { top = 0, right = 0, bottom = 0, left = 0 } = mapPadding ?? {};
  useEffect(
    () => dergo("hapesira", { top, right, bottom, left }),
    [dergo, top, right, bottom, left, brezi],
  );

  const { latitude, longitude, drejtimi = null } = une ?? {};
  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    dergo("une", { latitude, longitude }, drejtimi);
  }, [dergo, latitude, longitude, drejtimi, brezi]);

  useEffect(() => {
    if (!showsUserLocation) return;
    let aktiv = true;
    let ndjekja: Location.LocationSubscription | undefined;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 5 },
      ({ coords }) =>
        dergo("une", {
          latitude: coords.latitude,
          longitude: coords.longitude,
        }),
    )
      .then((n) => {
        if (aktiv) ndjekja = n;
        else n.remove();
      })
      .catch(() => {});
    return () => {
      aktiv = false;
      ndjekja?.remove();
    };
  }, [dergo, showsUserLocation, brezi]);

  return (
    <View
      key={brezi}
      style={[
        { overflow: "hidden", backgroundColor: ngjyrat.siperfaqja2 },
        style,
      ]}
    >
      {html !== null && (
        <WebView<object>
          ref={faqja}
          source={{ html, baseUrl: ADRESA_BAZE }}
          originWhitelist={["*"]}
          style={{ flex: 1, backgroundColor: ngjyrat.siperfaqja2 }}
          overScrollMode="never"
          scrollEnabled={false}
          bounces={false}
          contentInsetAdjustmentBehavior="never"
          onContentProcessDidTerminate={rindertoje}
          onRenderProcessGone={rindertoje}
          setSupportMultipleWindows={false}
          onMessage={({ nativeEvent }) => {
            const m = JSON.parse(nativeEvent.data) as
              | { lloji: "gati" }
              | { lloji: "prekje"; celesi: string }
              | ({ lloji: "zona"; zona: Zona } & DetajetELevizjes);
            if (m.lloji === "prekje") {
              prekjet.current.get(m.celesi)?.();
              return;
            }
            if (m.lloji === "zona") {
              zona.current = m.zona;
              onRegionChangeComplete?.(m.zona, m);
              return;
            }
            gati.current = true;
            setPoHapet(false);
            const kodi = `window.harta.zona(${JSON.stringify(zona.current)},0);${radha.current.join("")}true;`;
            radha.current = [];
            faqja.current?.injectJavaScript(kodi);
          }}
        />
      )}
      {poHapet && (
        <View style={[StyleSheet.absoluteFill, { justifyContent: "center" }]} pointerEvents="none">
          <ActivityIndicator size="large" color={ngjyrat.ari} />
        </View>
      )}
      <KonteksiIHartes.Provider value={konteksti}>
        {children}
      </KonteksiIHartes.Provider>
    </View>
  );
}

export default MapView;

type PropsEVijes = {
  coordinates: Pika[];
  strokeColor: string;
  strokeWidth: number;
  lineDashPattern?: number[];
  // Vijat me rend më të madh dalin mbi të tjerat.
  rendi?: number;
  onPress?: () => void;
};

export function Polyline({
  coordinates,
  strokeColor,
  strokeWidth,
  lineDashPattern,
  rendi = 0,
  onPress,
}: PropsEVijes) {
  const { dergo, degjo } = useContext(KonteksiIHartes);
  const id = useId();
  const vizat = JSON.stringify(lineDashPattern ?? null);
  const prekshme = Boolean(onPress);
  useEffect(() => {
    dergo(
      "vija",
      id,
      coordinates,
      strokeColor,
      strokeWidth,
      JSON.parse(vizat),
      rendi,
      prekshme,
    );
  }, [dergo, id, coordinates, strokeColor, strokeWidth, vizat, rendi, prekshme]);
  const prek = useEffectEvent(() => onPress?.());
  useEffect(
    () => (prekshme ? degjo(id, () => prek()) : undefined),
    [degjo, id, prekshme],
  );
  useEffect(() => () => dergo("hiqVijen", id), [dergo, id]);
  return null;
}

type PropsEShenjuesit = {
  coordinate: Pika;
  onPress?: () => void;
};

// Gjilpëra e Studios vizatohet brenda faqes së hartës.
export function Marker({ coordinate, onPress }: PropsEShenjuesit) {
  const { dergo, degjo } = useContext(KonteksiIHartes);
  const { ngjyrat } = useTema();
  const { latitude, longitude } = coordinate;
  useEffect(
    () => dergo("gjilpera", { latitude, longitude }, ngjyrat.ari),
    [dergo, latitude, longitude, ngjyrat.ari],
  );
  const prek = useEffectEvent(() => onPress?.());
  useEffect(() => degjo("gjilpera", () => prek()), [degjo]);
  return null;
}
