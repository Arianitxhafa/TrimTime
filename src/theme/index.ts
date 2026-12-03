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

// Studio Burimi: e bardhë me blu të errët (navy), si te dizajni që zgjodhi Arianit. Kartat janë blu
// të çelët, një kartë kryesore është navy e plotë, dhe shiriti poshtë është i bardhë me butonin "+"
// navy në mes.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#FFFFFF",
  siperfaqja: "#EEF3FB",
  siperfaqja2: "#E3EBF8",
  kufiri: "#D7E2F3",
  ari: "#123A7A",
  ariIErret: "#E3EBF8",
  teksti: "#0F1E3D",
  tekstiDyte: "#5B6B85",
  tekstiZbehte: "#5F6E87",
  rrezik: "#C0392B",
  rrezikSfond: "#FCEAE8",
  rrezikKufiri: "#F4C9C3",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(15,30,61,0.4)",
  gradientiAri: ["#1C4C99", "#123A7A", "#0C2A5C"],
  xham: "rgba(255,255,255,0.92)",
  kufiriXham: "rgba(18,58,122,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(6,18,40,0.8)"],
  theksi: "#123A7A",
  vija: "#D7E2F3",
  bronzi: "#123A7A",
  shiriti: ["#C62F34", "#FFFFFF", "#1F5BC6"],
  tabelat: ["#123A7A", "#1C4C99", "#0C2A5C", "#2A5BAE"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F5BC6",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  shiritiPoshte: "#FFFFFF",
  shiritiPoshteIkona: "#8A97AD",
};

// Pamja e errët: blu e thellë e natës, karta blu të errëta dhe theks blu i çelët.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#0B1220",
  siperfaqja: "#131D31",
  siperfaqja2: "#1A2640",
  kufiri: "#24324F",
  ari: "#8FB3F5",
  ariIErret: "#1A2640",
  teksti: "#EEF3FB",
  tekstiDyte: "#A9B6CC",
  tekstiZbehte: "#8EA0BC",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3A1513",
  rrezikKufiri: "#5C211D",
  mbiAri: "#0B1220",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#A9C5F8", "#8FB3F5", "#6E97E3"],
  xham: "rgba(19,29,49,0.9)",
  kufiriXham: "rgba(255,255,255,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.86)"],
  theksi: "#8FB3F5",
  vija: "#24324F",
  bronzi: "#8FB3F5",
  shiriti: ["#E5484D", "#F4F1EA", "#2F6FDE"],
  tabelat: ["#131D31", "#1A2640", "#24324F", "#0F1828"],
  jeshile: "#3DBE6E",
  portokalli: "#E0A030",
  blu: "#6FA0FF",
  vjollce: "#B48BE0",
  roze: "#E86A8E",
  shiritiPoshte: "#131D31",
  shiritiPoshteIkona: "#7F8FAB",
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
