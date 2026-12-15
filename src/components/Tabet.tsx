import { Tabs } from "expo-router/js-tabs";
import { useTema } from "../context/TemaContext";
import ShiritiMePrerje, { type Tabi } from "./ShiritiMePrerje";

// Pesë tab-et e një roli. I treti është ai kryesor: butoni rrethor në mes të shiritit.
export default function Tabet({ tabet }: { tabet: Tabi[] }) {
  const { ngjyrat } = useTema();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: ngjyrat.sfondi },
      }}
      tabBar={({ state, emitter, navigateToTab }) => (
        <ShiritiMePrerje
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
