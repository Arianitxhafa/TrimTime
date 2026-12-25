import { gjuhaAktuale } from "../i18n/gjuha";

// Dhjetoret: me presje në shqip ("8,50"), me pikë në anglisht ("8.50").
const dhjetore = (numri: string) =>
  gjuhaAktuale() === "en" ? numri : numri.replace(".", ",");

// Çmimet ruhen në cent: 800 → "8 €", 850 → "8,50 €".
export function formatoCmimin(centa: number): string {
  const euro = centa / 100;
  const teksti = Number.isInteger(euro) ? String(euro) : dhjetore(euro.toFixed(2));
  return `${teksti} €`;
}

// Çmimi i një shërbimi siç është te lista e Studios: "5 €", ose "10 €, 15 €, 20 €" kur ka disa.
export function formatoCmiminESherbimit(s: {
  cmimi_centa: number;
  cmimet_tjera_centa?: number[] | null;
}): string {
  return [s.cmimi_centa, ...(s.cmimet_tjera_centa ?? [])]
    .map(formatoCmimin)
    .join(", ");
}

// "15, 20" → [1500, 2000]; bosh → []; null kur ndonjëri nuk është çmim. Dhjetoret ndahen me pikë
// ose presje pa hapësirë ("8,50"), çmimet me presje dhe hapësirë ose me pikëpresje.
export function lexoCmimet(teksti: string): number[] | null {
  const pjeset = teksti
    .split(/[;\s]+|,\s+/)
    .map((x) => x.replace(/,$/, "").replace("€", "").trim())
    .filter(Boolean);
  const cmimet = pjeset.map(lexoCmimin);
  return cmimet.every((x): x is number => x !== null) ? cmimet : null;
}

// "8,50" ose "8.5" → 850; null kur teksti nuk është çmim i vlefshëm.
export function lexoCmimin(teksti: string): number | null {
  const pastruar = teksti.trim().replace("€", "").replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(pastruar)) return null;
  return Math.round(Number(pastruar) * 100);
}

export function formatoDistancen(metra: number): string {
  if (metra < 1000) return `${Math.max(10, Math.round(metra / 10) * 10)} m`;
  const km = metra / 1000;
  return `${km < 10 ? dhjetore(km.toFixed(1)) : Math.round(km)} km`;
}

export function formatoKohezgjatjen(minuta: number): string {
  if (minuta < 60) return `${minuta} min`;
  const ore = Math.floor(minuta / 60);
  const mbetja = minuta % 60;
  return mbetja === 0 ? `${ore} h` : `${ore} h ${mbetja} min`;
}

// "09:00:00" → "09:00"
export function shkurtoOren(ora: string): string {
  return ora.slice(0, 5);
}
