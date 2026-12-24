import { Stack } from "expo-router";
import { paTurbullim } from "../../../components/ButoniKthehu";

// Ballina ka kokën e vet (logoja dhe përshëndetja), pa header-in e stack-ut.
export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false, ...paTurbullim }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
