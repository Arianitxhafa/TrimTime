import type { Stack } from "expo-router";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";
import { useTema } from "../context/TemaContext";
import { ngjyratErrta } from "../theme";
import Ikona, { ikonat } from "./Ikona";

type Opsionet = Exclude<NonNullable<ComponentProps<typeof Stack>["screenOptions"]>, (...args: never[]) => unknown>;

function kthehu() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

// E njëjta shigjetë në çdo faqe: madhësia, forma dhe e kuqja e Studios. Mbi foto, që është gjithmonë e
// errët, përdoret e kuqja e temës së errët, që të duket edhe në temën e çelët.
export function ButoniKthehu({ onPress = kthehu, mbiFoto = false }: { onPress?: () => void; mbiFoto?: boolean }) {
  const { ngjyrat } = useTema();
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("harta.kthehu")}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.butoni, pressed && styles.shtypur]}
    >
      <Ikona emri={ikonat.majtas} madhesia={22} ngjyra={mbiFoto ? ngjyratErrta.ari : ngjyrat.ari} />
    </Pressable>
  );
}

// Në iOS 26+ sistemi i vë butonit të kthimit një rreth prej xhami. Ky është i njëjti buton pa të;
// në Android dhe web e njëjta shigjetë vjen nga headerLeft (opsioni i parë vlen vetëm për iOS).
// Të gjitha faqet e stack-ut kryesor hapen mbi tab-et, ndaj e kanë gjithmonë: edhe modalet, edhe kur
// faqja u hap nga një lidhje dhe s'ka ku të kthehet (atëherë shkon te fillimi).
export const kthimiPaXham: Opsionet = {
  headerLeft: () => <ButoniKthehu />,
  unstable_headerLeftItems: () => [
    {
      type: "custom",
      hidesSharedBackground: true,
      element: <ButoniKthehu />,
    },
  ],
};

// iOS 26+ e turbullon vetë përmbajtjen nën header dhe në skajet e listave. Ne nuk e duam askund.
export const paTurbullim: Opsionet = {
  scrollEdgeEffects: { top: "hidden", bottom: "hidden", left: "hidden", right: "hidden" },
};

const styles = StyleSheet.create({
  butoni: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  shtypur: {
    opacity: 0.6,
  },
});
