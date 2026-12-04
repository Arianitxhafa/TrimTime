import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): kobalti elektrik i Studios.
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
  // Shiriti poshtë (i zi, si tabela e berberit) dhe ikonat e tab-eve joaktive mbi të.
  shiritiPoshte: string;
  shiritiPoshteIkona: string;
};

// Studio Burimi: "Kobalt elektrik", blu elektrike mbi të zezë, moderne dhe e fortë. Pamja e çelët:
// gri shumë e çelët me nuancë blu, karta të bardha, tekst pothuajse i zi dhe kobalt (#2F49E8).
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F1F3F9",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#E9ECF5",
  kufiri: "#D8DCEA",
  ari: "#2F49E8",
  ariIErret: "#E3E8FF",
  teksti: "#0A0C14",
  tekstiDyte: "#454C63",
  tekstiZbehte: "#545B73",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(10,12,20,0.45)",
  gradientiAri: ["#5470FF", "#2F49E8", "#2236B8"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(10,12,20,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(6,8,14,0.8)"],
  theksi: "#2F49E8",
  vija: "#D8DCEA",
  bronzi: "#2F49E8",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#0A0C14", "#141826", "#2F49E8", "#262C42"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  // Karta e terminit në Ballinë mbetet e zezë edhe në dritë.
  shiritiPoshte: "#0A0C14",
  shiritiPoshteIkona: "#9EA6BF",
};

// Pamja e errët: e zezë me nuancë blu (#0A0C14), karta pak më të çelura, kobalt i ndezur (#4A64FF) te
// butonat me tekst të bardhë dhe kobalt i çelët (#8C9BFF) te çmimet dhe theksimet.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#0A0C14",
  siperfaqja: "#141826",
  siperfaqja2: "#1C2133",
  kufiri: "#262C42",
  ari: "#4A64FF",
  ariIErret: "rgba(74,100,255,0.16)",
  teksti: "#F2F4FA",
  tekstiDyte: "#C5CBDC",
  tekstiZbehte: "#9EA6BF",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3A1A20",
  rrezikKufiri: "#5C2630",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#7086FF", "#4A64FF", "#2F49E8"],
  xham: "rgba(20,24,38,0.9)",
  kufiriXham: "rgba(242,244,250,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(6,8,14,0.86)"],
  theksi: "#8C9BFF",
  vija: "#262C42",
  bronzi: "#8C9BFF",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#141826", "#1C2133", "#0A0C14", "#262C42"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#06080E",
  shiritiPoshteIkona: "#9EA6BF",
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
  ne_pritje: {
    ngjyra: "#FFD60A",
    sfondi: "#332B05",
    ikona: ikonatEStatuseve.ne_pritje,
  },
  konfirmuar: {
    ngjyra: "#30D158",
    sfondi: "#0E2E17",
    ikona: ikonatEStatuseve.konfirmuar,
  },
  perfunduar: {
    ngjyra: "#D4A833",
    sfondi: "#2A2414",
    ikona: ikonatEStatuseve.perfunduar,
  },
  anuluar: {
    ngjyra: "#FF453A",
    sfondi: "#3A1513",
    ikona: ikonatEStatuseve.anuluar,
  },
  nuk_erdhi: {
    ngjyra: "#AEAEB2",
    sfondi: "#2C2C2E",
    ikona: ikonatEStatuseve.nuk_erdhi,
  },
};

export const statusetMetaCelta: StatusetMeta = {
  ne_pritje: {
    ngjyra: "#9A6A00",
    sfondi: "#FFF4CC",
    ikona: ikonatEStatuseve.ne_pritje,
  },
  konfirmuar: {
    ngjyra: "#1E8E3E",
    sfondi: "#DFF6E4",
    ikona: ikonatEStatuseve.konfirmuar,
  },
  perfunduar: {
    ngjyra: "#8B6914",
    sfondi: "#F3EAD7",
    ikona: ikonatEStatuseve.perfunduar,
  },
  anuluar: {
    ngjyra: "#D70015",
    sfondi: "#FFE9E7",
    ikona: ikonatEStatuseve.anuluar,
  },
  nuk_erdhi: {
    ngjyra: "#5E5E63",
    sfondi: "#E9E9EE",
    ikona: ikonatEStatuseve.nuk_erdhi,
  },
};
