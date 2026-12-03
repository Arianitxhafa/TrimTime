import { Stack } from "expo-router";
import { useTema } from "../../../context/TemaContext";

// Ballina ka kokën e vet (logoja dhe përshëndetja), pa header-in e stack-ut.
export default function Layout() {
  const { ngjyrat } = useTema();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: ngjyrat.sfondiIPlote,
          backgroundImage: ngjyrat.sfondiImazh,
        },
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
