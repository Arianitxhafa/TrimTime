import { Stack } from "expo-router";
import { paTurbullim } from "../../../components/ButoniKthehu";

// Dyqani ka kokën e vet (kërkimi dhe "Porositë"), pa header-in e stack-ut.
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false, ...paTurbullim }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
