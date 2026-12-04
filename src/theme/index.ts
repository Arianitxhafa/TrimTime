import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): bordo e lëkurës së karriges.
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

// Studio Burimi: "Lëkurë dhe bronz", ngjyrat e karriges së berberit: bordo e lëkurës te butonat dhe
// bronzi i dorezave te çmimet dhe theksimet. Pamja e çelët: krem kocke, karta të bardha, tekst kafe
// shumë e errët dhe bordo e thellë (#7A1F25).
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F4EFE7",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#EFE8DE",
  kufiri: "#E2D8CB",
  ari: "#7A1F25",
  ariIErret: "#F5E4E1",
  teksti: "#1E1413",
  tekstiDyte: "#5E4F48",
  tekstiZbehte: "#6F5F57",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(30,20,19,0.45)",
  gradientiAri: ["#9B2C33", "#7A1F25", "#5E161B"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(30,20,19,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(20,12,10,0.8)"],
  theksi: "#8B6A23",
  vija: "#E2D8CB",
  bronzi: "#8B6A23",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#1E1413", "#2C2220", "#7A1F25", "#3A2C28"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  // Karta e terminit në Ballinë mbetet si lëkurë e errët edhe në dritë.
  shiritiPoshte: "#1E1413",
  shiritiPoshteIkona: "#B8A89A",
};

// Pamja e errët: kafe e zezë si lëkura (#15100F), karta pak më të çelura, bordo më e ndezur (#B8434A)
// që të dallohet mbi sfondin e errët, me tekst krem, dhe bronz (#C9A04E) te çmimet dhe theksimet.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#15100F",
  siperfaqja: "#221A18",
  siperfaqja2: "#2C2220",
  kufiri: "#3A2C28",
  ari: "#B8434A",
  ariIErret: "rgba(201,160,78,0.14)",
  teksti: "#F4EDE4",
  tekstiDyte: "#CFC2B6",
  tekstiZbehte: "#B8A89A",
  rrezik: "#FF8A7A",
  rrezikSfond: "#3A1A1A",
  rrezikKufiri: "#5C2626",
  mbiAri: "#F4EDE4",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#C9545B", "#B8434A", "#8E2C33"],
  xham: "rgba(34,26,24,0.9)",
  kufiriXham: "rgba(244,237,228,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(12,8,7,0.86)"],
  theksi: "#C9A04E",
  vija: "#3A2C28",
  bronzi: "#C9A04E",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#221A18", "#2C2220", "#15100F", "#3A2C28"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#0E0A09",
  shiritiPoshteIkona: "#B8A89A",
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
