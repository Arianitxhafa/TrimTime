import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): kafe espresso e Studios.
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

// Studio Burimi: "Espresso dhe krem", kafe shumë e errët me krem, e qetë dhe elegante. Pamja e çelët:
// sfond krem, karta të bardha, tekst kafe e errët dhe butona espresso (#4A2C1A) me tekst krem.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F3EBDF",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#ECE2D3",
  kufiri: "#E0D3C0",
  ari: "#4A2C1A",
  ariIErret: "#EFE3D3",
  teksti: "#2A1B12",
  tekstiDyte: "#5E4E41",
  tekstiZbehte: "#6B5A4C",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE9E6",
  rrezikKufiri: "#F2C9C2",
  mbiAri: "#F3EBDF",
  mbulesa: "rgba(42,27,18,0.45)",
  gradientiAri: ["#6B4128", "#4A2C1A", "#331E11"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(42,27,18,0.08)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(18,13,10,0.8)"],
  theksi: "#8E5A36",
  vija: "#E0D3C0",
  bronzi: "#8E5A36",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#2A1B12", "#3A2A1F", "#4A2C1A", "#362A21"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  // Karta e terminit në Ballinë mbetet espresso edhe në dritë.
  shiritiPoshte: "#2A1B12",
  shiritiPoshteIkona: "#B5A794",
};

// Pamja e errët: espresso (#120D0A), karta pak më të çelura, butona kafe (#9A6440) me tekst krem dhe
// krem i artë (#D9B48A) te çmimet dhe theksimet.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#120D0A",
  siperfaqja: "#1E1712",
  siperfaqja2: "#28201A",
  kufiri: "#362A21",
  ari: "#9A6440",
  ariIErret: "rgba(217,180,138,0.14)",
  teksti: "#F3EBDF",
  tekstiDyte: "#CDBFAD",
  tekstiZbehte: "#B5A794",
  rrezik: "#FF8A7A",
  rrezikSfond: "#3A1A1A",
  rrezikKufiri: "#5C2626",
  mbiAri: "#F3EBDF",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#B07A52", "#9A6440", "#7A4A2A"],
  xham: "rgba(30,23,18,0.9)",
  kufiriXham: "rgba(243,235,223,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(12,8,6,0.86)"],
  theksi: "#D9B48A",
  vija: "#362A21",
  bronzi: "#D9B48A",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1E1712", "#28201A", "#120D0A", "#362A21"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#0C0806",
  shiritiPoshteIkona: "#B5A794",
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
