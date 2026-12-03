import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  // Sfondi i ekraneve që hapen sipër (i plotë); te tab-et del gradienti më poshtë.
  sfondi: string;
  // Gradienti i sfondit te tab-et, nga lart poshtë.
  gradientiISfondit: readonly [string, string, string];
  // Kartat prej xhami: të tejdukshme mbi gradient.
  siperfaqja: string;
  // Sipërfaqe e plotë, pa tejdukshmëri: dritaret (modal) dhe shiriti poshtë.
  siperfaqjaSolide: string;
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

// Studio Burimi: xham i mjegullt mbi gradient jeshil-gri (sage), si te dizajni që zgjodhi Arianit.
// Kartat janë të bardha të tejdukshme me kufi të bardhë; theksi është jeshil i errët (teal).
// Pamja e ndritshme (kryesore): sage i çelët, karta xhami, butona jeshil të errët.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#C6D2CE",
  gradientiISfondit: ["#E4EBE8", "#C8D4D0", "#AABCB6"],
  siperfaqja: "rgba(255,255,255,0.55)",
  siperfaqjaSolide: "#F1F5F3",
  siperfaqja2: "rgba(255,255,255,0.38)",
  kufiri: "rgba(255,255,255,0.75)",
  ari: "#173B37",
  ariIErret: "rgba(23,59,55,0.10)",
  teksti: "#12201E",
  tekstiDyte: "#33453F",
  tekstiZbehte: "#43554F",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE5DF",
  rrezikKufiri: "#F0C2B6",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(18,32,30,0.42)",
  gradientiAri: ["#2E5853", "#173B37", "#0E2724"],
  xham: "rgba(255,255,255,0.62)",
  kufiriXham: "rgba(255,255,255,0.8)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(10,22,20,0.8)"],
  theksi: "#FFFFFF",
  vija: "rgba(255,255,255,0.7)",
  bronzi: "#22504A",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#5E7772", "#4A635E", "#3E5551", "#6B8580"],
  jeshile: "#1F7A4D",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
};

// Pamja e errët: gradient jeshil i thellë, karta xhami të errëta dhe theks mente i çelët.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#14231F",
  gradientiISfondit: ["#2A4440", "#172A27", "#0C1715"],
  siperfaqja: "rgba(255,255,255,0.08)",
  siperfaqjaSolide: "#1D302C",
  siperfaqja2: "rgba(255,255,255,0.13)",
  kufiri: "rgba(255,255,255,0.15)",
  ari: "#CFE6DF",
  ariIErret: "rgba(207,230,223,0.12)",
  teksti: "#EEF4F2",
  tekstiDyte: "#C3D2CD",
  tekstiZbehte: "#A3BAB3",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3D1610",
  rrezikKufiri: "#64241A",
  mbiAri: "#0E2724",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#E4F2EE", "#CFE6DF", "#A8C9C0"],
  xham: "rgba(22,38,35,0.72)",
  kufiriXham: "rgba(255,255,255,0.16)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(5,12,11,0.86)"],
  theksi: "#CFE6DF",
  vija: "rgba(255,255,255,0.12)",
  bronzi: "#A9D3C8",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1D302C", "#243B36", "#182824", "#2C4540"],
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
