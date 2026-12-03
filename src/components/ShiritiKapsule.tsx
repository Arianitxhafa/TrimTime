import type { BottomTabBarProps } from "expo-router/tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTema } from "../context/TemaContext";
import { prekja } from "../lib/prekja";
import { shkronjat } from "../theme";

// Shiriti poshtë si te dizajni: kapsulë e zezë që noton mbi faqe. Tab-i aktiv është kapsulë e bardhë
// me ikonën në rreth me ngjyrë dhe emrin; tab-et e tjera janë rrathë të errët me ikonë të bardhë.
export default function ShiritiKapsule({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { ngjyrat } = useTema();

  return (
    <View
      style={[styles.mbajtesi, { bottom: insets.bottom + 8 }]}
      pointerEvents="box-none"
    >
      <View style={styles.kapsula} role="tablist">
        {state.routes.map((ruta, i) => {
          const { options } = descriptors[ruta.key];
          const iZgjedhur = i === state.index;
          const titulli = options.title ?? ruta.name;
          const numri = options.tabBarBadge;
          const kaNumer = numri !== undefined && numri !== "" && numri !== 0;
          return (
            <Pressable
              key={ruta.key}
              role="tab"
              accessibilityRole="tab"
              accessibilityState={{ selected: iZgjedhur }}
              accessibilityLabel={titulli}
              onPress={() => {
                const ngjarja = emitter.emit({
                  type: "tabPress",
                  target: ruta.key,
                  canPreventDefault: true,
                });
                if (!iZgjedhur && !ngjarja.defaultPrevented) {
                  prekja.zgjedhje();
                  navigateToTab(ruta.key);
                }
              }}
              onLongPress={() =>
                emitter.emit({ type: "tabLongPress", target: ruta.key })
              }
              style={iZgjedhur ? styles.aktiv : styles.rrethi}
            >
              {iZgjedhur ? (
                <>
                  <View
                    style={[
                      styles.rrethiIkones,
                      { backgroundColor: ngjyrat.theksi },
                    ]}
                  >
                    {options.tabBarIcon?.({
                      focused: true,
                      color: "#FFFFFF",
                      size: 20,
                    })}
                  </View>
                  <Text
                    style={[styles.titulli, { color: ngjyrat.theksi }]}
                    numberOfLines={1}
                  >
                    {titulli}
                  </Text>
                </>
              ) : (
                options.tabBarIcon?.({
                  focused: false,
                  color: "#FFFFFF",
                  size: 21,
                })
              )}
              {kaNumer ? (
                <View
                  style={[
                    styles.distinktivi,
                    { backgroundColor: ngjyrat.theksi },
                  ]}
                >
                  <Text style={styles.distinktiviTeksti}>{numri}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mbajtesi: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  kapsula: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 6,
    borderRadius: 36,
    backgroundColor: "#111111",
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  rrethi: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#2A2A2C",
    alignItems: "center",
    justifyContent: "center",
  },
  aktiv: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    paddingLeft: 5,
    paddingRight: 14,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    maxWidth: 140,
  },
  rrethiIkones: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  titulli: {
    ...shkronjat.etiketeBold,
    fontSize: 14,
    flexShrink: 1,
  },
  distinktivi: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },
  distinktiviTeksti: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});
