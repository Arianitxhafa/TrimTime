import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { t as perkthe } from "i18next";
import Constants from "expo-constants";
import { router, Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { kerkoStafin } from "../api/stafi";
import { merrHyrjenSiStaf } from "../lib/hyrjaSiStaf";
import { useEffect, useRef } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { klientiIQuery, MOSHA_E_CACHE, ruajtesiICache } from "../api/klienti";
import { useLokaliIm } from "../api/lokalet";
import { kthimiPaXham, paTurbullim } from "../components/ButoniKthehu";
import ShiritiOffline from "../components/ShiritiOffline";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { useDitaERe } from "../hooks/useDitaERe";
import { useEmratAnglisht } from "../hooks/useEmratAnglisht";
import { useGjuhaNeProfil } from "../hooks/useGjuhaNeProfil";
import { PreferencatProvider, usePreferencat } from "../context/PreferencatContext";
import { ShportaProvider, useShporta } from "../context/ShportaContext";
import { TemaProvider, useTema } from "../context/TemaContext";
import { useModiAktiv } from "../hooks/useModiAktiv";
import { useNjoftimetEPrekura } from "../hooks/useNjoftimetEPrekura";
import { pyetPerNjoftimet } from "../lib/lejaENjoftimeve";
import { hiqKujtesatEVjetra } from "../lib/kujtesat";
import { regjistroNjoftimetPush } from "../lib/njoftimetPush";
import { shkronjat } from "../theme";

const MODALI = { presentation: "modal" } as const;

SplashScreen.preventAutoHideAsync().catch(() => {});

// Kur një ekran prishet gjatë vizatimit, në vend të ekranit të bardhë del ky mesazh me "Provo përsëri".
// Është jashtë provider-ëve të temës, ndaj ngjyrat janë ato e kuqja e shtyllës + e zeza të Studios.
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: "#121212", alignItems: "center", justifyContent: "center", padding: 32, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: "800", color: "#FFFFFF", textAlign: "center" }}>{perkthe("gabimi.titulli")}</Text>
      <Text style={{ fontSize: 16, color: "#CFCCC6", textAlign: "center", lineHeight: 22 }}>{perkthe("gabimi.teksti")}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{ marginTop: 12, backgroundColor: "#E03A3A", borderRadius: 26, paddingHorizontal: 28, paddingVertical: 14 }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "700" }}>{perkthe("gabimi.provo")}</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  // Shkronjat janë ato të sistemit (SF Pro në iPhone), si në aplikacionet e Apple: s'ka çfarë të ngarkohet.
  return (
    <TemaProvider>
      <PreferencatProvider>
        {/* Cache-i ruhet në telefon: pa internet shfaqen të dhënat e fundit (deri në një ditë). */}
        <PersistQueryClientProvider
          client={klientiIQuery}
          persistOptions={{
            persister: ruajtesiICache,
            maxAge: MOSHA_E_CACHE,
            buster: Constants.expoConfig?.version ?? "1",
          }}
          // Të dhënat e ruajtura shfaqen menjëherë, por merren sërish në çdo hapje: ndryshe, kush e
          // mbyll dhe e hap aplikacionin brenda një minute do të shihte p.sh. "Në pritje" pas konfirmimit.
          onSuccess={() => void klientiIQuery.invalidateQueries()}
        >
          <AuthProvider>
            <ShportaProvider>
              <Navigimi />
            </ShportaProvider>
          </AuthProvider>
        </PersistQueryClientProvider>
      </PreferencatProvider>
    </TemaProvider>
  );
}

