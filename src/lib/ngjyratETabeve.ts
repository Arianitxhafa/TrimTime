// Çdo tab ka ngjyrën e vet: rrethi i tab-it aktiv në shiritin poshtë dhe drita e sfondit të faqes së
// tij marrin të njëjtën ngjyrë. Renditja ndjek renditjen e tab-eve (klienti dhe stafi).
export const NGJYRAT_E_TABEVE = [
  "#E0528A",
  "#D8B23E",
  "#2BB3A3",
  "#4C7DF0",
  "#9B6BE8",
] as const;

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

// Sfondi i errët i një faqeje me dritë në ngjyrën e tab-it (lart djathtas, poshtë dhe pak majtas),
// si gradient CSS për `backgroundImage`.
export function sfondiMeDrite(hex: string): string {
  const [r, g, b] = rgb(hex);
  const c = (a: number) => `rgba(${r},${g},${b},${a})`;
  return [
    `radial-gradient(circle at 92% 0%, ${c(0.6)} 0%, ${c(0.22)} 25%, ${c(0)} 50%)`,
    `radial-gradient(circle at 40% 112%, ${c(0.75)} 0%, ${c(0.36)} 28%, ${c(0)} 64%)`,
    `radial-gradient(circle at 0% 55%, ${c(0.25)} 0%, ${c(0)} 45%)`,
    "linear-gradient(180deg, #0E0D12 0%, #15141B 55%, #1C1B24 100%)",
  ].join(", ");
}
