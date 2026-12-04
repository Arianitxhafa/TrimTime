import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): petroli i Studios.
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

// Studio Burimi: "Grafit dhe petrol". Pamja e çelët: sfond gri shumë i çelët, karta të bardha,
// tekst grafit dhe petroli (#0F766E) te butonat dhe ikonat.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F4F6F7",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#EDF0F2",
  kufiri: "#D5DBE0",
  ari: "#0F766E",
  ariIErret: "#DDF3F0",
  teksti: "#101418",
  tekstiDyte: "#4A5560",
  tekstiZbehte: "#5B6670",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(16,20,24,0.42)",
  gradientiAri: ["#14B8A6", "#0F766E", "#0B5F58"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(16,20,24,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.78)"],
  theksi: "#0F766E",
  vija: "#D5DBE0",
  bronzi: "#0F766E",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#101418", "#1B2027", "#0F766E", "#2A323C"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  // Karta e terminit në Ballinë mbetet grafit edhe në dritë.
  shiritiPoshte: "#101418",
  shiritiPoshteIkona: "#9AA4AF",
};

// Pamja e errët: grafit (#111418), karta pak më të çelura dhe petroli (#0D9488) te butonat, që
// teksti i bardhë mbi to të lexohet; theksimet në tekst janë petrol i ndritshëm (#2DD4BF).
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#111418",
  siperfaqja: "#1B2027",
  siperfaqja2: "#242A33",
  kufiri: "#2F3742",
  ari: "#0D9488",
  ariIErret: "rgba(45,212,191,0.14)",
  teksti: "#F2F4F6",
  tekstiDyte: "#C2C9D1",
  tekstiZbehte: "#9AA4AF",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3A1A1C",
  rrezikKufiri: "#5C2629",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#2DD4BF", "#0D9488", "#0B6F66"],
  xham: "rgba(27,32,39,0.9)",
  kufiriXham: "rgba(255,255,255,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(8,10,12,0.86)"],
  theksi: "#2DD4BF",
  vija: "#2F3742",
  bronzi: "#2DD4BF",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1B2027", "#242A33", "#111418", "#2A323C"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#0B0D10",
  shiritiPoshteIkona: "#9AA4AF",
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
