import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): ar shampanjë në errësirë, e zezë në dritë.
  ari: string;
  ariIErret: string;
  teksti: string;
  tekstiDyte: string;
  tekstiZbehte: string;
  rrezik: string;
  rrezikSfond: string;
  rrezikKufiri: string;
  mbiAri: string;
  mbulesa: string;
  gradientiAri: readonly [string, string, string];
  // Mbushja e etiketave mbi foto.
  xham: string;
  kufiriXham: string;
  // Gradienti mbi fotot, që teksti i bardhë të lexohet.
  hijaEFotos: readonly [string, string];
  // E kuqja e shiritit të berberit: vetëm për theksim (zbritje, pika, njoftime).
  theksi: string;
  // Vijat e holla prej bronzi që ndajnë seksionet.
  vija: string;
  // Ari i theksimeve (oraret e lira, etiketat), i errësuar në dritë që të lexohet.
  bronzi: string;
  // Ngjyrat e shiritit të berberit: e kuqe, krem, blu.
  shiriti: readonly [string, string, string];
  // Sfondi i kopertinave të lokaleve pa foto (zgjidhet sipas emrit).
  tabelat: readonly string[];
  // Ngjyrat e tab-eve, si te aplikacionet e Apple: Zbulo jeshile, Harta portokalli, Terminet blu,
  // Profili vjollcë.
  jeshile: string;
  portokalli: string;
  blu: string;
  vjollce: string;
  // Tab-i Lokali te berberi.
  roze: string;
};

// Studio Burimi: kafe dhe ar ("Luxury Brown & Gold"), nga dy ngjyra: ari i çelët #FFEB97 dhe kafeja
// #583714. E kuqja dhe bluja e shtyllës së berberit mbeten për theksim.
// Pamja e ndritshme (kryesore): krem i artë, karta krem të bardha, butona kafe me tekst ari.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#FBF3DA",
  siperfaqja: "#FFFBEE",
  siperfaqja2: "#F6E8BC",
  kufiri: "#E8D49A",
  ari: "#583714",
  ariIErret: "#F7E6AE",
  teksti: "#2B1A08",
  tekstiDyte: "#6B5332",
  tekstiZbehte: "#7E6844",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE5DC",
  rrezikKufiri: "#F0C2B3",
  mbiAri: "#FFEB97",
  mbulesa: "rgba(43,26,8,0.42)",
  gradientiAri: ["#FFEB97", "#B48A47", "#583714"],
  xham: "rgba(255,251,238,0.88)",
  kufiriXham: "rgba(88,55,20,0.16)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(30,18,6,0.8)"],
  theksi: "#FFEB97",
  vija: "#E8D49A",
  bronzi: "#7A5220",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#583714", "#6E4A1F", "#3E2810", "#4A3216"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
};

// Pamja e errët: kafe e thellë, karta kafe me kufi #583714 dhe butona ari të çelët #FFEB97.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#1C1106",
  siperfaqja: "#2A1A0A",
  siperfaqja2: "#3A2510",
  kufiri: "#583714",
  ari: "#FFEB97",
  ariIErret: "#3F2911",
  teksti: "#FFF6DC",
  tekstiDyte: "#D8C495",
  tekstiZbehte: "#A48C60",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3D1610",
  rrezikKufiri: "#64241A",
  mbiAri: "#2B1A08",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#FFEB97", "#D6B46A", "#A07738"],
  xham: "rgba(42,26,10,0.86)",
  kufiriXham: "rgba(255,235,151,0.18)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(20,12,4,0.86)"],
  theksi: "#FFEB97",
  vija: "#583714",
  bronzi: "#F0D27E",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#2A1A0A", "#3F2911", "#24180C", "#33200E"],
  jeshile: "#3DBE6E",
  portokalli: "#E0A030",
  blu: "#4A8BEF",
  vjollce: "#B48BE0",
  roze: "#E86A8E",
};

// Si Apple: pa hije në errësirë; vetëm një hije shumë e lehtë te kartat në dritë.
export const hijet = {
  karte: {},
  ari: {},
} as const;

// SF Pro (shkronjat e sistemit) me peshat e Apple. Përdoren me "...shkronjat.titull" brenda stileve.
export const shkronjat = {
  titull: { fontFamily: "System", fontWeight: "700" },
  titullBold: { fontFamily: "System", fontWeight: "600" },
  kursive: { fontFamily: "System", fontWeight: "400" },
  kursiveBold: { fontFamily: "System", fontWeight: "600" },
  etikete: { fontFamily: "System", fontWeight: "500" },
  etiketeBold: { fontFamily: "System", fontWeight: "600" },
} as const;

export const hapesira = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

// Kënde të buta si te iOS (kartat 20, butonat 14).
export const rrezja = {
  sm: 8,
  md: 14,
  lg: 20,
  plote: 999,
} as const;

export type MetaStatusi = {
  ngjyra: string;
  sfondi: string;
  ikona: EmriIkones;
};

export type StatusetMeta = Record<StatusiTerminit, MetaStatusi>;

const ikonatEStatuseve: Record<StatusiTerminit, EmriIkones> = {
  ne_pritje: { ios: "hourglass", android: "hourglass_top" },
  konfirmuar: { ios: "checkmark.circle.fill", android: "check_circle" },
  perfunduar: { ios: "checkmark.seal.fill", android: "task_alt" },
  anuluar: { ios: "xmark.circle.fill", android: "cancel" },
  nuk_erdhi: { ios: "person.fill.xmark", android: "person_off" },
};

// Ngjyrat e sistemit të Apple për statuset.
export const statusetMetaErrta: StatusetMeta = {
  ne_pritje: { ngjyra: "#FFD60A", sfondi: "#332B05", ikona: ikonatEStatuseve.ne_pritje },
  konfirmuar: { ngjyra: "#30D158", sfondi: "#0E2E17", ikona: ikonatEStatuseve.konfirmuar },
  perfunduar: { ngjyra: "#D4A833", sfondi: "#2A2414", ikona: ikonatEStatuseve.perfunduar },
  anuluar: { ngjyra: "#FF453A", sfondi: "#3A1513", ikona: ikonatEStatuseve.anuluar },
  nuk_erdhi: { ngjyra: "#AEAEB2", sfondi: "#2C2C2E", ikona: ikonatEStatuseve.nuk_erdhi },
};

export const statusetMetaCelta: StatusetMeta = {
  ne_pritje: { ngjyra: "#9A6A00", sfondi: "#FFF4CC", ikona: ikonatEStatuseve.ne_pritje },
  konfirmuar: { ngjyra: "#1E8E3E", sfondi: "#DFF6E4", ikona: ikonatEStatuseve.konfirmuar },
  perfunduar: { ngjyra: "#8B6914", sfondi: "#F3EAD7", ikona: ikonatEStatuseve.perfunduar },
  anuluar: { ngjyra: "#D70015", sfondi: "#FFE9E7", ikona: ikonatEStatuseve.anuluar },
  nuk_erdhi: { ngjyra: "#5E5E63", sfondi: "#E9E9EE", ikona: ikonatEStatuseve.nuk_erdhi },
};
