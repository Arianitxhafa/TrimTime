import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): e kuqja e shtyllës së berberit.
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

// Studio Burimi: "Shtylla", e kuqja e shtyllës së berberit, e zeza e bojës dhe letër e bardhë.
// Pamja e çelët: letër e ngrohtë, karta të bardha, tekst i zi dhe e kuqe (#C8232B) te butonat.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F6F4EF",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#EEEBE4",
  kufiri: "#E1DDD4",
  ari: "#C8232B",
  ariIErret: "#FBE4E4",
  teksti: "#121212",
  tekstiDyte: "#4A4743",
  tekstiZbehte: "#5F5B55",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(18,18,18,0.45)",
  gradientiAri: ["#E03A3A", "#C8232B", "#A01A21"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(18,18,18,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.8)"],
  theksi: "#C8232B",
  vija: "#E1DDD4",
  bronzi: "#C8232B",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#121212", "#1D1D1D", "#C8232B", "#333333"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  // Karta e terminit në Ballinë mbetet e zezë edhe në dritë.
  shiritiPoshte: "#121212",
  shiritiPoshteIkona: "#A9A6A0",
};

// Pamja e errët: e zezë boje (#121212), karta pak më të çelura, butona të kuq (#E03A3A) me tekst të
// bardhë dhe e kuqe më e çelët (#FF6B6B) te çmimet dhe theksimet.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#121212",
  siperfaqja: "#1D1D1D",
  siperfaqja2: "#262626",
  kufiri: "#333333",
  ari: "#E03A3A",
  ariIErret: "rgba(224,58,58,0.16)",
  teksti: "#F6F4EF",
  tekstiDyte: "#CFCCC6",
  tekstiZbehte: "#A9A6A0",
  rrezik: "#FF8A7A",
  rrezikSfond: "#3A1A1A",
  rrezikKufiri: "#5C2626",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#F05252", "#E03A3A", "#B82A2A"],
  xham: "rgba(29,29,29,0.9)",
  kufiriXham: "rgba(246,244,239,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.86)"],
  theksi: "#FF6B6B",
  vija: "#333333",
  bronzi: "#FF6B6B",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1D1D1D", "#262626", "#121212", "#333333"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#0A0A0A",
  shiritiPoshteIkona: "#A9A6A0",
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