function Navigimi() {
  const { t } = useTranslation();
  const { ngjyrat, eshteErret } = useTema();
  const { sesioni, ngarkohet, profiliNgarkohet } = useAuth();
  const { onboardingIPare } = usePreferencat();
  const modi = useModiAktiv();
  useGjuhaNeProfil();
  useDitaERe();
  useEmratAnglisht(sesioni !== null);
  // Pas hyrjes duhet ditur nëse llogaria është staf i Studio Burimit, para se të zgjidhen tab-et.
  const lokaliIm = useLokaliIm();
  // Pa internet dhe pa të dhëna të ruajtura kërkesa pret ("paused"): aplikacioni hapet si klient.
  const pritetRoli = sesioni !== null && ((lokaliIm.isPending && lokaliIm.fetchStatus !== "paused") || profiliNgarkohet);
  const gati = !ngarkohet && !pritetRoli;

  useEffect(() => {
    if (gati) SplashScreen.hideAsync().catch(() => {});
  }, [gati]);

  useEffect(() => {
    void hiqKujtesatEVjetra();
  }, []);

  // Pas çdo hyrjeje (dhe kur hapet aplikacioni me llogari brenda) pyetet për njoftimet: dritarja e
  // sistemit kur s'është pyetur ende; kur janë fikur më parë, pyetje që hap Cilësimet (iOS/Android
  // nuk e tregojnë dritaren e sistemit më shumë se një herë). Asgjë kur janë të lejuara.
  const perdoruesiPerNjoftime = gati ? sesioni?.user.id : undefined;
  useEffect(() => {
    if (!perdoruesiPerNjoftime) return;
    // Pak pas hyrjes, që pyetja të dalë mbi Ballinën dhe jo mbi splash screen-in.
    // Pastaj, kur njoftimet lejohen, telefoni ruan adresën e vet për njoftimet push nga serveri.
    const k = setTimeout(
      () =>
        void pyetPerNjoftimet(perdoruesiPerNjoftime)
          .catch(() => {})
          .then(regjistroNjoftimetPush)
          .catch(() => {}),
      800,
    );
    return () => clearTimeout(k);
  }, [perdoruesiPerNjoftime]);

  // Kush hyri ose u regjistrua si staf pa qenë ende në staf: pronarit i shkon kërkesa dhe hapet ekrani
  // me gjendjen e saj. Kur kërkesa dështon (p.sh. pa internet), dërgohet nga butoni i atij ekrani.
  useEffect(() => {
    if (!perdoruesiPerNjoftime || !merrHyrjenSiStaf() || modi === "biznes") return;
    void kerkoStafin()
      .catch(() => null)
      .then((gjendja) => {
        if (gjendja !== "staf") router.push("/bashkohu");
      });
  }, [perdoruesiPerNjoftime, modi]);

  // Njoftimet e prekura hapin ekranin e tyre pasi përdoruesi ka hyrë.
  useNjoftimetEPrekura(!ngarkohet && sesioni !== null);

  // Të dhënat e një llogarie nuk duhet t'i shohë llogaria tjetër. Cache-i pastrohet vetëm kur
  // largohet një përdorues që ishte brenda; pas hyrjes do të fshiheshin query-t që sapo kanë nisur.
  const { pastro: pastroShporten } = useShporta();
  const perdoruesiId = sesioni?.user.id;
  const perdoruesiIMeParshem = useRef(perdoruesiId);
  useEffect(() => {
    const iMeParshmi = perdoruesiIMeParshem.current;
    perdoruesiIMeParshem.current = perdoruesiId;
    if (iMeParshmi !== undefined && iMeParshmi !== perdoruesiId) {
      klientiIQuery.clear();
      pastroShporten();
    }
  }, [perdoruesiId, pastroShporten]);

  // Splash screen-i mbetet derisa të dihet nëse përdoruesi ka hyrë dhe çfarë roli ka.
  if (!gati) return null;

  const kaHyre = sesioni !== null;

  // Stack.Protected ridrejton nga ekranet që nuk lejohen. Që nga SDK 58, pa `redirectTo` Expo Router
  // shkon te route-i i parë i lejuar; për ekranet e hyrjes ai duhet të jetë "/hyrja".
  const hyrjaPerTeLejuarit = !onboardingIPare ? "/onboarding" : "/hyrja";
  return (
    <>
      <StatusBar style={eshteErret ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: ngjyrat.sfondi },
          headerTintColor: ngjyrat.ari,
          headerTitleStyle: { color: ngjyrat.teksti, ...shkronjat.titullBold, fontSize: 19 },
          headerShadowVisible: false,
          // Në iOS 26+ SDK 58 i bën header-at transparentë dhe përmbajtja hyn poshtë tyre.
          headerTransparent: false,
          headerBackButtonDisplayMode: "minimal",
          ...kthimiPaXham,
          ...paTurbullim,
          contentStyle: { backgroundColor: ngjyrat.sfondi },
        }}
      >
        <Stack.Protected guard={!onboardingIPare} redirectTo={kaHyre ? "/" : "/hyrja"}>
          <Stack.Screen name="onboarding" options={{ headerShown: false, animation: "fade" }} />
        </Stack.Protected>

        <Stack.Protected guard={onboardingIPare && !kaHyre} redirectTo={onboardingIPare ? "/" : "/onboarding"}>
          {/* Hyrja → regjistrimi / verifikimi / rivendosja, në të njëjtin stack. */}
          <Stack.Screen name="hyrja" options={{ headerShown: false, animation: "fade" }} />
          <Stack.Screen name="regjistrimi" options={{ headerShown: false, animation: "fade" }} />
          <Stack.Screen name="verifiko" options={{ headerShown: false, animation: "fade" }} />
          <Stack.Screen name="rivendos-me-kod" options={{ headerShown: false, animation: "fade" }} />
        </Stack.Protected>

        <Stack.Protected guard={onboardingIPare && kaHyre} redirectTo={hyrjaPerTeLejuarit}>
          <Stack.Screen name="index" options={{ headerShown: false }} />

          <Stack.Protected guard={modi === "klient"} redirectTo="/sot">
            <Stack.Screen name="(klient)" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen name="rezervo/[lokaliId]" options={{ title: t("rezervimi.titulli"), ...MODALI }} />
            {/* Rezervimi sipas berberit: profili me shërbimet, pastaj orari me statuse. */}
            <Stack.Screen name="rezervo/berberet" options={{ title: "" }} />
            <Stack.Screen name="asistenti" options={{ title: t("asistenti.titulli") }} />
            <Stack.Screen name="rezervo/berberi/[id]" options={{ title: t("rezervimi.profiliIBerberit") }} />
            <Stack.Screen name="rezervo/orari" options={{ title: t("rezervimi.orariTitulli") }} />
            <Stack.Screen name="riplanifiko/[id]" options={{ title: t("terminetEMia.ndryshoTitulli") }} />
            <Stack.Screen name="vlereso/[terminiId]" options={{ title: "", ...MODALI }} />
            <Stack.Screen name="kartat" options={{ title: t("profili.kartat") }} />
            {/* Harta me rrugën deri te Studio; "Nis rrugën" hap Apple Maps ose Google Maps. */}
            <Stack.Screen name="harta" options={{ headerShown: false }} />
            {/* Dyqani: produkti, shporta dhe porositë e mia (merren dhe paguhen në Studio). */}
            <Stack.Screen name="produkti/[id]" options={{ title: "", ...MODALI }} />
            <Stack.Screen name="shporta" options={{ title: t("dyqani.shporta"), ...MODALI }} />
            <Stack.Screen name="porosite" options={{ title: t("dyqani.porositeEMia") }} />
          </Stack.Protected>

          <Stack.Protected guard={modi === "biznes"} redirectTo="/ballina">
            <Stack.Screen name="(biznes)" options={{ headerShown: false, animation: "fade" }} />
            <Stack.Screen name="termini/[id]" options={{ title: t("termini.titulli") }} />
            <Stack.Screen name="termini/zhvendos" options={{ title: t("zhvendos.titulli"), ...MODALI }} />
            <Stack.Screen name="klienti/[celesi]" options={{ title: "" }} />
            <Stack.Screen name="menaxho/analitika" options={{ title: t("analitika.titulli") }} />
            <Stack.Screen name="menaxho/berberi/[id]" options={{ title: t("berberi.orariIm") }} />
            <Stack.Screen name="shto" options={{ title: t("terminIRi.titulli"), ...MODALI }} />
            <Stack.Screen name="menaxho/info" options={{ title: t("info.titulli") }} />
            <Stack.Screen name="menaxho/orari" options={{ title: t("orari.titulli") }} />
            <Stack.Screen name="menaxho/sherbimet" options={{ title: t("sherbimet.titulli") }} />
            <Stack.Screen name="menaxho/sherbimi" options={{ title: "", ...MODALI }} />
            <Stack.Screen name="menaxho/stafi" options={{ title: t("stafi.titulli") }} />
            <Stack.Screen name="menaxho/promocionet" options={{ title: t("promocionet.titulli") }} />
            <Stack.Screen name="menaxho/promocioni" options={{ title: "", ...MODALI }} />
            <Stack.Screen name="menaxho/besnikeria" options={{ title: t("besnikeria.titulli") }} />
            <Stack.Screen name="menaxho/portofoli" options={{ title: t("portofoli.titulli") }} />
            <Stack.Screen name="menaxho/qr" options={{ title: t("qr.titulli") }} />
            <Stack.Screen name="menaxho/produktet" options={{ title: t("dyqani.produktet") }} />
            <Stack.Screen name="menaxho/produkti" options={{ title: "", ...MODALI }} />
            <Stack.Screen name="menaxho/porosite" options={{ title: t("dyqani.porosite") }} />
          </Stack.Protected>

          {/* Koka është e vetë faqes: mbi foto, header-i i iOS linte një brez të turbullt. */}
          <Stack.Screen name="lokali/[id]" options={{ headerShown: false }} />
          {/* Berberi pa anëtarësi: kërkesa te pronari; pasi pranohet, kalon te pjesa e biznesit. */}
          <Stack.Screen name="bashkohu" options={{ title: "", ...MODALI }} />
          <Stack.Screen name="vleresimet/[lokaliId]" options={{ title: t("vleresimet.titulli") }} />
          <Stack.Screen name="skano" options={{ headerShown: false, presentation: "fullScreenModal", animation: "fade" }} />

          {/* Vetëm fotot që klienti i ka lejuar; hapet kur zgjedh një foto me leje të kufizuar. */}
          <Stack.Screen name="fotot" options={{ title: t("fototELejuara.titulli"), ...MODALI }} />

          <Stack.Screen name="profili-im" options={{ title: t("profili.teDhenat") }} />
          <Stack.Screen name="ndrysho-fjalekalimin" options={{ title: t("cilesimetKlient.fjalekalimi") }} />
        </Stack.Protected>

        {/* Lidhja e rivendosjes së fjalëkalimit hapet nga email-i, me ose pa sesion. */}
        <Stack.Screen name="fjalekalimi-i-ri" options={{ headerShown: false, animation: "fade" }} />
        {/* Politika e privatësisë: e hapur me ose pa llogari (App Store e kërkon). */}
        <Stack.Screen name="privatesia" options={{ title: t("privatesia.titulli") }} />
      </Stack>
      {/* Pas Stack-ut, që të dalë mbi çdo ekran. */}
      <ShiritiOffline />
    </>
  );
}
