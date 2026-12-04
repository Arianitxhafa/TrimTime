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
  // Shiriti poshtë (i zi, si tabela e berberit) dhe ikonat e tab-eve joaktive mbi të.
  shiritiPoshte: string;
  shiritiPoshteIkona: string;
};

// Studio Burimi: "Clean Pro" mbi navy. Sfondi blu e errët (#14233C), kartat navy pak më të çelura,
// tekstet e bardha dhe portokallia (#E8590C) te butonat dhe ikonat; blu dhe portokallia janë ngjyra
// plotësuese. Sfondi është fiks, ndaj pamja e çelët dhe e errëta janë të njëjta.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#14233C",
  siperfaqja: "#1E3150",
  siperfaqja2: "#273C5E",
  kufiri: "#3A5078",
  ari: "#E8590C",
  ariIErret: "rgba(255,122,47,0.16)",
  teksti: "#FFFFFF",
  tekstiDyte: "#C3CCDB",
  tekstiZbehte: "#A8B4C8",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3D1C24",
  rrezikKufiri: "#6B2A33",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(5,10,20,0.6)",
  gradientiAri: ["#FF7A2F", "#E8590C", "#C2470A"],
  xham: "rgba(20,35,60,0.9)",
  kufiriXham: "rgba(255,255,255,0.12)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(8,16,30,0.85)"],
  theksi: "#FF7A2F",
  vija: "#3A5078",
  bronzi: "#FF7A2F",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1E3150", "#273C5E", "#14233C", "#2F4670"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#0D1A2D",
  shiritiPoshteIkona: "#A8B4C8",
};

// E njëjta pamje: sfondi navy është fiks.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#14233C",
  siperfaqja: "#1E3150",
  siperfaqja2: "#273C5E",
  kufiri: "#3A5078",
  ari: "#E8590C",
  ariIErret: "rgba(255,122,47,0.16)",
  teksti: "#FFFFFF",
  tekstiDyte: "#C3CCDB",
  tekstiZbehte: "#A8B4C8",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3D1C24",
  rrezikKufiri: "#6B2A33",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(5,10,20,0.6)",
  gradientiAri: ["#FF7A2F", "#E8590C", "#C2470A"],
  xham: "rgba(20,35,60,0.9)",
  kufiriXham: "rgba(255,255,255,0.12)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(8,16,30,0.85)"],
  theksi: "#FF7A2F",
  vija: "#3A5078",
  bronzi: "#FF7A2F",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#1E3150", "#273C5E", "#14233C", "#2F4670"],
  jeshile: "#3DBE6E",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "#0D1A2D",
  shiritiPoshteIkona: "#A8B4C8",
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
