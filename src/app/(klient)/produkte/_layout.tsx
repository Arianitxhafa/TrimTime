import { Stack } from "expo-router";
import { useTema } from "../../../context/TemaContext";

// Dyqani ka kokën e vet (kërkimi dhe "Porositë"), pa header-in e stack-ut.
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
