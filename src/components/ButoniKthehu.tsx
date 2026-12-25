import type { Stack } from "expo-router";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, type ColorValue } from "react-native";
import Ikona, { ikonat } from "./Ikona";

type Opsionet = Exclude<NonNullable<ComponentProps<typeof Stack>["screenOptions"]>, (...args: never[]) => unknown>;

function kthehu() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export function ButoniKthehu({ ngjyra, onPress = kthehu }: { ngjyra: ColorValue; onPress?: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("harta.kthehu")}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.butoni, pressed && styles.shtypur]}
    >
      <Ikona emri={ikonat.majtas} madhesia={22} ngjyra={ngjyra} />
    </Pressable>
  );
}

// Në iOS 26+ sistemi i vë butonit të kthimit një rreth prej xhami. Ky është i njëjti buton pa të;
// në Android dhe web mbetet butoni i zakonshëm (opsioni vlen vetëm për iOS).
// Të gjitha faqet e stack-ut kryesor hapen mbi tab-et, ndaj e kanë gjithmonë: edhe modalet, edhe kur
// faqja u hap nga një lidhje dhe s'ka ku të kthehet (atëherë shkon te fillimi).
export const kthimiPaXham: Opsionet = {
  unstable_headerLeftItems: ({ tintColor }) => [
    {
      type: "custom",
      hidesSharedBackground: true,
      element: <ButoniKthehu ngjyra={tintColor ?? "#FFFFFF"} />,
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
