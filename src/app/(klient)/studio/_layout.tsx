import { Stack } from "expo-router";
import { useTema } from "../../../context/TemaContext";

// Tab-i Rezervo ka kokën e vet ("Zgjidh berberin tënd"), pa header-in e stack-ut.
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
