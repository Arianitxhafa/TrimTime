import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  // Sfondi i kontejnerëve të ekraneve: i tejdukshëm, që të shihet sfondi me dritë bakri pas tyre.
  sfondi: string;
  // Ngjyra e plotë e sfondit (header-at, prerjet, gradientët që shuhen në sfond).
  sfondiIPlote: string;
  // Sfondi i çdo ekrani: gradient CSS (backgroundImage), i errët me dritë bakri si te foto.
  sfondiImazh: string;
  // Sipërfaqe e plotë për dritaret (modal), ku xhami do të lexohej keq.
  siperfaqjaSolide: string;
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

// Studio Burimi: e errët me dritë bakri dhe xham (Liquid Glass), si te dizajni që zgjodhi Arianit.
// Sfondi është i njëjtë kudo dhe në të dyja pamjet: kartat dhe butonat janë xham mbi të.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "transparent",
  sfondiIPlote: "#140A06",
  sfondiImazh:
    "radial-gradient(circle at 92% 0%, rgba(226,112,52,0.7) 0%, rgba(226,112,52,0.25) 25%, rgba(226,112,52,0) 50%), radial-gradient(circle at 40% 112%, rgba(240,128,64,0.85) 0%, rgba(214,104,46,0.45) 28%, rgba(214,104,46,0) 64%), radial-gradient(circle at 0% 55%, rgba(150,62,22,0.35) 0%, rgba(150,62,22,0) 45%), linear-gradient(180deg, #120905 0%, #1E0F08 50%, #2E150A 100%)",
  siperfaqja: "rgba(255,255,255,0.07)",
  siperfaqjaSolide: "#2A160C",
  siperfaqja2: "rgba(255,255,255,0.12)",
  kufiri: "rgba(255,255,255,0.14)",
  ari: "#FF9B5E",
  ariIErret: "rgba(255,155,94,0.16)",
  teksti: "#FFF4EC",
  tekstiDyte: "#E6CDBC",
  tekstiZbehte: "#CCAE9D",
  rrezik: "#FF7A6B",
  rrezikSfond: "rgba(255,90,80,0.14)",
  rrezikKufiri: "rgba(255,120,110,0.35)",
  mbiAri: "#2A1208",
  mbulesa: "rgba(0,0,0,0.55)",
  gradientiAri: ["#FFB27F", "#FF9B5E", "#E0773A"],
  xham: "rgba(40,20,10,0.55)",
  kufiriXham: "rgba(255,255,255,0.16)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(10,5,2,0.85)"],
  theksi: "#FFB27F",
  vija: "rgba(255,255,255,0.12)",
  bronzi: "#FFC59E",
  shiriti: ["#E5484D", "#F5EEDC", "#2F6FDE"],
  tabelat: ["#2A160C", "#3A1E10", "#24120A", "#33190D"],
  jeshile: "#5BD48A",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "rgba(255,255,255,0.07)",
  shiritiPoshteIkona: "#CCAE9D",
};

// E njëjta pamje: sfondi është fiks, i errët me bakër.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "transparent",
  sfondiIPlote: "#140A06",
  sfondiImazh:
    "radial-gradient(circle at 92% 0%, rgba(226,112,52,0.7) 0%, rgba(226,112,52,0.25) 25%, rgba(226,112,52,0) 50%), radial-gradient(circle at 40% 112%, rgba(240,128,64,0.85) 0%, rgba(214,104,46,0.45) 28%, rgba(214,104,46,0) 64%), radial-gradient(circle at 0% 55%, rgba(150,62,22,0.35) 0%, rgba(150,62,22,0) 45%), linear-gradient(180deg, #120905 0%, #1E0F08 50%, #2E150A 100%)",
  siperfaqja: "rgba(255,255,255,0.07)",
  siperfaqjaSolide: "#2A160C",
  siperfaqja2: "rgba(255,255,255,0.12)",
  kufiri: "rgba(255,255,255,0.14)",
  ari: "#FF9B5E",
  ariIErret: "rgba(255,155,94,0.16)",
  teksti: "#FFF4EC",
  tekstiDyte: "#E6CDBC",
  tekstiZbehte: "#CCAE9D",
  rrezik: "#FF7A6B",
  rrezikSfond: "rgba(255,90,80,0.14)",
  rrezikKufiri: "rgba(255,120,110,0.35)",
  mbiAri: "#2A1208",
  mbulesa: "rgba(0,0,0,0.55)",
  gradientiAri: ["#FFB27F", "#FF9B5E", "#E0773A"],
  xham: "rgba(40,20,10,0.55)",
  kufiriXham: "rgba(255,255,255,0.16)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(10,5,2,0.85)"],
  theksi: "#FFB27F",
  vija: "rgba(255,255,255,0.12)",
  bronzi: "#FFC59E",
  shiriti: ["#E5484D", "#F5EEDC", "#2F6FDE"],
  tabelat: ["#2A160C", "#3A1E10", "#24120A", "#33190D"],
  jeshile: "#5BD48A",
  portokalli: "#FFB04D",
  blu: "#7FB2FF",
  vjollce: "#C9A4F0",
  roze: "#F28BAA",
  shiritiPoshte: "rgba(255,255,255,0.07)",
  shiritiPoshteIkona: "#CCAE9D",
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
