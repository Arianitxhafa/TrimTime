import { Children, type ReactNode } from "react";
import { View } from "react-native";

type Props = {
  children: ReactNode;
  // Mbeten për pajtueshmëri me ekranet; elementet nuk animohen më.
  vonesa?: number;
  hapi?: number;
};

// Elementet e një ekrani, secili në mbështjellësin e vet. Pa animacion hyrjeje: ekranet janë statike.
export default function HyrjaMeRadhe({ children }: Props) {
  return (
    <>
      {Children.toArray(children).map((femija, i) => (
        <View key={i}>{femija}</View>
      ))}
    </>
  );
}
