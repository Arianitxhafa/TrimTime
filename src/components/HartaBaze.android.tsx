import * as Location from "expo-location";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { WebView } from "react-native-webview";
import { FAQJA_E_HARTES } from "../lib/faqjaEHartes";
import { useTema } from "../context/TemaContext";

// E njëjta ndërfaqe si pjesa që përdorim nga react-native-maps, por me MapLibre brenda një WebView:
// në Android punon pa çelës dhe pa pagesë.
type Pika = { latitude: number; longitude: number };
type Zona = Pika & { latitudeDelta: number; longitudeDelta: number };
type Kufijte = { top: number; right: number; bottom: number; left: number };
type Kamera = {
  center: Pika;
  heading?: number;
  pitch?: number;
  zoom?: number;
  altitude?: number;
};

type HartaBaze = {
  animateCamera: (k: Kamera, o?: { duration?: number }) => void;
  animateToRegion: (z: Zona, kohezgjatja?: number) => void;
  fitToCoordinates: (
    pikat: Pika[],
    o?: { edgePadding?: Kufijte; animated?: boolean },
  ) => void;
};

type Props = {
  ref?: Ref<HartaBaze>;
  style?: StyleProp<ViewStyle>;
  initialRegion: Zona;
  mapType?: "hybrid" | "standard";
  showsUserLocation?: boolean;
  mapPadding?: Kufijte;
  onRegionChangeComplete?: (z: Zona, d: { isGesture: boolean }) => void;
  children?: ReactNode;
  // Vetëm për iOS; këtu nuk kanë efekt.
  userInterfaceStyle?: "dark" | "light";
  showsMyLocationButton?: boolean;
  showsCompass?: boolean;
  showsBuildings?: boolean;
  pitchEnabled?: boolean;
  tintColor?: string;
};

type Dergo = (funksioni: string, ...argumentet: unknown[]) => void;
const KonteksiIHartes = createContext<Dergo>(() => {});

function MapView({
  ref,
  style,
  initialRegion,
  mapType = "standard",
  showsUserLocation = false,
  mapPadding,
  onRegionChangeComplete,
  children,
}: Props) {
  const { ngjyrat } = useTema();
  const faqja = useRef<WebView<object>>(null);
  const gati = useRef(false);
  const radha = useRef<string[]>([]);
  const [fillimi] = useState(initialRegion);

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
      animateToRegion: (z, koha) => dergo("zona", z, koha ?? 500),
      fitToCoordinates: (pikat, o) =>
        dergo("perfshi", pikat, o?.edgePadding ?? null, o?.animated ?? true),
    }),
    [dergo],
  );

  useEffect(() => dergo("lloji", mapType), [dergo, mapType]);
  const { top = 0, right = 0, bottom = 0, left = 0 } = mapPadding ?? {};
  useEffect(
    () => dergo("hapesira", { top, right, bottom, left }),
    [dergo, top, right, bottom, left],
  );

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
  }, [dergo, showsUserLocation]);

  return (
    <View style={[{ overflow: "hidden" }, style]}>
      <WebView<object>
        ref={faqja}
        source={{ html: FAQJA_E_HARTES }}
        originWhitelist={["*"]}
        style={{ flex: 1, backgroundColor: ngjyrat.siperfaqja2 }}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        onMessage={({ nativeEvent }) => {
          const m = JSON.parse(nativeEvent.data) as
            | { lloji: "gati" }
            | { lloji: "zona"; zona: Zona; isGesture: boolean };
          if (m.lloji === "zona") {
            onRegionChangeComplete?.(m.zona, { isGesture: m.isGesture });
            return;
          }
          gati.current = true;
          const kodi = `window.harta.zona(${JSON.stringify(fillimi)},0);${radha.current.join("")}true;`;
          radha.current = [];
          faqja.current?.injectJavaScript(kodi);
        }}
      />
      <KonteksiIHartes.Provider value={dergo}>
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
  lineCap?: "round";
  lineJoin?: "round";
};

export function Polyline({
  coordinates,
  strokeColor,
  strokeWidth,
  lineDashPattern,
}: PropsEVijes) {
  const dergo = useContext(KonteksiIHartes);
  const id = useId();
  const vizat = JSON.stringify(lineDashPattern ?? null);
  useEffect(() => {
    dergo("vija", id, coordinates, strokeColor, strokeWidth, JSON.parse(vizat));
  }, [dergo, id, coordinates, strokeColor, strokeWidth, vizat]);
  useEffect(() => () => dergo("hiqVijen", id), [dergo, id]);
  return null;
}

type PropsEShenjuesit = {
  coordinate: Pika;
  anchor?: { x: number; y: number };
  tracksViewChanges?: boolean;
  children?: ReactNode;
};

// Gjilpëra vizatohet brenda faqes së hartës (pamja `children` është për iOS).
export function Marker({ coordinate }: PropsEShenjuesit) {
  const dergo = useContext(KonteksiIHartes);
  const { ngjyrat } = useTema();
  const { latitude, longitude } = coordinate;
  useEffect(
    () => dergo("gjilpera", { latitude, longitude }, ngjyrat.ari),
    [dergo, latitude, longitude, ngjyrat.ari],
  );
  return null;
}
