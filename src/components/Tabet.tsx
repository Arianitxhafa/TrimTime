import { Tabs } from "expo-router/js-tabs";
import { useTema } from "../context/TemaContext";
import { SfondiIOres } from "./ZonaEOres";
import ShiritiMeKoder, { type Tabi } from "./ShiritiMeKoder";

// Pesë tab-et e një roli. Kodra e shiritit rrëshqet te tab-i i hapur.
// `meFoto`: tab-i që fillon me foto deri lart; ai e rregullon vetë sfondin pas orës.
export default function Tabet({ tabet, meFoto }: { tabet: Tabi[]; meFoto?: string }) {
  const { ngjyrat } = useTema();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: ngjyrat.sfondi },
      }}
      screenLayout={({ children, route }) => (
        <>
          {children}
          {route.name === meFoto ? null : <SfondiIOres />}
        </>
      )}
      tabBar={({ state, emitter, navigateToTab }) => (
        <ShiritiMeKoder
          state={state}
          emitter={emitter}
          navigateToTab={navigateToTab}
          tabet={tabet}
        />
      )}
    >
      {tabet.map((tab) => (
        <Tabs.Screen
          key={tab.emri}
          name={tab.emri}
          options={{ title: tab.titulli }}
        />
      ))}
    </Tabs>
  );
}
