import { Redirect } from "expo-router";

// Në web zgjedhësi i shfletuesit jep vetëm foton e zgjedhur; ky ekran duhet vetëm në telefon.
export default function Fotot() {
  return <Redirect href="/" />;
}
