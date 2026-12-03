import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  // Sfondi i kontejnerëve të ekraneve: i tejdukshëm, që të shihet gradienti pas tyre.
  sfondi: string;
  // Ngjyra e plotë e sfondit (header-at, prerjet, gradientët që shuhen në sfond).
  sfondiIPlote: string;
  // Sfondi i çdo ekrani: gradient CSS (backgroundImage).
  sfondiImazh: string;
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
  // Shiriti poshtë (i zi, si tabela e berberit) dhe ikonat e tab-eve joaktive mbi të.
  shiritiPoshte: string;
  shiritiPoshteIkona: string;
};

// Studio Burimi: "Clean Pro". E bardhë e ngrohtë, karta të bardha me kufi të hollë, e zeza për
// veprimet kryesore dhe të kuqja e shtyllës së berberit vetëm si theks (ikonat, lidhjet, çmimet).
// Gjithçka e qartë dhe e lexueshme me një shikim.
export const ngjyratCelta: Ngjyrat = {
  // Sfondi: përzierje e Vanilla Dust (#BFAE99) sipër dhe Storm Blue (#537179) poshtë.
  sfondi: "transparent",
  sfondiIPlote: "#BFAE99",
  sfondiImazh:
    "linear-gradient(172deg, #BFAE99 0%, #B7AA98 40%, #959894 68%, #6E8288 86%, #537179 100%)",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#EFEDE8",
  kufiri: "#E8E5DE",
  ari: "#111111",
  ariIErret: "#F1EFEA",
  teksti: "#111111",
  tekstiDyte: "#3A3530",
  tekstiZbehte: "#46413A",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(17,17,17,0.42)",
  gradientiAri: ["#2A2A2A", "#111111", "#000000"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(17,17,17,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.78)"],
  theksi: "#C62F34",
  vija: "#E8E5DE",
  bronzi: "#C62F34",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#111111", "#2A2A2A", "#3A3A3A", "#1F1F1F"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  shiritiPoshte: "#111111",
  shiritiPoshteIkona: "#8E8A83",
};

// Pamja e errët: e zezë e butë, karta grafit, butona të bardhë dhe i njëjti theks i kuq.
export const ngjyratErrta: Ngjyrat = {
  // E njëjta përzierje, e errësuar: vanilla e errët sipër, storm blue e thellë poshtë.
  sfondi: "transparent",
  sfondiIPlote: "#3B342C",
  sfondiImazh:
    "linear-gradient(172deg, #3B342C 0%, #33302B 40%, #262C2D 70%, #1B262A 100%)",
  siperfaqja: "#1A1A1C",
  siperfaqja2: "#232326",
  kufiri: "#2C2C30",
  ari: "#F5F4F1",
  ariIErret: "#232326",
  teksti: "#F5F4F1",
  tekstiDyte: "#B5B0A8",
  tekstiZbehte: "#8E8A83",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3A1513",
  rrezikKufiri: "#5C211D",
  mbiAri: "#0F0F10",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#FFFFFF", "#F5F4F1", "#DAD7D0"],
  xham: "rgba(26,26,28,0.88)",
  kufiriXham: "rgba(255,255,255,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.86)"],
  theksi: "#FF5A5F",
  vija: "#2C2C30",
  bronzi: "#FF5A5F",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1A1A1C", "#232326", "#2C2C30", "#151517"],
  jeshile: "#3DBE6E",
  portokalli: "#E0A030",
  blu: "#4A8BEF",
  vjollce: "#B48BE0",
  roze: "#E86A8E",
  shiritiPoshte: "#1A1A1C",
  shiritiPoshteIkona: "#8E8A83",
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
