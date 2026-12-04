import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): bakri i Studios.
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

// Studio Burimi: "Çokollatë dhe bakër", kafe çokollate me bakër të ndezur, e ngrohtë dhe e fortë.
// Pamja e çelët: krem i ngrohtë, karta të bardha, tekst çokollatë dhe bakër (#9A4A16) te butonat.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F7EEE6",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#F0E3D7",
  kufiri: "#E8D6C6",
  ari: "#9A4A16",
  ariIErret: "#F8E4D4",
  teksti: "#2A170D",
  tekstiDyte: "#5E4536",
  tekstiZbehte: "#74594A",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(42,23,13,0.45)",
  gradientiAri: ["#B8642A", "#9A4A16", "#7A3A10"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(42,23,13,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(26,17,12,0.8)"],
  theksi: "#9A4A16",
  vija: "#E8D6C6",
  bronzi: "#9A4A16",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#2A170D", "#3B2418", "#9A4A16", "#42291A"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  // Karta e terminit në Ballinë mbetet çokollatë edhe në dritë.
  shiritiPoshte: "#2A170D",
  shiritiPoshteIkona: "#C0A894",
};

// Pamja e errët: çokollatë (#1A110C), karta pak më të çelura, butona bakër (#B8642A) me tekst të
// bardhë dhe bakër i çelët (#E8955A) te çmimet dhe theksimet.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#1A110C",
  siperfaqja: "#28190F",
  siperfaqja2: "#321F13",
  kufiri: "#42291A",
  ari: "#B8642A",
  ariIErret: "rgba(232,149,90,0.14)",
  teksti: "#F6ECE2",
  tekstiDyte: "#D6C3B1",
  tekstiZbehte: "#C0A894",
  rrezik: "#FF8A7A",
  rrezikSfond: "#3A1A1A",
  rrezikKufiri: "#5C2626",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#D27A3C", "#B8642A", "#8E4A1C"],
  xham: "rgba(40,25,15,0.9)",
  kufiriXham: "rgba(246,236,226,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(14,9,6,0.86)"],
  theksi: "#E8955A",
  vija: "#42291A",
  bronzi: "#E8955A",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#28190F", "#321F13", "#1A110C", "#42291A"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#120B07",
  shiritiPoshteIkona: "#C0A894",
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
