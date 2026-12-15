import { Tabs } from "expo-router/js-tabs";
import { useTema } from "../context/TemaContext";
import ShiritiMeKoder, { type Tabi } from "./ShiritiMeKoder";

// Pesë tab-et e një roli. Kodra e shiritit rrëshqet te tab-i i hapur.
export default function Tabet({ tabet }: { tabet: Tabi[] }) {
  const { ngjyrat } = useTema();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: ngjyrat.sfondi },
      }}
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
