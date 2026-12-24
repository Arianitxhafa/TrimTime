import { Pressable, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { useTema } from "../context/TemaContext";

type Props = {
  value: boolean;
  onValueChange: (vlera: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

// Çelës ndezur/fikur i aplikacionit. Switch-i i sistemit në iOS 26+ bëhet prej xhami kur preket.
export default function Celesi({ value, onValueChange, disabled = false, accessibilityLabel }: Props) {
  const { ngjyrat } = useTema();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      aria-checked={value}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      style={[
        styles.shina,
        { backgroundColor: value ? ngjyrat.ari : ngjyrat.kufiri },
        disabled && styles.joAktiv,
      ]}
    >
      <Animated.View
        style={[
          styles.rrethi,
          {
            transform: [{ translateX: value ? 20 : 0 }],
            transitionProperty: "transform",
            transitionDuration: 150,
            transitionTimingFunction: "ease-out",
          },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shina: {
    width: 51,
    height: 31,
    borderRadius: 16,
    padding: 2,
    justifyContent: "center",
  },
  rrethi: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  joAktiv: {
    opacity: 0.5,
  },
});
